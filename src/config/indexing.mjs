/**
 * Single source of truth for whether a page may be indexed.
 *
 * This module is imported by BOTH `astro.config.mjs` (to filter the sitemap)
 * and `src/components/Seo.astro` (to emit the meta robots tag). They must never
 * disagree: a page listed in the sitemap while tagged `noindex` sends Google
 * contradictory signals. Sharing this one module makes that impossible.
 *
 * Plain .mjs (not .ts) so the Astro config can import it without any transform.
 */

import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(HERE, '..', '..');

/**
 * Global kill switch. While false, EVERY page renders `noindex` and the sitemap
 * is empty, regardless of the per-page settings below.
 *
 * Flip to true only once Wave 1 content is genuinely finished and permit figures
 * have been spot-checked against their municipal sources. Shipping placeholder
 * content to Google is what gets a new domain classified as thin/doorway — this
 * flag means Google never sees a draft.
 */
export const SITE_INDEXABLE = false;

/**
 * Per-page overrides, keyed by pathname with leading and trailing slashes.
 * Anything absent defaults to indexable (subject to SITE_INDEXABLE).
 *
 * Keeping this as an explicit registry rather than per-file frontmatter is
 * deliberate: the sitemap filter runs in the Astro config, where reading
 * collection frontmatter is awkward and easy to get subtly wrong. One registry,
 * one answer, both consumers.
 */
export const PAGE_INDEX_OVERRIDES = {
  '/thank-you/': false,
  '/404/': false,
};

/** Normalise any URL or path to a `/like/this/` pathname. */
export function toPathname(urlOrPath) {
  let pathname = urlOrPath;
  try {
    pathname = new URL(urlOrPath).pathname;
  } catch {
    // Already a bare path — use as-is.
  }
  if (!pathname.startsWith('/')) pathname = `/${pathname}`;
  if (!pathname.endsWith('/')) pathname = `${pathname}/`;
  return pathname;
}

/** Whether a given URL or pathname may be indexed and listed in the sitemap. */
export function isIndexable(urlOrPath) {
  if (!SITE_INDEXABLE) return false;
  const pathname = toPathname(urlOrPath);
  return PAGE_INDEX_OVERRIDES[pathname] ?? true;
}

/**
 * Map a pathname back to the content file that generated it, so the sitemap can
 * report a real `lastmod`.
 *
 * Why bother: Google uses `lastmod` to schedule recrawls, and a build-time
 * timestamp makes every page look edited on every deploy until Google stops
 * trusting the signal entirely. That matters more than usual here — permit
 * guides get re-verified against municipal sources, and an honest `lastmod` is
 * how those updates get recrawled promptly.
 */
const CONTENT_ROUTE_MAP = [
  { prefix: '/guides/', dir: 'src/content/guides' },
  { prefix: '/services/', dir: 'src/content/services' },
  { prefix: '/service-areas/', dir: 'src/content/locations' },
];

const STATIC_PAGE_MAP = {
  '/': 'src/pages/index.astro',
  '/about/': 'src/pages/about.astro',
  '/contact/': 'src/pages/contact.astro',
  '/services/': 'src/pages/services/index.astro',
  '/service-areas/': 'src/pages/service-areas/index.astro',
  '/guides/': 'src/pages/guides/index.astro',
};

function statMtime(relativePath) {
  try {
    return statSync(join(PROJECT_ROOT, relativePath)).mtime;
  } catch {
    return undefined;
  }
}

/**
 * Real modification date for a route, or undefined when it can't be resolved.
 * Returning undefined is intentional — omitting `lastmod` is honest, whereas
 * substituting the build time is an actively misleading signal.
 */
export function getRouteLastmod(urlOrPath) {
  const pathname = toPathname(urlOrPath);

  const staticFile = STATIC_PAGE_MAP[pathname];
  if (staticFile) return statMtime(staticFile);

  for (const { prefix, dir } of CONTENT_ROUTE_MAP) {
    if (pathname.startsWith(prefix) && pathname !== prefix) {
      const slug = pathname.slice(prefix.length).replace(/\/$/, '');
      if (!slug || slug.includes('/')) continue;
      return statMtime(`${dir}/${slug}.md`) ?? statMtime(`${dir}/${slug}.mdx`);
    }
  }

  return undefined;
}
