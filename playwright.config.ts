import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PORT ?? 3000);
const baseURL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "on-first-retry",
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } } },
    // Tableta solo para los recorridos por persona (sección 25: computadoras y tablets).
    { name: "tablet-chromium", testMatch: /personas\.spec\.ts/, use: { ...devices["Galaxy Tab S4"] } },
  ],
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port " + PORT,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // Las pruebas recorren la demostración sin cuentas; el acceso controlado se prueba aparte.
    env: { ROBOTICS_ACCESS: "demo" },
  },
});

