// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
  integrations: [react()],
  // Recarga en caliente cuando cambian los TOML de /config
  vite: {
    server: { watch: { ignored: ['!**/config/**'] } },
  },
});
