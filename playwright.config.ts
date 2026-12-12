import { defineConfig, devices } from "@playwright/test";

const port = 3918;
// Uses a browser that is already installed: Chrome on GitHub, Edge on Windows.
const channel = process.env.CI ? "chrome" : "msedge";

export default defineConfig({
  testDir: "tests",
  timeout: 45_000,
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  reporter: "list",
  use: { baseURL: `http://localhost:${port}`, channel },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel } },
    { name: "phone", use: { ...devices["Pixel 7"], channel }, testMatch: /phone|pages|site/ },
  ],
  webServer: [
    { command: "node tests/mailbox.mjs", port: 3919 },
    {
      command: `node node_modules/next/dist/bin/next start -p ${port}`,
      port,
      // Test leads go to tests/mailbox.mjs, never to a real inbox.
      env: { FORMSPREE_FALLBACK_URL: "http://localhost:3919/", RESEND_API_KEY: "", UPSTASH_REDIS_REST_URL: "", TURNSTILE_SECRET_KEY: "" },
    },
  ],
});
