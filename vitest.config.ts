import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Lo stesso alias dell'app.
  resolve: { alias: { '@': new URL('./app/src', import.meta.url).pathname } },
  test: {
    include: ['core/src/**/*.test.ts', 'stats/src/**/*.test.ts', 'app/src/*.test.ts', 'app/src/allenamento/**/*.test.ts', 'app/src/bot/**/*.test.ts', 'app/src/copie/**/*.test.ts', 'app/src/online/**/*.test.ts', 'app/src/storage/**/*.test.ts', 'app/src/screens/**/*.test.ts', 'app/src/suoni/**/*.test.ts', 'app/src/trofei/**/*.test.ts', 'app/src/ui/**/*.test.ts', 'online/**/*.test.ts'],
  },
});
