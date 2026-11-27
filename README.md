# SOLCO Residences — scroll-driven 3D site

A website you step inside. Scrolling flies a camera from an empty LA lot at sunset, up a
bronze-glass tower, round its stone spine, through a loggia and into the residence.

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
(the film-dolly feel), and that one value drives the camera, lighting, tower rise,
interior lights, text beats and HUD. No other trigger touches the camera.

**Two modes** (`src/ui/mode.js`):

| Mode | When | What you get |
|---|---|---|
| `3d` | any device with WebGL2 (phones get a lighter profile: pixel ratio ≤ 1.5, 1024² hard shadows, no MSAA) | sticky canvas + text overlay over a 1000vh scroll track |
| `static` | `prefers-reduced-motion`, data-saver, < 2 GB device memory, no WebGL2, or WebGL failure | stacked full-height chapters with rendered stills, native scroll |

Force either with `?mode=3d` or `?mode=static`.

**Fast first paint:** the first screen is HTML/CSS plus a ~110 KB poster still. The
Three.js scene (~250 KB gzipped) is lazy-loaded after `load` + idle and fades in over the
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
  cameraPath.js            ★ camera keyframes (progress → position / look-at / fov)
  lighting.js              ★ time-of-day keyframes (sunset → dusk → amber interior)
  dims.js                  tower / lot / residence dimensions in metres
  world.js                 ground, street, fence, palms, streetlights, city, hills
  tower.js                 the three masses, stone spine, slabs, balconies, rise ring
  interior.js              loggia + living room + kitchen, lamps and cove lights
  windows.js               shader patch: procedural lit windows / glass pane variation
  rise.js                  "from nothing" reveal (height uniform, shadow-safe)
  sky.js                   gradient dusk sky dome with sun
  textures.js              procedural canvas textures (stone, walnut, asphalt, fronds…)
  model.js                 optional GLB loader hook
public/stills/             rendered stills: chapter posters (+ -m portrait) and residence thumbnails
```

---

## Changing the copy

Everything is in **`src/config.js`**:

- **Project name / city:** `site.name`, `site.suffix`, `site.city` (the "SOLCO / LOS ANGELES"
  sub-line is built from these). The hero word is `beats[0].word`.
- **Nav:** `nav` — labels and anchors (`#chapter-N`, `#residences`, `#closing`).
- **Chapter titles:** `chapters[].title` (feeds the top-right label, right-hand list and kickers).
- **Headlines:** `beats[].headline` is `[sans, serif]` — the first half renders in the cream
  condensed sans, the second in gold italic serif. `\n` forces a line break.
  `body` is the small paragraph, `ghost` the big outlined word behind it, `at` the
  `[in, out]` window on master progress.
- **Residences list / footer:** `residences` and `closing`.
- **Page title + meta description:** `index.html`.

If you add or remove beats or move chapter ranges, check the camera keys in
`src/scene/cameraPath.js` still line up (each key has a `p` progress value).

## Changing the flight or the light

- `src/scene/cameraPath.js` — edit `KEYS`. Each key: `p` (progress), `pos`, `look`, `fov`.
- `src/scene/lighting.js` — edit `LIGHT_KEYS`: sun angle/colour, sky gradient, fog,
  exposure, city glow, interior lamp level, bloom.
- `src/scene/dims.js` — tower size, floors, and which floor the camera enters.

Debug: in 3D mode, run `__solco.jump(0.5)` in the console to land on any progress value.

## Using your own GLB (Meshy AI, Spline, Blender…)

1. Put the file at `public/models/tower.glb`.
2. In `src/config.js` set `model.url = '/models/tower.glb'`.
3. `model.replace: 'tower'` hides only the procedural tower (lot, city and interior stay);
   `'all'` hides the whole procedural world.
4. Position with `model.position` / `rotationY` / `scale` (metres; lot centred on the origin,
   street along +Z). Then adjust `cameraPath.js` to frame it.

The loader is only downloaded when a URL is set; if loading fails, the procedural scene stays.

## Regenerating the stills

The static-mode images and residence thumbnails are frames of the live scene. Open
`http://localhost:5173/?capture=0.5` (any progress value): the UI hides and the canvas
renders that exact frame; `window.__captureReady` turns true when it's done. Screenshot the
canvas at 1600×1000 (landscape) and 750×1334 (portrait `-m` versions) into `public/stills/`.
Current values: `01`=0, `02`=0.335, `03`=0.5, `04`=0.69, `05`=0.865, thumbnails 0.735 / 0.905 / 0.995.

---

Placeholder content: the phone number (555), `solco.example` email, unit sizes and floor
counts are illustrative — replace them before going live.
