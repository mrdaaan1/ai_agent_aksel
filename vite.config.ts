
import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
// Fix: Import fileURLToPath for ESM compatibility to replace __dirname
import { fileURLToPath } from 'url';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react()],
      // Переменные окружения теперь доступны через import.meta.env.VITE_*
      // OpenRouter и Supabase ключи автоматически подставляются Vite
      resolve: {
        alias: {
          // Fix: Replace __dirname with path.dirname(fileURLToPath(import.meta.url))
          // to correctly resolve the current directory in an ESM context.
          '@': path.resolve(path.dirname(fileURLToPath(import.meta.url))),
        }
      }
    };
});