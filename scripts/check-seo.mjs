#!/usr/bin/env node
/**
 * Post-build SEO assertions.
 *
 * Turns the plan's verification checklist into something enforceable, so a
 * template regression can't quietly ship a second H1 or a duplicate title.
 *
 * Checks, per built page:
 *   - exactly one <h1>
 *   - no heading level skips (h1 → h3 without an h2)
 *   - title present and ≤ 60 characters
 *   - meta description present and 120–170 characters
 *   - canonical present
 *   - robots tag present, and consistent with the sitemap
 *   - JSON-LD parses, and guides carry FAQPage
 *
 * Run: npm run check:seo   (after npm run build)
 */

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const DIST = 'dist';
const errors = [];
const warnings = [];

if (!existsSync(DIST)) {
  console.error('✗ dist/ not found — run `npm run build` first.');
  process.exit(1);
}

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (entry.endsWith('.html')) out.push(full);
  }
  return out;
}

/** Strip tags/entities so heading text can be compared and reported readably. */
const textOf = (html) =>
  html
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&#\d+;/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const routeOf = (file) =>
  '/' +
  relative(DIST, file).split(sep).join('/').replace(/index\.html$/, '').replace(/\.html$/, '');

const files = walk(DIST);
const titles = new Map();
const descriptions = new Map();
const indexablePages = [];

for (const file of files) {
  const html = readFileSync(file, 'utf8');
  const route = routeOf(file);
  const is404 = route === '/404';

  // --- headings -------------------------------------------------------------
  const headings = [...html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => ({
    level: Number(m[1]),
    text: textOf(m[2]),
  }));

  const h1s = headings.filter((h) => h.level === 1);
  if (h1s.length !== 1) {
    errors.push(`${route} — expected exactly 1 <h1>, found ${h1s.length}${h1s.length ? `: ${h1s.map((h) => `"${h.text}"`).join(', ')}` : ''}`);
  }

  let previous = 0;
  for (const heading of headings) {
    if (previous && heading.level > previous + 1) {
      errors.push(
        `${route} — heading level skip: h${previous} → h${heading.level} at "${heading.text}"`
      );
    }
    previous = heading.level;
  }

  // --- title ----------------------------------------------------------------
  const title = textOf(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '');
  if (!title) {
    errors.push(`${route} — missing <title>`);
  } else {
    // Length targets exist to control how the snippet renders in search results,
    // so they don't apply to /404 — it never appears in a SERP by design.
    if (title.length > 60 && !is404) {
      warnings.push(`${route} — title is ${title.length} chars (target ≤60): "${title}"`);
    }
    if (titles.has(title)) {
      errors.push(`${route} — duplicate title, also on ${titles.get(title)}: "${title}"`);
    } else {
      titles.set(title, route);
    }
  }

  // --- description ----------------------------------------------------------
  const description = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1] ?? '';
  if (!description) {
    errors.push(`${route} — missing meta description`);
  } else {
    if ((description.length < 120 || description.length > 170) && !is404) {
      warnings.push(`${route} — description is ${description.length} chars (target 120–170)`);
    }
    if (descriptions.has(description)) {
      errors.push(`${route} — duplicate description, also on ${descriptions.get(description)}`);
    } else {
      descriptions.set(description, route);
    }
  }

  // --- canonical + robots ---------------------------------------------------
  if (!/<link\s+rel="canonical"\s+href="[^"]+"/i.test(html)) {
    errors.push(`${route} — missing canonical link`);
  }

  const robots = html.match(/<meta\s+name="robots"\s+content="([^"]*)"/i)?.[1];
  if (!robots) {
    errors.push(`${route} — missing meta robots`);
  } else if (!robots.includes('noindex') && !is404) {
    indexablePages.push(route);
  }

  // --- JSON-LD --------------------------------------------------------------
  const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  if (blocks.length === 0) {
    errors.push(`${route} — no JSON-LD found`);
  }
  for (const block of blocks) {
    try {
      const parsed = JSON.parse(block[1]);
      const types = (parsed['@graph'] ?? [parsed]).map((n) => n['@type']);
      if (route.startsWith('/guides/') && route !== '/guides/' && !types.includes('FAQPage')) {
        errors.push(`${route} — guide is missing FAQPage schema (the key differentiator)`);
      }
    } catch (err) {
      errors.push(`${route} — invalid JSON-LD: ${err.message}`);
    }
  }
}

// --- sitemap / noindex consistency -----------------------------------------
// The whole point of the shared isIndexable() helper: these two must agree.
const sitemapFiles = files.length ? readdirSync(DIST).filter((f) => f.startsWith('sitemap')) : [];
const sitemapUrls = new Set();
for (const f of sitemapFiles) {
  const xml = readFileSync(join(DIST, f), 'utf8');
  for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    if (!m[1].includes('sitemap')) sitemapUrls.add(new URL(m[1]).pathname.replace(/\/$/, '') || '/');
  }
}

for (const route of indexablePages) {
  const normalised = route.replace(/\/$/, '') || '/';
  if (!sitemapUrls.has(normalised)) {
    errors.push(`${route} — indexable but absent from the sitemap (signals contradict)`);
  }
}
for (const url of sitemapUrls) {
  const match = indexablePages.some((r) => (r.replace(/\/$/, '') || '/') === url);
  if (!match) {
    errors.push(`${url} — in the sitemap but noindexed (signals contradict)`);
  }
}

// --- report -----------------------------------------------------------------
console.log(`\nChecked ${files.length} built pages.`);
console.log(`Indexable: ${indexablePages.length} · In sitemap: ${sitemapUrls.size}`);

if (indexablePages.length === 0) {
  console.log(
    '\nℹ All pages are noindex — SITE_INDEXABLE is false in src/config/indexing.mjs.\n' +
      '  This is the intended pre-launch state: Google never sees placeholder content.'
  );
}

if (warnings.length) {
  console.log(`\n⚠ ${warnings.length} warning(s):`);
  for (const w of warnings) console.log(`  · ${w}`);
}

if (errors.length) {
  console.log(`\n✗ ${errors.length} error(s):`);
  for (const e of errors) console.log(`  · ${e}`);
  process.exit(1);
}

console.log('\n✓ All SEO structure checks passed.\n');
