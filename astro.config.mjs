// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

import { isIndexable, getRouteLastmod } from './src/config/indexing.mjs';

// https://astro.build/config
export default defineConfig({
  // Custom domain from day one, so no `base` path is needed and every internal
  // link stays root-relative. Required for the sitemap to emit absolute URLs.
  site: 'https://xmbuilds.com',

  trailingSlash: 'always',

  /**
   * Fonts are self-hosted, subset and preloaded by Astro at build time — no
   * third-party connection, no render-blocking stylesheet. `optimizedFallbacks`
   * generates a metric-matched local fallback (size-adjust / ascent-override)
   * so the swap does not shift the H1, which is the LCP element on every page.
   * That is what makes a web font affordable here; a <link> to a font CDN would
   * not be.
   */
  fonts: [
    {
      name: 'Archivo',
      cssVariable: '--ff-archivo',
      provider: fontProviders.google(),
      // Variable weight range: one file covers text through display weights.
      weights: ['400 700'],
      styles: ['normal'],
      subsets: ['latin'],
      display: 'swap',
      optimizedFallbacks: true,
      fallbacks: ['ui-sans-serif', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
    },
    {
      name: 'IBM Plex Mono',
      cssVariable: '--ff-plex-mono',
      provider: fontProviders.google(),
      weights: [400, 500],
      styles: ['normal'],
      subsets: ['latin'],
      display: 'swap',
      optimizedFallbacks: true,
      fallbacks: ['ui-monospace', 'SFMono-Regular', 'Consolas', 'monospace'],
    },
  ],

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
