/**
 * Single source of truth for business identity (NAP), trust signals and brand.
 *
 * Everything on the site — header, footer, LocalBusiness schema, click-to-call
 * links, contact page — reads from here. Change the phone number once and it
 * updates everywhere, which is the whole point: inconsistent NAP across pages
 * is one of the fastest ways to undermine local ranking signals.
 *
 * ⚠️ Values marked PLACEHOLDER must be replaced with real business details
 * before `SITE_INDEXABLE` is flipped on in ./indexing.mjs. The NAP here has to
 * match the Google Business Profile EXACTLY — mismatched schema is worse than
 * no schema at all.
 */

export const SITE = {
  name: 'XM Builds',
  legalName: 'XM Builds', // PLACEHOLDER — registered legal name if different
  url: 'https://xmbuilds.com',

  tagline: 'Custom decks, fences and home renovations across York Region & the GTA',

  // ---------------------------------------------------------------------------
  // NAP — Name, Address, Phone. Must match the Google Business Profile exactly.
  // ---------------------------------------------------------------------------
  phone: '+1-437-545-0470',
  phoneDisplay: '(437) 545-0470',
  email: 'xavier@xmbuilds.com',

  /**
   * Most contractors are a "service area business" with no storefront visitors.
   * If that's the case, leave `hasStorefront: false` and the address is omitted
   * from public display while still supporting the schema's areaServed.
   */
  hasStorefront: false,
  address: {
    street: '', // PLACEHOLDER
    locality: 'Aurora', // PLACEHOLDER
    region: 'ON',
    postalCode: '', // PLACEHOLDER
    country: 'CA',
  },

  // Approximate centre of the service area, used for LocalBusiness geo.
  geo: {
    latitude: 44.0065, // Aurora, ON — PLACEHOLDER, set to real base location
    longitude: -79.4504,
  },

  openingHours: [
    { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '08:00', closes: '18:00' },
    { days: ['Saturday'], opens: '09:00', closes: '16:00' },
  ],

  // ---------------------------------------------------------------------------
  // Trust signals.
  //
  // Research finding: the market leaders publish hard numbers — RenoHeal posts
  // "$5M insured, WSIB covered, $150 min + $90/hr", Green Side Up posts a 10-year
  // warranty and TrexPro Platinum status, Icon Decks puts "$25,000–$100,000+"
  // straight in its meta description. Everyone below them writes "quality
  // craftsmanship". Fill these in with real, defensible figures — or delete the
  // ones that can't be substantiated. Never publish a claim that isn't true.
  // ---------------------------------------------------------------------------
  trust: {
    yearsInBusiness: null as number | null, // PLACEHOLDER
    licenceNumber: '', // PLACEHOLDER
    insuranceAmount: '', // PLACEHOLDER e.g. '$5M liability'
    wsibCovered: false, // PLACEHOLDER
    warrantyYears: null as number | null, // PLACEHOLDER
    quoteResponseTime: '', // PLACEHOLDER e.g. 'within 24 hours'
    certifications: [] as string[], // PLACEHOLDER e.g. ['TrexPro']
  },

  serviceAreaLabel: 'York Region & the Greater Toronto Area',

  /**
   * Municipalities genuinely served, used for LocalBusiness `areaServed`.
   *
   * Intentionally broader than the set of city pages that exist: the business
   * serves these towns whether or not a page has been written for each one.
   * Only claim towns actually worked in — inflating this is a trust problem,
   * not an SEO win.
   */
  serviceAreas: [
    'Aurora',
    'Newmarket',
    'Richmond Hill',
    'Vaughan',
    'Markham',
    'King City',
    'Whitchurch-Stouffville',
    'East Gwillimbury',
    'Thornhill',
    'Woodbridge',
    'Maple',
    'North York',
  ] as string[],

  social: {
    // PLACEHOLDER — omit any that don't exist rather than linking dead profiles.
    instagram: '',
    facebook: '',
    google: '',
  },

  /**
   * GitHub Pages is static hosting and cannot process a form submission.
   * Set this to a Web3Forms or Formspree endpoint to make the quote form work.
   * While empty, QuoteForm falls back to a mailto: link so the page is never
   * a dead end for a visitor trying to reach the business.
   */
  formEndpoint: '', // PLACEHOLDER
} as const;

/** Digits-only phone for `tel:` links. */
export const telHref = `tel:${SITE.phone.replace(/[^+\d]/g, '')}`;

/**
 * True when enough real business data exists to publish trustworthy schema.
 *
 * Compares against the exact placeholder rather than sniffing for '000' — a
 * legitimate number like 437-545-1000 contains '000' and would have silently
 * hidden the phone number across the entire site.
 */
const PLACEHOLDER_PHONE = '+1-000-000-0000';
export const hasRealNAP = SITE.phone !== PLACEHOLDER_PHONE && SITE.phone.length > 0;
