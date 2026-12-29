import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  use: { baseURL: "http://127.0.0.1:4193" },
  projects: [
    { name: "Desktop", use: devices["Desktop Chrome"] },
    { name: "Mobil", use: devices["Pixel 7"] },
  ],
  webServer: [
    {
      cwd: "apps/portal",
      command: "node test-preview.mjs --multi",
      url: "http://127.0.0.1:4193",
      reuseExistingServer: false,
      env: { BUS_BB_CONNECTOR_API_KEY: "" },
    },
    {
      cwd: "apps/portal",
      command: "node test-preview.mjs",
      url: "http://127.0.0.1:4194",
      reuseExistingServer: false,
      env: { BUS_BB_CONNECTOR_API_KEY: "", PORTAL_STAGE: "test" },
    },
  ],
});
