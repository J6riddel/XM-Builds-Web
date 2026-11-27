/**
 * SITE CONFIG — every word on the site lives here.
 *
 * Headlines are written as [sans, serif]:
 *   the first string is set in the bold condensed cream sans (uppercase),
 *   the second in the gold italic serif. Use '\n' to force a line break.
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
  { num: '02', label: 'CRAFT', href: '#chapter-3' },
  { num: '03', label: 'SERVICES', href: '#residences' },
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
 * The hero `word` fills the screen width at about five characters.
 */
export const beats = [
  {
    chapter: 1,
    layout: 'hero',
    at: [0.0, 0.075],
    word: 'XM',
    headline: ['Custom decks & fences', 'across York Region'],
    body:
      'Decks, fences and home renovations built for Ontario winters — footings below ' +
      'the frost line, framing sized for the span, and a fixed written quote before work starts.',
    scrollHint: 'SCROLL TO ENTER',
  },
  {
    chapter: 2,
    layout: 'left',
    at: [0.19, 0.29],
    ghost: 'FOOTING',
    headline: ['FROM THE GROUND,', 'up.'],
    body: 'Footings go below the frost line, so what we build doesn’t heave after its first winter.',
  },
  {
    chapter: 2,
    layout: 'left',
    at: [0.3, 0.41],
    ghost: 'PLAN',
    headline: ['MEASURED TWICE,', 'built once.'],
    body:
      'A site visit, a layout and a fixed written price. No verbal numbers, ' +
      'and no allowances that quietly balloon later.',
  },
  {
    chapter: 3,
    layout: 'left',
    at: [0.44, 0.57],
    ghost: 'DETAIL',
    headline: ['THE PART', 'you don’t see.'],
    body:
      'What decides whether a deck is still solid in fifteen years is invisible once it’s ' +
      'finished — footing depth, joist spacing, how the ledger is flashed and fastened.',
  },
  {
    chapter: 4,
    layout: 'left',
    at: [0.6, 0.72],
    headline: ['A ROOM', 'outdoors.'],
    body:
      'Pressure-treated, cedar, composite or PVC — a deck designed around how you actually want to use the space.',
  },
  {
    chapter: 5,
    layout: 'left',
    at: [0.77, 0.85],
    headline: ['WOOD, STONE,', 'warm light.'],
    body: 'Renovations finished with the same care as the structure behind them.',
  },
  {
    chapter: 5,
    layout: 'left',
    at: [0.86, 0.93],
    headline: ['BUILT FOR', 'Ontario winters.'],
    body: 'Freeze-thaw, road salt and months of snow load. We build for the climate, not for photographs.',
  },
  {
    chapter: 5,
    layout: 'cta',
    at: [0.945, 1.01],
    headline: ['START WITH', 'a site visit.'],
    buttons: [
      { label: 'REQUEST A QUOTE', href: '#closing', style: 'solid' },
      { label: 'EXPLORE SERVICES', href: '#residences', style: 'outline' },
    ],
  },
];

export const residences = {
  label: 'WHAT WE BUILD',
  intro: 'Custom decks, fences and home renovations across York Region and the Greater Toronto Area.',
  items: [
    {
      name: 'CUSTOM DECKS',
      meta: ['PRESSURE-TREATED · CEDAR', 'COMPOSITE · PVC', 'FOOTINGS BELOW FROST'],
      image: '/stills/res-loggia.jpg',
    },
    {
      name: 'FENCE INSTALLATION',
      meta: ['PRIVACY · BOARD-ON-BOARD', 'COMPOSITE · CHAIN LINK', 'POOL ENCLOSURES'],
      image: '/stills/01.jpg',
    },
    {
      name: 'HOME RENOVATIONS',
      meta: ['INTERIORS', 'FIXED WRITTEN QUOTES', 'YORK REGION & THE GTA'],
      image: '/stills/res-corner.jpg',
    },
  ],
};

export const closing = {
  headline: ['GET A', 'written quote.'],
  body: 'We walk the site, measure, and give you a fixed written price. Booking over winter is how you get an early-summer start.',
  /** columns[1].lines[1] must stay the email: the closing button mails it. */
  columns: [
    { title: 'SERVICE AREA', lines: ['York Region & the GTA', 'Aurora · Newmarket · Richmond Hill', 'Vaughan · Markham · King City'] },
    { title: 'CONTACT', lines: ['(437) 545-0470', 'xavier@xmbuilds.com'] },
    { title: 'HOURS', lines: ['Mon – Fri  8:00 – 18:00', 'Sat  9:00 – 16:00'] },
    { title: 'SERVICES', lines: ['Custom decks', 'Fence installation', 'Home renovations'] },
  ],
  copyright: '© XM BUILDS. 3D SCENES ARE ILLUSTRATIVE.',
  loopLabel: 'BACK TO THE TOP',
};

/**
 * Optional GLB model. Leave `url` null to use the procedural scene.
 * Drop a file in /public/models/ and point to it, e.g. '/models/tower.glb'.
 *   replace: 'tower'  → hides the procedural tower, keeps lot/street/city/interior
 *            'all'    → hides every procedural object (you supply the whole world)
 *   position / rotationY / scale → place the model in the procedural world
 *   (metres; the lot is centred on the origin, the street runs along +Z).
 */
export const model = {
  url: null,
  replace: 'tower',
  position: [0, 0, 0],
  rotationY: 0,
  scale: 1,
};
