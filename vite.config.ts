import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { defineConfig } from "vite";

// Keep bundled fonts on the same origin under the local content policy.
export default defineConfig(({ command }) => {
  // Run before Vite can empty dist. Docker has no access to the Windows profile.
  if (command === "build" && process.platform === "win32") {
    const local = ".venv/Scripts/python.exe";
    execFileSync(
      existsSync(local) ? local : "python",
      ["-m", "backend.update_backup"],
      {
        stdio: "inherit",
      },
    );
  }
  return { build: { assetsInlineLimit: 0 } };
});
