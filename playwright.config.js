import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/browser',
  timeout: 30000,
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: 'http://localhost:4173',
    browserName: 'chromium',
    trace: 'retain-on-failure',
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  webServer: { command: 'node serve.js', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'pages', testIgnore: /camera|film/ },
    // No imitation of a graphics card here: on a slow machine it falls behind, and the drawn scene reaches the page late.
    {
      name: 'camera',
      testMatch: /camera/,
      dependencies: ['pages'],
      use: { launchOptions: { args: ['--disable-gpu'] } },
    },
    { name: 'film', testMatch: /film/, use: { launchOptions: { args: ['--disable-gpu'] } } },
  ],
});
