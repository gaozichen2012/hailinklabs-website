import { defineConfig, devices } from '@playwright/test';

// Local preview traffic must bypass any system SOCKS proxy.
process.env.NO_PROXY = [process.env.NO_PROXY, '127.0.0.1', 'localhost']
  .filter(Boolean)
  .join(',');
process.env.no_proxy = process.env.NO_PROXY;

const production = process.env.PLAYWRIGHT_PRODUCTION === '1';
// A parallel checkout may already be serving a different candidate on 4321.
const previewPort = Number(process.env.SITE_PREVIEW_PORT ?? 4321);
if (!Number.isInteger(previewPort) || previewPort < 1 || previewPort > 65535)
  throw new Error('Invalid SITE_PREVIEW_PORT');
const localURL = `http://127.0.0.1:${previewPort}`;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: 4,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: production ? 'https://hailinklabs.com' : localURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: production
    ? undefined
    : {
        command: `astro preview --host 127.0.0.1 --port ${previewPort}`,
        url: localURL,
        reuseExistingServer: !process.env.CI && !process.env.SITE_PREVIEW_PORT,
        timeout: 60000,
        env: { ASTRO_PREVIEW_BACKGROUND: '1' },
      },
  projects: [
    {
      name: 'chromium-desktop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'chromium-mobile',
      use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium' },
    },
    { name: 'webkit-desktop', use: { ...devices['Desktop Safari'] } },
    { name: 'webkit-mobile', use: { ...devices['iPhone SE'] } },
  ],
});
