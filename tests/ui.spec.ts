import { test, expect } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
test("Siklus lokal Larik", async ({ page: p, context }) => {
  const pw = randomBytes(3).toString("hex"),
    external: string[] = [],
    errors: string[] = [];
  p.on("pageerror", (e) => (errors.push(e.message), console.log(e.message)));
  await context.route("**/*", (r) => {
    const url = new URL(r.request().url());
    if (url.host === "127.0.0.1:18764") return r.continue();
    external.push(url.host);
    return r.abort();
  });
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).click({ timeout: 4500 });
  const shot = async (name: string) => {
    await p.screenshot({
      path: "output/playwright/" + name + ".png",
      fullPage: true,
    });
    expect(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
  };
  p.on("console", (message) => {
    if (
      message.type() === "error" &&
      /Content Security Policy/i.test(message.text())
    )
      errors.push("Kebijakan konten memblokir aset");
  });
  await p.goto("/");
  await p.getByLabel("Ulangi frasa sandi").waitFor();
  await shot("setup");
  await p.getByLabel("Frasa sandi", { exact: true }).fill(pw);
  await p.getByLabel("Ulangi frasa sandi").fill(pw);
  await click("Buat dan mulai");
  await expect(p.getByText("Laporan bulanan")).toBeVisible();
  await p.getByLabel("Tahun laporan").selectOption("2023");
  await p.getByRole("button", { name: "Rincian Januari 2023" }).click();
  await expect(p.getByText("Aset · Dompet")).toBeVisible();
  await shot("linked-report");
  await click("Riwayat");
  await expect(p.getByText("Belum ada riwayat lokal")).toBeVisible();
  await p.getByLabel("Sumber riwayat").selectOption("excel");
  await p.getByLabel("Tahun riwayat").selectOption("2023");
  await p.locator(".reportMonth button").first().click();
  await expect(p.locator(".reportDetails")).toBeVisible();
  await click("Ringkasan");
  await p.getByLabel("Excel untuk laporan").setInputFiles({
    name: "contoh.xlsx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    buffer: execFileSync(".venv/Scripts/python.exe", ["-m", "tests.fixture"]),
  });
  await expect(p.getByText("Laporan bulanan")).toBeVisible();
  await click("Tinjau impor");
  await expect(
    p.getByRole("button", { name: "Periksa pemetaan" }),
  ).toBeVisible();
  await click("Batal");
  await click("Isi bulan");
  await p.getByText("Tidak ada kewajiban").waitFor();
  await shot("empty");
  for (let i = 0; i < 5; i++) await click("Bulan sebelumnya");
  const positions = [
    "Dompet",
    "Tabungan",
    "Dana darurat",
    "Investasi",
    "Emas",
    "Deposito",
    "Reksa dana",
    "Kas",
    "Cicilan",
    "Kredit",
  ];
  // Create one liability between two assets to verify visual paste order.
  for (const i of [0, 8, 1, 2, 3, 4, 5, 6, 7, 9]) {
    const label = positions[i];
    await click(i < 8 ? "Tambah aset" : "Tambah kewajiban");
    await p.getByLabel("Alias").fill(label);
    await click("Simpan pos");
    await expect(p.getByRole("dialog")).toHaveCount(0);
  }
  const inputs = p.locator(".money input");
  await click("Pos");
  await p.getByRole("button", { name: "Turunkan Dompet" }).click();
  await expect(p.locator(".draggable").first()).toContainText("Tabungan");
  await p.locator(".draggable").nth(1).dragTo(p.locator(".draggable").first());
  await expect(p.locator(".draggable").first()).toContainText("Dompet");
  await click("Isi bulan");
  await inputs.first().press("ArrowDown");
  await expect(inputs.nth(1)).toBeFocused();
  await inputs.nth(1).press("Shift+Enter");
  await expect(inputs.first()).toBeFocused();
  await inputs.first().evaluate((input) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", "10.000\n20.000\n");
    input.dispatchEvent(
      new ClipboardEvent("paste", {
        bubbles: true,
        cancelable: true,
        clipboardData,
      }),
    );
  });
  await expect(inputs.nth(1)).toHaveValue("20.000");
  await expect(p.getByLabel("Cicilan", { exact: true })).toHaveValue("");
  await p.keyboard.press("Control+z");
  await expect(inputs.nth(1)).toHaveValue("");
  await click("Simpan perubahan");
  await expect(
    p.getByText("Lengkapi pos dan konfirmasi kewajiban."),
  ).toBeVisible();

  await inputs.first().fill("1.23");
  await expect(p.getByText(/Gunakan 0/)).toBeVisible();
  await shot("invalid");
  await inputs.first().fill("0");
  await p.getByLabel("Catatan bulan ini").fill("<b>Uji</b>\nLarik");
  const saved = () =>
    expect(p.getByText("Tersimpan di perangkat ini")).toBeVisible();
  await saved();
  await p.reload();
  await click("Isi bulan");
  await p.getByLabel("Periode").waitFor();
  for (let i = 0; i < 5; i++) await click("Bulan sebelumnya");
  await expect(inputs.first()).toHaveValue("0");
  await expect(inputs.nth(1)).toHaveValue("");
  await expect(p.locator("#note")).toHaveValue("<b>Uji</b>\nLarik");
  await p.locator("#note").fill("Dana darurat bertambah bulan ini.");
  for (const [i, v] of [
    1200000, 3100000, 8000000, 4000000, 2700000, 0, 750000, 0, 1200000, 0,
  ].entries()) {
    await inputs.nth(i).fill(String(v));
    await inputs.nth(i).press("Enter");
    if (i < 9) await expect(inputs.nth(i + 1)).toBeFocused();
  }
  await saved();
  await shot("monthly");
  await click("Riwayat");
  await expect(p.locator(".reportMonth")).toHaveCount(1);
  await p.locator(".reportMonth button").first().click();
  await click("Lanjutkan isian");
  await click("Simpan perubahan");
  await expect(inputs).toHaveCount(0);
  for (let j = 1; j <= 5; j++) {
    await click("Bulan berikutnya");
    await expect(inputs).toHaveCount(10);
    if (j === 1) {
      await expect(inputs.nth(1)).toHaveValue("3.100.000");
      await expect(p.locator("#summary")).toContainText("Rp0 · 0%");
      await expect(p.locator("#summary")).toContainText(
        "Saldo salinan belum disimpan",
      );
    }
    const start = Date.now();
    await inputs.first().focus();
    for (const v of [
      1200000 + 100000 * j,
      3100000 + 350000 * j,
      8000000 + 200000 * j,
      4000000 + (j === 3 ? -1400000 : 100000 * j),
      2700000,
      0,
      750000,
      0,
      1200000 - 50000 * j,
      0,
    ]) {
      await p.keyboard.type(String(v));
      await p.keyboard.press("Enter");
    }
    await p.keyboard.type("Saldo sintetis bulan ini.");
    await saved();
    if (j === 5) {
      await p.evaluate(() => scrollTo(0, 0));
      await shot("monthly");
      await p.keyboard.press("Control+s");
    } else await click("Simpan perubahan");
    await expect(inputs).toHaveCount(0);
    const elapsed = Date.now() - start;
    console.log("Siklus input otomatis (ms)", elapsed);
    expect(elapsed).toBeLessThan(120000);
  }
  await click("Ringkasan");
  await p.waitForTimeout(500);
  await p.getByLabel("Rentang").selectOption("6");
  await shot("dashboard");
  await p.locator(".journeys button").first().click();
  await expect(p.getByRole("dialog")).toContainText("Terendah");
  await click("Tutup");
  await p.getByLabel("Grafik", { exact: true }).selectOption("delta");
  await p.getByLabel("Rentang").selectOption("-1");
  await p.getByLabel("Rentang").selectOption("6");
  await p.getByLabel("Filter laporan").selectOption("down");
  await expect(p.locator(".reportMonth")).toHaveCount(1);
  p.once("dialog", (d) => d.accept());
  const download = p.waitForEvent("download");
  await click("Unduh CSV");
  const csv = await download;
  const stream = await csv.createReadStream();
  let data = "";
  for await (const chunk of stream) data += chunk.toString();
  expect(data.trim().split("\n")).toHaveLength(2);
  expect(data).toContain("Kekayaan bersih");
  await csv.delete();
  await click("Riwayat");
  await expect(p.locator(".reportMonth")).toHaveCount(6);
  await p.getByLabel("Cari riwayat").fill("Dana darurat bertambah");
  await expect(p.locator(".reportMonth")).toHaveCount(1);
  await p.getByLabel("Cari riwayat").fill("");
  await p.getByLabel("Filter laporan").selectOption("up");
  await expect(p.locator(".reportMonth")).toHaveCount(4);
  await p.locator(".reportMonth button").first().click();
  await click("← Riwayat");
  await expect(p.getByLabel("Filter laporan")).toHaveValue("up");
  await p.getByLabel("Filter laporan").selectOption("all");
  await click("Matriks");
  await expect(p.locator("table")).toBeVisible();
  await p
    .getByRole("button", { name: /^Edit / })
    .last()
    .click();
  await expect(p.locator(".matrixEdit")).toBeVisible();
  await p.setViewportSize({ width: 360, height: 820 });
  await expect(p.locator(".matrixEdit .activeColumn").first()).toBeVisible();
  expect(
    await p
      .locator(".matrixEdit")
      .evaluate((t) => t.scrollWidth <= t.parentElement!.clientWidth + 1),
  ).toBeTruthy();
  await shot("matrix-mobile");
  await p.setViewportSize({ width: 1280, height: 920 });
  await p.getByLabel("Nilai baru Dompet").fill("1000");
  await p.keyboard.press("Control+z");
  await expect(p.getByText("Simpan perubahan")).toBeDisabled();
  await click("Batal");
  await click("Daftar bulan");
  await p.locator(".reportMonth button").first().click();
  await click("Edit bulan");
  const newAmount = p.getByLabel("Nilai baru Dompet");
  await newAmount.fill("1.23");
  await expect(p.getByText("Simpan perubahan")).toBeDisabled();
  await newAmount.fill("1750000");
  await p.getByLabel("Catatan bulan ini").fill("Revisi histori");
  await shot("edit-history");
  await p.setViewportSize({ width: 360, height: 900 });
  await shot("edit-mobile");
  await click("Simpan perubahan");
  await expect(p.getByText(/Perubahan .* tersimpan/)).toBeVisible();
  await expect(p.locator(".reportDetails")).toContainText("1.750.000");
  await expect(p.locator(".reportDetails")).toContainText("Versi 2");
  await expect(p.locator(".reportDetails")).toContainText("Revisi histori");
  await p.setViewportSize({ width: 1280, height: 950 });
  await shot("month-detail");
  await p.locator("summary").filter({ hasText: "Versi 1" }).click();
  p.once("dialog", (d) => d.accept());
  await click("Pulihkan versi 1");
  await expect(p.locator(".reportDetails")).toContainText("Versi 3");
  await expect(p.locator(".reportDetails")).toContainText("1.700.000");
  for (const width of [1280, 768, 390, 360]) {
    await p.setViewportSize({ width, height: 900 });
    for (const [i, name] of [
      "Isi bulan",
      "Riwayat",
      "Pos",
      "Impor",
      "Pengaturan",
      "Ringkasan",
    ].entries()) {
      if (name === "Impor") await click("Pengaturan");
      await click(name);
      await expect(p.getByText("Memuat…")).toHaveCount(0);
      await p.waitForTimeout(130);
      await shot(width + "-" + i);
    }
  }
  await p.setViewportSize({ width: 1280, height: 900 });
  await click("Isi bulan");

  await expect(p.locator("#note")).toHaveJSProperty("readOnly", true);
  await click("Edit bulan");
  await expect(inputs).toHaveCount(10);
  await p.locator("#note").fill("Batal sintetis");
  await saved();
  p.once("dialog", (d) => d.accept());
  await click("Batalkan edit");
  await expect(p.locator("#note")).toHaveValue("Saldo sintetis bulan ini.");
  await click("Edit bulan");
  await inputs.first().fill("1800000");
  await p.locator("#note").fill("Revisi gabungan");
  await click("Simpan perubahan");
  await expect(p.locator("#note")).toHaveValue("Revisi gabungan");
  await expect(inputs).toHaveCount(0);
  await click("Bulan berikutnya");
  await p.getByText("Tetap sama").first().click();
  await saved();
  await click("Samarkan");
  await expect(p.getByText("Dompet")).toHaveCount(0);
  await click("Tampilkan");
  await click("Pengaturan");
  await click("Impor");
  const fixture = execFileSync(".venv/Scripts/python.exe", [
    "-m",
    "tests.fixture",
  ]);
  await p.getByLabel("Workbook").setInputFiles({
    name: "simulasi.xlsx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    buffer: fixture,
  });
  await click("Periksa pemetaan");
  await p.getByLabel("2023-01").selectOption("final");
  await p.getByText("Periksa nilai", { exact: false }).nth(1).click();
  await shot("preview");
  p.once("dialog", (d) => d.accept());
  await click("Simpan 1 periode");
  await expect(p.getByText(/Impor selesai/)).toBeVisible();
  await click("Pengaturan");
  await p.getByLabel("Tema").selectOption("dark");
  await expect(p.locator("html")).toHaveAttribute("data-theme", "dark");
  await click("Buat cadangan");
  await expect(p.getByText(/Cadangan terverifikasi/)).toBeVisible();
  await click("Aktifkan salinan ganda");
  await expect(p.getByText(/Salinan di laptop diperiksa/)).toBeVisible();
  await click("Periksa salinan");
  await expect(p.getByText(/simulated-drive/)).toBeVisible();
  await shot("settings");
  await p.getByLabel("Target kekayaan").fill("100.000.000");
  await p.getByLabel("Kepadatan tabel").selectOption("yes");
  await p.getByLabel("Dana baru dari luar").selectOption("yes");
  await click("Simpan preferensi");
  await expect(p.locator("main")).toHaveClass("compact");
  await p.locator("summary").filter({ hasText: "Pulihkan cadangan" }).click();
  await p.getByLabel("Arsip di perangkat").selectOption("larik-terbaru.vault");
  await p.getByLabel("Frasa sandi cadangan").fill(pw);
  await click("Periksa cadangan");
  await expect(p.getByText("Pulihkan sekarang")).toBeVisible();
  await expect(p.locator(".compareBackup")).toContainText(
    "Preferensi aplikasi akan berubah",
  );
  p.once("dialog", (d) => d.accept());
  const xlsx = p.waitForEvent("download");
  await click("Ekspor Excel");
  const file = await xlsx;
  expect(file.suggestedFilename()).toMatch(/xlsx$/);
  await file.delete();
  await click("Ringkasan");
  await expect(p.locator(".goal")).toContainText("100.000.000");
  await click("Isi bulan");
  await shot("dark");
  await p.route("**/api/save", (r) =>
    r.fulfill({ status: 503, json: { error: "Simulasi gangguan" } }),
  );
  await inputs.nth(2).fill("500");
  await expect(p.getByText("Gagal menyimpan")).toBeVisible();
  await p.unroute("**/api/save");
  await click("Coba lagi");
  await saved();
  expect(
    await p.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  expect(await p.evaluate(() => caches.keys())).toEqual([]);
  const tab = await context.newPage();
  await tab.goto("/");
  await tab.getByRole("button", { name: "Isi bulan", exact: true }).click();
  await expect(tab.getByText("Dompet", { exact: true })).toBeVisible();
  await tab.getByRole("button", { name: "Edit bulan", exact: true }).click();
  await tab.getByLabel("Catatan bulan ini").fill("Catatan dari tab kedua");
  await expect(tab.getByText("Tersimpan di perangkat ini")).toBeVisible();
  await p.locator("#note").fill("Draf berbeda");
  await expect(
    p.getByRole("dialog", { name: "Versi lebih baru" }),
  ).toBeVisible();
  p.once("dialog", (d) => d.accept());
  await click("Muat versi tersimpan");
  await click("Isi bulan");
  await expect(p.locator("#note")).toHaveValue("Catatan dari tab kedua");
  await click("Bulan berikutnya");
  let quotes = 0;
  await p.route("**/api/rate", (r) =>
    ++quotes === 1
      ? r.fulfill({ status: 400, json: { error: "Kurs tidak tersedia" } })
      : r.fulfill({ json: { fx: "160000000", date: "2026-12-01" } }),
  );
  await click("Tambah aset");
  await p.getByLabel("Alias", { exact: true }).fill("Dolar");
  await p.getByLabel("Mata uang").selectOption("USD");
  await click("Simpan pos");
  await click("Ambil kurs lagi");
  await expect(p.getByLabel("Kurs Dolar")).toHaveValue("16000,0000");
  await p.getByLabel("USD Dolar").fill("10,25");
  await saved();
  await expect(p.locator(".usdFields")).toContainText("Rp164.000");
  await p.getByLabel("Kurs Dolar").fill("15000");
  await saved();
  await expect(p.locator(".usdFields")).toContainText("Rp153.750");
  await p.getByLabel("Dana baru dari luar").fill("50.000");
  await saved();
  p.once("dialog", (d) => d.accept());
  await click("Simpan perubahan");
  await expect(inputs).toHaveCount(0);
  await click("Ringkasan");
  await expect(p.getByText(/Setelah dikurangi dana baru/)).toContainText(
    "Rp50.000",
  );
  await click("Riwayat");
  await p.locator(".reportMonth button").first().click();
  await expect(p.locator(".detailLedger")).toContainText("US$10,25");
  await click("Edit bulan");
  await p.getByLabel("Nilai baru Dolar").fill("11,25");
  await p.keyboard.press("Control+s");
  await expect(p.locator(".detailLedger")).toContainText("168.750");
  p.once("dialog", (d) => d.dismiss());
  await click("Hapus bulan");
  await expect(p.locator(".detailLedger")).toBeVisible();
  p.once("dialog", (d) => d.accept());
  await click("Hapus bulan");
  await expect(p.locator(".detailLedger")).toHaveCount(0);
  await click("Kunci");
  await expect(tab.getByLabel("Frasa sandi")).toBeVisible();
  await expect(p.getByLabel("Frasa sandi")).toBeVisible();
  await shot("unlock");
  await p.getByLabel("Frasa sandi").fill(pw + "!");
  await click("Buka kunci");
  await expect(p.getByRole("alert")).toContainText("salah");
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});
