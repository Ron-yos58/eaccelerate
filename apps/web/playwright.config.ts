import { defineConfig, devices } from "@playwright/test";

const address = "http://127.0.0.1:3112";

export default defineConfig({
  testDir: "./website-tests",
  timeout: 90_000,
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    ...devices["Desktop Chrome"],
    channel: process.env.EAC_TEST_CHROME === "1" ? "chrome" : undefined,
    baseURL: address,
    trace: "retain-on-failure",
  },
  webServer: {
    command:
      "node ./node_modules/next/dist/bin/next dev --webpack --hostname 127.0.0.1 --port 3112",
    url: address,
    timeout: 90_000,
    reuseExistingServer: false,
    env: {
      EAC_LOCAL_AUTH: "1",
      NEXT_PUBLIC_APP_URL: address,
      NEXT_TELEMETRY_DISABLED: "1",
    },
  },
});
