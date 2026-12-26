import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'happy-dom',
      environmentOptions: {
        happyDOM: {
          settings: {
            handleDisabledFileLoadingAsSuccess: true,
          },
        },
      },
      setupFiles: ['./tests/setup.ts'],
      include: ['tests/**/*.spec.ts'],
    },
  }),
);
