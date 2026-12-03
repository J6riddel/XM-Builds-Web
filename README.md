# SOLCO Residences — scroll-driven 3D site

XM Builds is a general contractor for custom homes, additions and whole-home renovations
in York Region and the GTA. The scroll-driven site follows a build from an empty lot
through structure, outdoor living and finished interiors.

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build → dist/
npm run preview   # serve the build
```

Stack: Vite + vanilla JS · Three.js · GSAP + ScrollTrigger · Lenis (synced to GSAP's ticker).

---

## How it works

**One master progress value (0 → 1)** drives everything. A single ScrollTrigger maps the
`#journey` scroll track to `master.target`; every frame `master.value` is damped toward it
(the film-dolly feel), and that one value drives the camera, lighting,
interior lights, the build sequence, text beats and HUD. No other trigger touches the camera.

**Two modes** (`src/ui/mode.js`):

| Mode | When | What you get |
|---|---|---|
| `3d` | any device with WebGL2 (phones get a lighter profile: pixel ratio ≤ 1.5, 1024² hard shadows, no MSAA) | sticky canvas + text overlay over a 1000vh scroll track |
| `static` | `prefers-reduced-motion`, data-saver, < 2 GB device memory, no WebGL2, or WebGL failure | stacked full-height chapters with rendered stills, native scroll |

Force either with `?mode=3d` or `?mode=static`.

**Fast first paint:** the first screen is HTML/CSS plus a ~110 KB poster still. The
Three.js scene (~275 KB gzipped) is lazy-loaded after `load` + idle and fades in over the
poster. Pixel ratio is capped at 2 and drops automatically if frames run slow. The
renderer skips frames when nothing moves.

---

## Files

```
index.html                 shell: fonts, poster preload
src/config.js              ★ ALL COPY: name, city, nav, chapters, beats, residences, footer, GLB model
src/main.js                boot: mode, master progress, navigation, lazy scene load
src/styles/main.css        all styling; tokens (colours, fonts) at the top
src/ui/
  render.js                builds the DOM from config (header, HUD, journey, residences, closing)
  beats.js                 fades/slides the headlines from master progress (--in/--out/--local)
  hud.js                   top-right chapter label, right-hand chapter list, timecode
  scroll.js                Lenis + GSAP ticker + ScrollTrigger wiring
  mode.js                  3d vs static decision
src/scene/
  index.js                 renderer, lights, env maps, bloom, per-frame apply(progress)
  floorplan.js             ★ THE HOUSE AS DATA: walls, openings, rooms, levels, roofs, porch, deck
  rise.js                  ★ build sequence: stage timings + the sweep/reveal shader patch
  cameraPath.js            ★ camera keyframes (progress → position / look-at / fov)
  lighting.js              ★ time-of-day keyframes (sunset → dusk → amber interior)
  house.js                 generates the house from the plan: footings, foundation, slab, stud
                           framing, joists, trusses, sheathing, brick, siding, shingles, trim,
                           windows, doors, drywall, floors, stair (also builds the neighbours)
  deck.js                  generates the deck: piers, posts, beam, joists, boards, stairs, railing
  blueprint.js             the gold plan lines, door swings, dimensions and room labels
  interior.js              furniture + lamps for the kitchen, dining and living room
  geom.js                  wall frames, opening-aware wall pieces, members, prisms
  dims.js                  lot, street and neighbouring rows in metres
  world.js                 lawns, street, sidewalks, driveways, fences, maples + spruce,
                           neighbouring houses, streetlights, horizon tree line
  windows.js               shader patch: procedural lit windows for distant houses
  sky.js                   gradient dusk sky dome with sun
  textures.js              procedural canvas textures (brick, siding, shingles, OSB, lumber…)
  model.js                 optional GLB loader hook
public/stills/             rendered stills: chapter posters (+ -m portrait) and residence thumbnails
```

---

## Changing the copy

Everything is in **`src/config.js`**:

