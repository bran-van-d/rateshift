import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.pw.ts',
  workers: 1,
  forbidOnly: !!process.env.CI,
  use: {
    viewport: { width: 1280, height: 900 },
    reducedMotion: 'reduce',
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
})
