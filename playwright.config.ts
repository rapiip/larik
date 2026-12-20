import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  timeout: 110000,
  expect: { timeout: 4500 },
  workers: 1,
  use: {
    actionTimeout: 6000,
    channel: "msedge",
    baseURL: "http://127.0.0.1:18764",
    viewport: { width: 1440, height: 980 },
  },
  webServer: {
    command: ".venv\\Scripts\\python.exe -m tests.browser_server",
    url: "http://127.0.0.1:18764",
    reuseExistingServer: false,
  },
});
