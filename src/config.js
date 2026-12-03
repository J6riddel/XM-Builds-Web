/**
 * SITE CONFIG — every word on the site lives here.
 *
 * Headlines are written as [sans, serif]:
 *   the first string is set in the bold condensed cream sans (uppercase),
 *   the second in the gold upright sans. Use '\n' to force a line break.
 *
 * `at` values are positions on the master scroll progress (0 → 1) of the
 * 3D fly-through. Each beat fades in around `at[0]` and out around `at[1]`.
 * The camera path that matches these chapters lives in src/scene/cameraPath.js.
 *
 * Business details (phone, email, hours, service area) come from the main
 * branch's src/config/site.ts. Keep the two in sync.
 */

export const site = {
  name: 'XM',
  suffix: 'BUILDS',
  city: 'YORK REGION',
  /** Shown as "XM BUILDS / YORK REGION" under the logo. */
  get subline() {
    return `${this.name} ${this.suffix} / ${this.city}`;
  },
  bookLabel: 'GET A QUOTE',
  /** Length of the fly-through scroll track, in viewport heights. */
  journeyLength: 1000,
  /** Timecode bottom-left: total running time the scroll maps onto (seconds) and fps. */
  timecode: { duration: 154, fps: 24 },
};

export const nav = [
  { num: '01', label: 'PROCESS', href: '#chapter-1' },
  { num: '02', label: 'STRUCTURE', href: '#chapter-3' },
  { num: '03', label: 'WHAT WE BUILD', href: '#residences' },
  { num: '04', label: 'CONTACT', href: '#closing' },
];

/**
 * The five chapters of the fly-through. `range` is where the chapter sits on
 * the master progress; the right-hand chapter list and the top-right label
 * follow it. `still` / `stillMobile` are the images used in static mode
 * (mobile / reduced motion) — landscape and portrait. Regenerate them from the
 * live scene with ?capture=<progress> (see README).
 */
export const chapters = [
  { id: 1, num: '01', title: 'THE SITE', range: [0.0, 0.17], still: '/stills/01.jpg', stillMobile: '/stills/01-m.jpg' },
  { id: 2, num: '02', title: 'THE BUILD', range: [0.17, 0.42], still: '/stills/02.jpg', stillMobile: '/stills/02-m.jpg' },
  { id: 3, num: '03', title: 'THE DETAIL', range: [0.42, 0.58], still: '/stills/03.jpg', stillMobile: '/stills/03-m.jpg' },
  { id: 4, num: '04', title: 'THE OUTDOOR ROOM', range: [0.58, 0.75], still: '/stills/04.jpg', stillMobile: '/stills/04-m.jpg' },
  { id: 5, num: '05', title: 'THE FINISH', range: [0.75, 1.0], still: '/stills/05.jpg', stillMobile: '/stills/05-m.jpg' },
];

/**
 * Text beats over the fly-through. `chapter` links a beat to a chapter for
 * static mode. `layout`: 'hero' | 'left' (bottom-left headline) | 'cta'.
 * `ghost`: very large outlined word drifting behind the headline (optional).
 * `fadeOut`: how much progress the beat takes to fade out (default 0.022).
 *
 * The hero is the opening black screen: the logo centred with the offerings
 * underneath. Its copy clears first, then the black lifts onto the floor plan
 * as it starts drawing itself (the plan draws 0.08 \u2192 0.142, see rise.js).
 */
export const beats = [
  {
    chapter: 1,
    layout: 'hero',
    at: [0.0, 0.11],
    fadeOut: 0.06,
    offerings: ['General Contracting', 'Home Building', 'Outdoor Living'],
  },
  {
    chapter: 2,
    layout: 'left',
    at: [0.19, 0.29],
    headline: ['BASEMENT', 'remodeling.'],
    body: 'We finish basements: framing, insulation, drywall, flooring, lighting and bathrooms.',
  },
  {
    chapter: 2,
    layout: 'left',
    at: [0.3, 0.41],
    headline: ['THE FRAME', 'behind the walls.'],
    body: 'We check beam spans and connections against the drawings before framing inspections.',
  },
  {
    chapter: 3,
    layout: 'left',
    at: [0.44, 0.57],
    headline: ['FIXED SCOPE', 'written price.'],
    body: 'You get a fixed written scope and price before work starts, with one point of contact for trades, scheduling and budget.',
  },
  {
    chapter: 4,
    layout: 'left',
    at: [0.6, 0.72],
    headline: ['OUTDOOR', 'living.'],
    body: 'We include covered rooms, decks and fences in the same build schedule.',
  },
  {
    chapter: 5,
    layout: 'left',
    at: [0.77, 0.85],
    headline: ['FULL', 'interiors.'],
    body: 'We finish the inside as part of the same build: drywall, flooring, trim, millwork and lighting.',
  },
  {
    chapter: 5,
    layout: 'left',
    at: [0.86, 0.93],
    headline: ['KITCHEN', 'remodeling.'],
    body: 'We plan the layout, cabinets, counters and plumbing and electrical rough-ins, then manage every trade through to install.',
  },
  {
    chapter: 5,
    layout: 'cta',
    at: [0.945, 1.01],
    headline: ['BOOK A', 'site visit.'],
    buttons: [
      { label: 'PLAN A SITE VISIT', href: '#closing', style: 'solid' },
      { label: 'WHAT WE BUILD', href: '#residences', style: 'outline' },
    ],
  },
];

