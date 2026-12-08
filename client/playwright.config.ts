import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:3005',
    trace: 'on-first-retry',
  },
  webServer: [
    {
      command: 'node dist/e2e-server.js',
      cwd: '../server',
      url: 'http://127.0.0.1:5000/api/health',
      reuseExistingServer: false,
      timeout: 60000,
      env: {
        CLIENT_URL: 'http://localhost:3005',
      },
    },
    {
      command: 'npx next start -p 3005',
      url: 'http://127.0.0.1:3005',
      reuseExistingServer: false,
      timeout: 60000,
    },
  ],
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
