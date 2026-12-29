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
      command: "node test-preview.mjs --profiles",
      url: "http://127.0.0.1:4195",
      reuseExistingServer: false,
      env: {
        BUS_BB_CONNECTOR_API_KEY: "",
        PORTAL_STAGE: "test",
        PORTAL_PROFILE_DB: ":memory:",
        PORTAL_PROFILE_NAME: "Mein Havelland",
        PORTAL_OIDC_PORTAL: "havelland",
        PORTAL_OIDC_LABEL: "Havelland Login",
        PORTAL_OIDC_CLIENT_ID: "fixture",
        PORTAL_OIDC_CLIENT_SECRET: "fixture",
        PORTAL_OIDC_ISSUER: "https://identity.example.org",
        PORTAL_OIDC_REDIRECT_URI: "https://127.0.0.1:4195/auth/callback",
        PORTAL_OIDC_REGISTRATION: "1",
      },
    },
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