- **Project name / city:** `site.name`, `site.suffix`, `site.city` (the "SOLCO / LOS ANGELES"
  sub-line is built from these). The opening black logo screen is `beats[0]`: its `offerings` are the line under the logo, and its `at` / `fadeOut` set when the black lifts onto the floor plan.
- **Nav:** `nav` — labels and anchors (`#chapter-N`, `#residences`, `#closing`).
- **Chapter titles:** `chapters[].title` (feeds the top-right label, right-hand list and kickers).
- **Headlines:** `beats[].headline` is `[sans, serif]` — the first half renders in the cream
  condensed sans, the second in gold upright sans. `\n` forces a line break.
  `body` is the small paragraph, `ghost` the big outlined word behind it, `at` the
  `[in, out]` window on master progress.
- **Residences list / footer:** `residences` and `closing`.
- **Page title + meta description:** `index.html`.

If you add or remove beats or move chapter ranges, check the camera keys in
`src/scene/cameraPath.js` and the stage timings in `src/scene/rise.js` still line up
(each has a `p` progress value).

## Changing the house

Everything 3D is generated from **`src/scene/floorplan.js`**, so edit the plan and the
blueprint, framing, cladding, glazing and interior walls all follow:

- **Walls** are centreline segments `{ a: [x, z], b: [x, z] }` per floor (`exterior`,
  `interior`), in metres. x is east, z is towards the street, the house is centred on 0.
- **Openings** sit on a wall: `at` (distance from `a` to the centre), `w`, `sill`, `head`
  and `type` (`window` · `door` · `patio` · `garage` · `opening`). `glass: 'clear'` makes a
  window see-through into the furnished rooms; others glow warm at dusk.
- **Rooms** are labels at a centre point. **LEVELS** sets floor heights, **ROOFS** the gables
  (pitch, eaves, rake), **PORCH** the front steps, **DECK** the deck (size, height,
  `material: 'cedar' | 'composite'`, joist spacing, railing, stair position).
- The build order and timing is **`STAGES`** in `src/scene/rise.js`: each stage has a
  progress window `p` and a sweep axis; the sweep extents are derived from the plan.
- Furniture in `src/scene/interior.js` is placed against the main-floor rooms; move it
  if you move the kitchen, living or dining walls.

## Changing the flight or the light

- `src/scene/cameraPath.js` — edit `KEYS`. Each key: `p` (progress), `pos`, `look`, `fov`.
- `src/scene/lighting.js` — edit `LIGHT_KEYS`: sun angle/colour, sky gradient, fog,
  exposure, city glow, interior lamp level, bloom.
- `src/scene/dims.js` — lot size, street position and the rows of neighbouring houses.

Debug: in 3D mode, run `__solco.jump(0.5)` in the console to land on any progress value.

## Using your own GLB (Meshy AI, Spline, Blender…)

1. Put the file at `public/models/house.glb`.
2. In `src/config.js` set `model.url = '/models/house.glb'`.
3. `model.replace: 'house'` hides the procedural house, its blueprint and deck (lot,
   street, neighbours and interior stay); `'all'` hides the whole procedural world.
4. Position with `model.position` / `rotationY` / `scale` (metres; lot centred on the origin,
   street along +Z). Then adjust `cameraPath.js` to frame it.

The loader is only downloaded when a URL is set; if loading fails, the procedural scene stays.

## Regenerating the stills

The static-mode images and residence thumbnails are frames of the live scene. Open
`http://localhost:5173/?capture=0.5` (any progress value): the UI hides and the canvas
renders that exact frame; `window.__captureReady` turns true when it's done. Screenshot the
canvas at 1600×1000 (landscape) and 750×1334 (portrait `-m` versions) into `public/stills/`.
Current values: `01`=0 (also the first-paint poster, so keep it at 0), `02`=0.335,
`03`=0.5, `04`=0.735, `05`=0.865; thumbnails `res-loggia`=0.765, `res-corner`=0.94,
`res-penthouse`=0.995 (960×720).

---

The 3D scene and stills are illustrative. XM Builds’ contact details, hours and service
area are listed in `src/config.js`.