export const residences = {
  label: 'CUSTOM BUILD SERVICES',
  intro: 'We build custom homes, additions and whole-home renovations across York Region and the GTA. One team coordinates drawings and runs the job from site work to handover.',
  items: [
    {
      name: 'CUSTOM HOMES',
      // TODO: confirm new-home builder licence details before publishing a licence claim.
      meta: ['NEW CUSTOM HOMES', 'KNOCK-DOWN REBUILDS', 'SITE WORK · HANDOVER'],
      image: '/stills/res-loggia.jpg',
    },
    {
      name: 'ADDITIONS & RENOVATIONS',
      meta: ['REAR · SECOND-STOREY', 'GARAGE · BASEMENT', 'WHOLE-HOME RENOVATIONS'],
      image: '/stills/01.jpg',
    },
    {
      name: 'GENERAL CONTRACTING',
      meta: ['PERMITS · TRADES · SCHEDULE', 'FIXED SCOPE · WRITTEN PRICE', 'DECKS · FENCES · PERGOLAS'],
      image: '/stills/res-corner.jpg',
    },
  ],
};

export const closing = {
  headline: ['PLAN A', 'site visit.'],
  body: 'Planning a custom home, addition or whole-home renovation? We’ll walk the site with you and review what needs to go into the written scope.',
  /** columns[1].lines[1] must stay the email: the closing button mails it. */
  columns: [
    { title: 'SERVICE AREA', lines: ['York Region & the GTA', 'Aurora · Newmarket · Richmond Hill', 'Vaughan · Markham · King City'] },
    { title: 'CONTACT', lines: ['(437) 545-0470', 'xavier@xmbuilds.com'] },
    { title: 'HOURS', lines: ['Mon – Fri  8:00 – 18:00', 'Sat  9:00 – 16:00'] },
    { title: 'SERVICES', lines: ['Custom homes', 'Additions & renovations', 'General contracting'] },
  ],
  copyright: '© XM BUILDS. 3D SCENES ARE ILLUSTRATIVE.',
  loopLabel: 'BACK TO THE TOP',
};

/**
 * Project enquiry form, shown in the contact section (#quote).
 * `endpoint`: where the form POSTs its JSON. '/api/quote' is the Vercel
 * function in api/quote.js, which emails the enquiry (see that file for the
 * env vars it needs). Set it to null to fall back to opening the visitor's
 * email app with the enquiry pre-filled to closing.columns[1].lines[1].
 */
export const quoteForm = {
  endpoint: '/api/quote',
  label: 'START A PROJECT',
  title: 'Tell us about your project.',
  roles: ['Homeowner', 'General Contractor', 'Property Manager / Real Estate Investor'],
  projectTypes: ['New Construction', 'Renovation or Remodeling', 'General Contracting', 'Something Else'],
  submitLabel: 'SEND ENQUIRY',
  successTitle: 'Thanks, we got it.',
  successBody: 'We’ll be in touch within one business day.',
};

/**
 * Optional GLB model. Leave `url` null to use the procedural scene.
 * Drop a file in /public/models/ and point to it, e.g. '/models/house.glb'.
 *   replace: 'house'  → hides the procedural house, blueprint and deck; keeps the
 *                       lot, street, neighbours and interior
 *            'all'    → hides every procedural object (you supply the whole world)
 *   position / rotationY / scale → place the model in the procedural world
 *   (metres; the house is centred on the origin, the street runs along +Z).
 * The procedural house itself is generated from src/scene/floorplan.js.
 */
export const model = {
  url: null,
  replace: 'house',
  position: [0, 0, 0],
  rotationY: 0,
  scale: 1,
};
