import { test, expect } from "@playwright/test";
import { spawn } from "node:child_process";
import { request } from "node:http";
import { readFile } from "node:fs/promises";

test("Server privat melalui simulasi Serve", async ({ page }) => {
  const host = "larik.demo.ts.net";
  const server = spawn(
    ".venv/Scripts/python.exe",
    [
      "-c",
      [
        "from backend.server import serve",
        "from pathlib import Path",
        "from tempfile import TemporaryDirectory",
        "with TemporaryDirectory() as tmp:",
        "    print(tmp, flush=True)",
        "    serve(Path(tmp), 18765, hosted=True)",
      ].join("\n"),
    ],
    {
      env: {
        ...process.env,
        LARIK_HOST: host,
        LARIK_OWNER: "test@example.com",
      },
    },
  );
  const folder = await new Promise<string>((resolve, reject) => {
    server.stdout.once("data", (data) => resolve(data.toString().trim()));
    server.once("error", reject);
    server.once("exit", () => reject(Error("Server uji berhenti")));
  });
  try {
    await expect
      .poll(async () => {
        try {
          return (await fetch("http://127.0.0.1:18765/")).status;
        } catch {
          return 0;
        }
      })
      .toBe(403);
    await page.route("**/*", async (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (url.host !== host) return route.abort();
      const headers = await req.allHeaders();
      const response = await new Promise<Parameters<typeof route.fulfill>[0]>(
        (resolve, reject) => {
          const proxy = request(
            {
              hostname: "127.0.0.1",
              port: 18765,
              path: url.pathname + url.search,
              method: req.method(),
              headers: {
                ...headers,
                host,
                "x-forwarded-proto": "https",
                "tailscale-user-login": "test@example.com",
              },
            },
            (res) => {
              const chunks: Buffer[] = [];
              res.on("data", (c) => chunks.push(c));
              res.on("end", () =>
                resolve({
                  status: res.statusCode,
                  headers: Object.fromEntries(
                    Object.entries(res.headers).map(([k, v]) => [k, String(v)]),
                  ),
                  body: Buffer.concat(chunks),
                }),
              );
            },
          );
          proxy.on("error", reject);
          proxy.end(req.postDataBuffer());
        },
      );
      await route.fulfill(response);
    });
    await page.goto("https://" + host + "/");
    await expect(page.getByText("Buat kunci server")).toBeVisible();
    await page
      .getByLabel("Frasa sandi", { exact: true })
      .fill("synthetic only");
    await page.getByLabel("Ulangi frasa sandi").fill("synthetic only");
    await page.getByRole("button", { name: "Buat dan mulai" }).click();
    await page.getByRole("button", { name: "Pengaturan" }).click();
    await expect(page.getByText("Pemulihan sandi")).toHaveCount(0);
    const download = page.waitForEvent("download", { timeout: 6000 });
    await page.getByText("Unduh cadangan terenkripsi").click();
    const data = await readFile(await (await download).path());
    expect(data.subarray(0, 7).toString()).toBe("LARIK01");
  } finally {
    const { writeFile } = await import("node:fs/promises");
    await page.close();
    await writeFile(folder + "/stop.request", "");
    await new Promise<void>((resolve) => {
      const timer = setTimeout(() => server.kill(), 5000);
      server.on("exit", () => {
        clearTimeout(timer);
        resolve();
      });
    });
  }
});
