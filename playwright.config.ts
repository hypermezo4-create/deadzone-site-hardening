import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
    testDir: "tests/e2e",
    timeout: 30_000,
    fullyParallel: true,
    retries: process.env.CI ? 1 : 0,
    reporter: process.env.CI ? "github" : "list",
    use: { baseURL: "http://127.0.0.1:3040", trace: "retain-on-failure" },
    webServer: {
        command: "npm run start -- -p 3040",
        url: "http://127.0.0.1:3040",
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
    },
    projects: [
        { name: "chromium", use: { ...devices["Desktop Chrome"] } },
        { name: "mobile", use: { ...devices["Pixel 7"] } },
    ],
});
