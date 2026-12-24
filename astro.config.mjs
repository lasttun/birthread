import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://www.birthread.com',
  output: 'static',
  adapter: cloudflare({
    platformProxy: { enabled: true }
  }),
  integrations: [sitemap()],
  vite: {
    plugins: [tailwindcss()]
  }
});
