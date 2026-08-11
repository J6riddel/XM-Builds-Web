// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

import { isIndexable, getRouteLastmod } from './src/config/indexing.mjs';

// https://astro.build/config
export default defineConfig({
  // Custom domain from day one, so no `base` path is needed and every internal
  // link stays root-relative. Required for the sitemap to emit absolute URLs.
  site: 'https://xmbuilds.com',

  trailingSlash: 'always',

  integrations: [
    sitemap({
      // Shares one helper with Seo.astro so the sitemap and the meta robots tag
      // can never contradict each other.
      filter: (page) => isIndexable(page),

      serialize: (item) => {
        const lastmod = getRouteLastmod(item.url);
        // `priority` and `changefreq` are deliberately omitted — Google ignores
        // both, and emitting them only invites pointless tuning.
        return lastmod ? { url: item.url, lastmod } : { url: item.url };
      },
    }),
  ],

  vite: {
    plugins: [tailwindcss()],
  },
});
