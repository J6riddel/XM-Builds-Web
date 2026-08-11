# XM Builds — Website Case Study

A local-SEO site for a York Region deck, fence and renovation contractor.
Astro → GitHub Pages, at **xmbuilds.com**.

This README is the running record of *why* the site is built this way. It gets
updated as the project moves.

---

## The strategy in one paragraph

Instead of fighting established firms head-on for "deck builder aurora", the site
targets the research stage that comes 4–8 weeks earlier: **municipal deck permit
rules**. Firecrawl research found that SERP is weak, high-intent, and largely
uncontested — so permit guides capture the search and earn trust, then point
readers to the build work.

The guides are a **free public resource, deliberately kept separate from what XM
Builds sells.** The business designs and builds decks and fences; it does not
process permits, and nothing on the site claims otherwise. Applications in Ontario
are made by the property owner or their designer, and the municipality is the
authority — the guides say so on every page. Publishing genuinely useful reference
material that isn't a sales pitch is what makes it credible.

**Two funnels, not one blended site.** Permit content lives entirely in `/guides/`.
Commercial pages — home, services, service areas — are about footings, framing,
materials and pricing, and carry no by-law sections. Guides circulate to each other
to build topical authority around permits, then offer a single exit to the
commercial side. Measured on the built HTML, every commercial page now sits at the
bare header/footer baseline for permit terms, while a guide carries 82.

## What the research found

Ten searches, nine structured scrapes and three site maps via Firecrawl (~93
credits) across Aurora, Newmarket, Richmond Hill, Vaughan and Markham.

**1. The permit SERP is weak.** Page one for "deck permit Aurora" is PDFs, Reddit
and Facebook. `yourdeck.ca` ranks **#1 by uploading the Town's own PDF to their
WordPress uploads folder** — and repeats the trick for Richmond Hill and Vaughan.

**2. Nobody serious covers Aurora.** `local.click` runs programmatic permit pages
for Newmarket, Vaughan, Brampton, Barrie and Whitby — but not Aurora. Elmid owns
Richmond Hill. Aurora was the softest target available, so it led Wave 1.

**3. No page-one result uses `FAQPage` schema.** Elmid uses Article+WebPage, GV
Decks ships no structured data at all. Free rich-result eligibility, unclaimed.

**4. Published permit data openly contradicts itself.** For Vaughan, three page-one
sources gave three different answers. Scraping the City directly resolved it: the
200 sq ft exemption applies **only to unattached decks**; any deck attached to the
house needs a permit regardless of size. Both "contradictory" sources were
describing different cases. That distinction is now the spine of the Vaughan
guide — and it is the kind of thing you only get by going to the source.

**5. Leaders publish hard numbers.** RenoHeal posts "$5M insured, WSIB, $150 min +
$90/hr". Green Side Up posts a 10-year warranty and TrexPro Platinum. Everyone
ranking below them writes "quality craftsmanship". `TrustBar.astro` renders only
signals that are real, and renders nothing when they aren't — an empty strip is an
honest prompt, vague claims are not.

## Decisions worth explaining

**Ship `noindex`, flip per page.** The risk for a new domain isn't page count —
it's Google's **doorway page** policy, which explicitly targets pages generated
for many cities. Ten find-replace city pages trip it as fast as forty. So
`SITE_INDEXABLE` in `src/config/indexing.mjs` starts `false`: every page renders
`noindex` and the sitemap is empty until content is genuinely real. Google never
sees a draft.

**One source of truth for indexing.** The sitemap filter (`astro.config.mjs`) and
the meta robots tag (`Seo.astro`) both import `isIndexable()` from the same
module. A page listed in the sitemap while tagged `noindex` sends contradictory
signals; sharing one helper makes that state unreachable. `npm run check:seo`
asserts it.

**Real `lastmod`, not build time.** Wired to each content file's actual mtime. A
build-time stamp makes every page look edited on every deploy until Google stops
trusting the signal — which matters here because permit guides get re-verified and
need prompt recrawls. `priority` and `changefreq` are omitted; Google ignores both.

**Permit facts can't ship unsourced.** `PermitBlock.astro` requires `sourceUrl` and
`verifiedDate` as props, and the collection schema makes them mandatory — enforced
by types, not discipline. Given three page-one sources currently disagree about
Vaughan, showing our work *is* the differentiator. Blocks older than six months
self-flag as stale.

**Guides pillar, not inline sections.** Permit content became its own page class
feeding the money pages, rather than a section inside city pages. It captures the
search *and* supplies the genuinely per-city content that keeps location pages
from reading as doorways.

**Permits are reference material, not a service.** The site makes no claim that XM
Builds handles permits. Each guide carries an "about these guides" note stating
that applications are the owner's or designer's and the municipality is the
authority. Marketing a service that isn't offered would undermine the exact
credibility this content is meant to build.

**`PermitBlock` is the only place figures appear.** The component takes `sourceUrl`
and `verifiedDate` as required props and the collection schema makes them
mandatory, so a permit number cannot render anywhere on the site without its
source attached. Commercial pages don't restate figures at all — which also means
there is only one place to update when a by-law changes.

**No automated monitoring.** Firecrawl runs on demand only, by request.

## Current state — Wave 1

12 pages built, all `noindex`, all checks passing.

| | |
|---|---|
| Core | `/`, `/about`, `/contact` |
| Hubs | `/services/`, `/service-areas/`, `/guides/` |
| Services | Custom decks, fence installation |
| Cities | Aurora, Vaughan |
| **Guides** | **Deck permits in Aurora, deck permits in Vaughan** |

Two hub pages beyond the planned ten, because navigation needs them and they
distribute internal links.

Verified: 13 built pages (incl. 404), exactly one H1 each, no heading level skips,
unique titles and descriptions, valid JSON-LD everywhere, and
`GeneralContractor` + `BreadcrumbList` + `Article` + `FAQPage` on the guides. The
indexing switch was toggled on to confirm the sitemap populates with 12 URLs and
consistent per-file `lastmod`, then returned to `false`.

## Blocked on real business data

Placeholders in `src/config/site.ts` must be replaced before going live:

- **NAP** — phone, email, address/service-area status, hours. Must match the Google
  Business Profile exactly; mismatched schema is worse than none.
- **Trust signals** — licence, insurance amount, WSIB, warranty, years.
- **Form endpoint** — GitHub Pages can't process a POST. Needs Web3Forms or
  Formspree; until then the form degrades to `mailto:` rather than silently
  swallowing leads.
- **DNS** — four GitHub A records + `www` CNAME for xmbuilds.com.

## Next

- Wave 2 (+8) once Wave 1 is indexed: renovation services, Richmond Hill,
  Newmarket, Markham.
- Wave 3 gated on Search Console impressions — build only what already draws them.
- Fence by-law guides (the second soft pillar; pool enclosure rules are legally
  mandated in Ontario and tie to a high-ticket service).

## Commands

```bash
npm run dev         # local dev server
npm run build       # static build to dist/
npm run check:seo   # H1s, heading order, titles, schema, sitemap consistency
```

## Conventions

- Nothing is committed, pushed or deployed without explicit request.
- No `Co-Authored-By` trailer (`includeCoAuthoredBy: false` in `.claude/settings.json`).
- Structure was modelled on top-ranking competitors; **no copy, images or CSS was
  taken from them.** Duplicated text would be filtered by Google anyway.
