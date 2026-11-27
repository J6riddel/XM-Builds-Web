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
 */

export const site = {
  name: 'SOLCO',
  suffix: 'RESIDENCES',
  city: 'LOS ANGELES',
  /** Shown as "SOLCO / LOS ANGELES" under the logo. */
  get subline() {
    return `${this.name} / ${this.city}`;
  },
  bookLabel: 'BOOK A VIEWING',
  /** Length of the fly-through scroll track, in viewport heights. */
  journeyLength: 1000,
  /** Timecode bottom-left: total running time the scroll maps onto (seconds) and fps. */
  timecode: { duration: 154, fps: 24 },
};

export const nav = [
  { num: '01', label: 'PROJECT', href: '#chapter-1' },
  { num: '02', label: 'ARCHITECTURE', href: '#chapter-2' },
  { num: '03', label: 'RESIDENCES', href: '#residences' },
  { num: '04', label: 'LOCATION', href: '#closing' },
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
  { id: 2, num: '02', title: 'THE TOWER', range: [0.17, 0.42], still: '/stills/02.jpg', stillMobile: '/stills/02-m.jpg' },
  { id: 3, num: '03', title: 'THE SEAM', range: [0.42, 0.58], still: '/stills/03.jpg', stillMobile: '/stills/03-m.jpg' },
  { id: 4, num: '04', title: 'THE LOGGIA', range: [0.58, 0.75], still: '/stills/04.jpg', stillMobile: '/stills/04-m.jpg' },
  { id: 5, num: '05', title: 'THE INTERIOR', range: [0.75, 1.0], still: '/stills/05.jpg', stillMobile: '/stills/05-m.jpg' },
];

/**
 * Text beats over the fly-through. `chapter` links a beat to a chapter for
 * static mode. `layout`: 'hero' | 'left' (bottom-left headline) | 'cta'.
 * `ghost`: very large outlined word drifting behind the headline (optional).
 */
export const beats = [
  {
    chapter: 1,
    layout: 'hero',
    at: [0.0, 0.075],
    word: 'SOLCO',
    headline: ['Private residences', 'in Los Angeles'],
    body:
      'A tower of bronze glass and pale stone, rising from a quiet corner lot ' +
      'between the palms and the hills. Forty-two homes, each opened to the sky.',
    scrollHint: 'SCROLL TO ENTER',
  },
  {
    chapter: 2,
    layout: 'left',
    at: [0.19, 0.29],
    ghost: 'GESTURE',
    headline: ['THREE GESTURES,', 'one building.'],
    body: 'A glass shaft, a stone spine and a low east wing — held together as one calm form.',
  },
  {
    chapter: 2,
    layout: 'left',
    at: [0.3, 0.41],
    ghost: 'FORM',
    headline: ['FROM NOTHING,', 'a form.'],
    body: 'Gold-bronze against the Los Angeles skyline, catching the last of the sun.',
  },
  {
    chapter: 3,
    layout: 'left',
    at: [0.44, 0.57],
    ghost: 'SEAM',
    headline: ['A SEAM', 'of stone.'],
    body:
      'A pale stone spine runs the full height of the facade, splitting the glass ' +
      'and opening every home to the sky.',
  },
  {
    chapter: 4,
    layout: 'left',
    at: [0.6, 0.72],
    headline: ['A ROOM', 'outdoors.'],
    body: 'Every residence opens onto a deep glass loggia — warm light inside, the city spread out behind.',
  },
  {
    chapter: 5,
    layout: 'left',
    at: [0.77, 0.85],
    headline: ['DARK WOOD,\nPALE STONE,', 'indirect light.'],
    body: 'Walnut, travertine and light that never shows its source.',
  },
  {
    chapter: 5,
    layout: 'left',
    at: [0.86, 0.93],
    headline: ['THE CITY,', 'in silence.'],
    body:
      'Wood, stone and warm light. Traffic outside — and inside, only the rhythm of home.',
  },
  {
    chapter: 5,
    layout: 'cta',
    at: [0.945, 1.01],
    headline: ['SEE IT', 'in person.'],
    buttons: [
      { label: 'BOOK A PRIVATE VIEWING', href: '#closing', style: 'solid' },
      { label: 'EXPLORE THE RESIDENCES', href: '#residences', style: 'outline' },
    ],
  },
];

export const residences = {
  label: 'THE RESIDENCES',
  intro: 'Forty-two homes across twenty-nine floors. Three ways to live in the tower.',
  items: [
    {
      name: 'LOGGIA RESIDENCE',
      meta: ['2 – 3 BEDROOMS', '1,950 – 2,600 SF', 'FLOORS 4 – 18'],
      image: '/stills/res-loggia.jpg',
    },
    {
      name: 'CORNER RESIDENCE',
      meta: ['3 BEDROOMS', '2,800 – 3,300 SF', 'FLOORS 8 – 24'],
      image: '/stills/res-corner.jpg',
    },
    {
      name: 'PENTHOUSE',
      meta: ['4 BEDROOMS', '5,400 SF', 'FLOORS 27 – 29'],
      image: '/stills/res-penthouse.jpg',
    },
  ],
};

export const closing = {
  headline: ['BOOK A', 'private viewing.'],
  body: 'The sales gallery is open by appointment, seven days a week.',
  columns: [
    { title: 'SALES GALLERY', lines: ['By appointment', 'Los Angeles, California'] },
    { title: 'CONTACT', lines: ['+1 (310) 555-0142', 'viewings@solco.example'] },
    { title: 'FOLLOW', lines: ['Instagram', 'Journal'] },
    { title: 'LEGAL', lines: ['Privacy', 'Equal Housing Opportunity'] },
  ],
  copyright: '© SOLCO RESIDENCES. ALL RENDERINGS ARE ARTIST CONCEPTS.',
  loopLabel: 'RETURN TO THE SITE',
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
