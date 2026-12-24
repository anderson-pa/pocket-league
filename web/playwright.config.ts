import { defineConfig, devices } from "@playwright/test";

const PORT = 3105;

// These tests empty their database first, so it is never taken from DATABASE_URL.
const databaseUrl = process.env.TEST_DATABASE_URL ?? "postgres://league:league@localhost:5432/league_test";

export default defineConfig({
  testDir: "e2e",
  workers: 1,
  use: { baseURL: `http://localhost:${PORT}`, ...devices["Pixel 7"] },
  webServer: {
    command: `node e2e/reset.ts && node scripts/migrate.ts && npx next build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    timeout: 180_000,
    env: { DATABASE_URL: databaseUrl, SCOREKEEPER_PASSCODE: "test-passcode" },
  },
});
