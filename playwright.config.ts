
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  timeout: 30 * 1000, // 30000 ms (30 seconds)
  testDir: "./tests",
  fullyParallel: true,

  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,

  reporter: [
    ["list"], // Detailed console output

    // ["line"], // One-line progress output
    // ["dot"],  // Minimal console output

    ["html", {
      open: "never",
      outputFolder: "reports"
    }], // HTML Report

    // ["json", { outputFile: "reports/results.json" }],

    ["junit", {
      outputFile: "reports/results.xml"
    }], // JUnit XML Report

    ["./utils/CustomReporter.ts"], // Custom Reporter

    ["allure-playwright", {
      outputFolder: "allure-results"
    }], // Allure Report
  ],

  use: {
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",

    headless: process.env.CI ? true : false,

    // Set default viewport size for consistency
    viewport: { width: 1280, height: 720 },

    ignoreHTTPSErrors: true,

    // Permissions for geolocation-based tests
    permissions: ["geolocation"],
  },

  grep: /@master/,

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },

    // {
    //   name: "firefox",
    //   use: { ...devices["Desktop Firefox"] },
    // },
    // {
    //   name: "webkit",
    //   use: { ...devices["Desktop Safari"] },
    // },
  ],
});
