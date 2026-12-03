/**
 * Text beats over the fly-through, driven by the same master progress as the
 * camera. Writes three CSS variables per visible beat; the stylesheet turns
 * them into the slide/fade/parallax:
 *   --in    0 → 1 as the beat arrives
 *   --out   1 → 0 as it leaves
 *   --local 0 → 1 across the beat's whole window (for parallax / the hero word)
 */
const FADE = 0.022;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => {
  x = clamp01(x);
  return x * x * (3 - 2 * x);
};

export function createBeats(els, beats) {
  const items = els.map((el) => {
    const b = beats[Number(el.dataset.beat)];
    return { el, a: b.at[0], b: b.at[1], fadeOut: b.fadeOut ?? FADE, cta: b.layout === 'cta', shown: null, key: '' };
  });

  return {
    update(p) {
      for (const it of items) {
        const inK = it.a <= 0.0001 ? 1 : ease((p - it.a) / FADE);
        const outK = it.b >= 1 ? 1 : ease((it.b - p) / it.fadeOut);
        const vis = Math.min(inK, outK);
        const on = vis > 0.001;
        if (on !== it.shown) {
          it.el.classList.toggle('is-on', on);
          it.el.style.visibility = on ? 'visible' : 'hidden';
          it.shown = on;
        }
        if (!on) continue;
        const local = clamp01((p - it.a) / (it.b - it.a));
        const key = `${inK.toFixed(3)}|${outK.toFixed(3)}|${local.toFixed(4)}`;
        if (key === it.key) continue;
        it.key = key;
        const s = it.el.style;
        s.setProperty('--in', inK.toFixed(3));
        s.setProperty('--out', outK.toFixed(3));
        s.setProperty('--local', local.toFixed(4));
        s.opacity = vis.toFixed(3);
        if (it.cta) it.el.classList.toggle('is-live', vis > 0.6);
      }
    },
  };
}
