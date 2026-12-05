import { defineConfig, devices } from '@playwright/test'
import base from './playwright.config'

// Chạy local bằng Microsoft Edge đã cài sẵn (không cần tải Chromium của Playwright).
export default defineConfig({
  ...base,
  reporter: [['list']],
  projects: [
    {
      name: 'msedge',
      use: { ...devices['Desktop Edge'], channel: 'msedge' },
    },
  ],
})
