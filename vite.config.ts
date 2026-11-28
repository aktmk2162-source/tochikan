import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  build: { modulePreload: { polyfill: false } },
  test: {
    environment: 'node',
    fileParallelism: false,   // テストファイルの取りこぼしを防ぐため、順に走らせます
  },
});
