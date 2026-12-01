import { defineConfig } from '@playwright/test';

const frontend = 'http://127.0.0.1:5188';
const backend = 'http://127.0.0.1:3201';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  use: { baseURL: frontend, actionTimeout: 15_000, trace: 'retain-on-failure' },
  webServer: [
    {
      command: 'npm run start --prefix ../backend',
      url: backend + '/health/ready',
      env: { NODE_ENV: 'development', PORT: '3201', ALLOWED_ORIGINS: frontend },
    },
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 5188 --strictPort',
      url: frontend,
      env: { VITE_API_BASE_URL: backend + '/api' },
    },
  ],
});
