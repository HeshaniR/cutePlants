import os from 'node:os';
import path from 'node:path';
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  outputDir: path.join(os.tmpdir(), 'cuteplants-pw-results'),
  timeout: 30_000,
  expect: {
    timeout: 8_000,
  },
  fullyParallel: true,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    channel: 'chrome',
    headless: true,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      // Compact budget Android phones & Accessibility Large Display Size
      name: 'android-compact',
      use: {
        viewport: { width: 320, height: 658 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      // #1 most common Android viewport (Samsung Galaxy A/S series, Redmi, Realme)
      name: 'android-common',
      use: {
        viewport: { width: 360, height: 800 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      // #2 most common Android viewport (Pixel, Galaxy Ultra, OnePlus)
      name: 'android-large',
      use: {
        viewport: { width: 412, height: 915 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      // Standard phone portrait (390x844)
      name: 'mobile',
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      // Phone rotated sideways (Landscape)
      name: 'android-landscape',
      use: {
        viewport: { width: 800, height: 360 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: 'tablet',
      use: {
        viewport: { width: 768, height: 1024 },
        hasTouch: true,
      },
    },
    {
      name: 'desktop',
      use: {
        viewport: { width: 1280, height: 800 },
      },
    },
  ],
  webServer: {
    command: 'node scripts/serve-dist.mjs',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
    timeout: 15_000,
  },
});
