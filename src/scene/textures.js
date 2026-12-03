import { CanvasTexture, RepeatWrapping, SRGBColorSpace, LinearMipmapLinearFilter } from 'three';

/** Small seeded PRNG so the procedural textures look the same on every load. */
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTex(w, h, draw, { color = true, repeat = [1, 1] } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new CanvasTexture(c);
  if (color) t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  t.minFilter = LinearMipmapLinearFilter;
  return t;
}

function speckle(g, w, h, r, count, colors, size = [0.5, 1.5], alpha = [0.15, 0.6]) {
  for (let i = 0; i < count; i++) {
    g.globalAlpha = alpha[0] + r() * (alpha[1] - alpha[0]);
    g.fillStyle = colors[(r() * colors.length) | 0];
    const s = size[0] + r() * (size[1] - size[0]);
    g.fillRect(r() * w, r() * h, s, s);
  }
  g.globalAlpha = 1;
}

/** Soft low-frequency mottling: random blobs, blurred by the browser. */
function mottle(g, w, h, r, count, colors, radius, alpha) {
  g.save();
  g.filter = `blur(${radius * 0.6}px)`;
  for (let i = 0; i < count; i++) {
    g.globalAlpha = alpha * r();
    g.fillStyle = colors[(r() * colors.length) | 0];
    g.beginPath();
    g.arc(r() * w, r() * h, radius * (0.4 + r()), 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

export const tex = {
  dirt(repeat) {
    return canvasTex(512, 512, (g, w, h) => {
      const r = rng(11);
      g.fillStyle = '#6e5b48';
      g.fillRect(0, 0, w, h);
      mottle(g, w, h, r, 60, ['#5c4a3a', '#85705a', '#7a6650'], 50, 0.6);
      speckle(g, w, h, r, 9000, ['#4a3b2e', '#9a8670', '#3d3128', '#b09a80'], [0.6, 2.2]);
    }, { repeat });
  },
  asphalt(repeat) {
    return canvasTex(512, 512, (g, w, h) => {
      const r = rng(5);
      g.fillStyle = '#2e2e30';
      g.fillRect(0, 0, w, h);
      mottle(g, w, h, r, 40, ['#262628', '#38383a'], 60, 0.5);
      speckle(g, w, h, r, 14000, ['#1d1d1f', '#47474a', '#5a5856'], [0.5, 1.6]);
    }, { repeat });
  },
  concrete(repeat) {
    return canvasTex(512, 512, (g, w, h) => {
      const r = rng(7);
      g.fillStyle = '#a39b8f';
      g.fillRect(0, 0, w, h);
      mottle(g, w, h, r, 30, ['#958d81', '#b0a89c'], 70, 0.5);
      speckle(g, w, h, r, 5000, ['#857d72', '#c0b8ad'], [0.5, 1.4]);
      g.strokeStyle = 'rgba(60,55,50,0.55)';
      g.lineWidth = 2;
      for (let x = 0; x <= w; x += 128) {
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
      }
    }, { repeat });
  },
  /** Pale travertine with horizontal veining. `joints` draws tile/course joints. */
  stone(repeat, { joints = 0, seed = 3, base = '#d8cfbf' } = {}) {
    return canvasTex(1024, 1024, (g, w, h) => {
      const r = rng(seed);
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      mottle(g, w, h, r, 50, ['#cfc4b1', '#e3dbcd', '#c8bba5'], 90, 0.5);
      for (let i = 0; i < 160; i++) {
        const y = r() * h;
        g.strokeStyle = r() > 0.5 ? 'rgba(170,150,120,0.18)' : 'rgba(245,240,230,0.25)';
        g.lineWidth = 0.6 + r() * 2.2;
        g.beginPath();
        g.moveTo(0, y);
        for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.01 + i) * 3 + (r() - 0.5) * 2);
        g.stroke();
      }
      speckle(g, w, h, r, 2500, ['#a8977c', '#b9a88e'], [0.8, 2.6], [0.2, 0.5]);
      if (joints) {
        g.strokeStyle = 'rgba(120,105,85,0.45)';
        g.lineWidth = 2;
        const step = h / joints;
        for (let y = 0; y <= h; y += step) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
        for (let x = 0; x <= w; x += w / 2) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
      }
    }, { repeat });
  },
  /** Dark walnut. `panels` adds vertical panel joints. */
  walnut(repeat, { panels = 0, seed = 9 } = {}) {
    return canvasTex(512, 1024, (g, w, h) => {
      const r = rng(seed);
      g.fillStyle = '#4b2f1e';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) {
        const x = r() * w;
        const dark = r() > 0.5;
        g.strokeStyle = dark ? `rgba(30,16,8,${0.15 + r() * 0.35})` : `rgba(120,78,48,${0.1 + r() * 0.25})`;
        g.lineWidth = 0.5 + r() * 2.5;
        g.beginPath();
        const amp = 0.4 + r() * 1.4;
        const f = 0.002 + r() * 0.004;
        const ph = r() * 10;
        g.moveTo(x, 0);
        for (let y = 0; y <= h; y += 16) g.lineTo(x + Math.sin(y * f + ph) * amp, y);
        g.stroke();
      }
      if (panels) {
        g.fillStyle = 'rgba(15,8,4,0.85)';
        for (let x = 0; x <= w; x += w / panels) g.fillRect(x - 1.5, 0, 3, h);
      }
    }, { repeat });
  },
  fabric(repeat, base = '#ebe6dc') {
    return canvasTex(256, 256, (g, w, h) => {
      const r = rng(21);
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      speckle(g, w, h, r, 6000, ['#d9d2c5', '#f6f2ea'], [0.5, 1.2], [0.2, 0.5]);
    }, { repeat });
  },
  /** Canvas art for the living-room wall. */
  art() {
    return canvasTex(512, 640, (g, w, h) => {
      const r = rng(31);
      g.fillStyle = '#d9cfbd';
      g.fillRect(0, 0, w, h);
      g.filter = 'blur(18px)';
      const cols = ['#b48a5e', '#8f6a4c', '#e8dfcf', '#6f5a4a', '#c9a77c'];
      for (let i = 0; i < 12; i++) {
        g.globalAlpha = 0.35 + r() * 0.4;
        g.fillStyle = cols[i % cols.length];
        g.fillRect(r() * w * 0.8, r() * h * 0.8, 80 + r() * 260, 30 + r() * 160);
      }
      g.filter = 'none';
      g.globalAlpha = 1;
    });
  },
  /* ---- construction + residential materials. UVs are in metres, so
     `repeat` = tiles per metre (1 / tile size). ---- */

  /** Kiln-dried SPF lumber: pale, with long grain. */
  lumber() {
    return canvasTex(256, 512, (g, w, h) => {
      const r = rng(41);
      g.fillStyle = '#d9bc8c';
      g.fillRect(0, 0, w, h);
      mottle(g, w, h, r, 20, ['#cfae7c', '#e6cda0', '#c9a777'], 60, 0.5);
      for (let i = 0; i < 160; i++) {
        const x = r() * w;
        g.strokeStyle = `rgba(150,105,60,${0.08 + r() * 0.2})`;
        g.lineWidth = 0.5 + r() * 1.6;
        g.beginPath();
        g.moveTo(x, 0);
        for (let y = 0; y <= h; y += 16) g.lineTo(x + Math.sin(y * 0.01 + i) * 2, y);
        g.stroke();
      }
      // the odd knot
      for (let i = 0; i < 3; i++) {
        g.fillStyle = 'rgba(120,80,40,0.5)';
        g.beginPath();
        g.ellipse(r() * w, r() * h, 4 + r() * 5, 8 + r() * 8, 0, 0, Math.PI * 2);
        g.fill();
      }
    });
  },
  /** Oriented strand board. */
  osb(repeat = [0.8, 0.8]) {
    return canvasTex(512, 512, (g, w, h) => {
      const r = rng(43);
      g.fillStyle = '#c4a271';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) {
        const c = ['#b08a58', '#d6b888', '#a07c4c', '#cfae7a', '#8f6c40'][(r() * 5) | 0];
        g.fillStyle = c;
        g.globalAlpha = 0.35 + r() * 0.5;
        g.save();
        g.translate(r() * w, r() * h);
        g.rotate((r() - 0.5) * 1.2);
        g.fillRect(-14 - r() * 18, -2 - r() * 2, 28 + r() * 36, 4 + r() * 4);
        g.restore();
      }
      g.globalAlpha = 1;
      // sheet joints every 1.22 m (here: one per tile edge)
      g.fillStyle = 'rgba(70,50,30,0.55)';
      g.fillRect(0, 0, w, 2);
      g.fillRect(0, 0, 2, h);
    }, { repeat });
  },
  /** Running-bond brick with mortar joints. One tile = 0.8 m × 0.6 m (8 courses). */
  brick(colors = ['#8a4b36', '#7a3f2e', '#94553d', '#6e3a2b', '#9c5f45'], mortar = '#b9ae9e', seed = 51) {
    return canvasTex(512, 512, (g, w, h) => {
      const r = rng(seed);
      g.fillStyle = mortar;
      g.fillRect(0, 0, w, h);
      const rows = 8;
      const cols = 2.0; // bricks per row per tile = 4 (tile 0.8 m, brick ~0.2 m)
      const bh = h / rows;
      const bw = w / (cols * 2);
      const j = 5;
      for (let y = 0; y < rows; y++) {
        const off = y % 2 ? bw / 2 : 0;
        for (let x = -1; x < cols * 2 + 1; x++) {
          const bx = x * bw + off;
          g.fillStyle = colors[(r() * colors.length) | 0];
          g.fillRect(bx + j / 2, y * bh + j / 2, bw - j, bh - j);
          g.globalAlpha = 0.18;
          g.fillStyle = r() > 0.5 ? '#000' : '#fff';
          g.fillRect(bx + j / 2, y * bh + j / 2, bw - j, (bh - j) * (0.3 + r() * 0.4));
          g.globalAlpha = 1;
        }
      }
      speckle(g, w, h, r, 4000, ['#3a2018', '#c08a6a', '#5a3022'], [0.6, 1.8], [0.1, 0.35]);
    }, { repeat: [1 / 0.8, 1 / 0.6] });
  },
  /** Horizontal lap siding, 6 boards per metre. */
  siding() {
    return canvasTex(256, 512, (g, w, h) => {
      const r = rng(53);
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, w, h);
      const n = 6;
      const bh = h / n;
      for (let i = 0; i < n; i++) {
        const y = i * bh;
        const grd = g.createLinearGradient(0, y, 0, y + bh);
        grd.addColorStop(0, 'rgba(0,0,0,0.0)');
        grd.addColorStop(0.85, 'rgba(0,0,0,0.06)');
        grd.addColorStop(1, 'rgba(0,0,0,0.28)');
        g.fillStyle = grd;
        g.fillRect(0, y, w, bh);
        g.fillStyle = 'rgba(0,0,0,0.45)';
        g.fillRect(0, y + bh - 3, w, 3);
      }
      speckle(g, w, h, r, 1200, ['#d8d8d8', '#f4f4f4'], [0.5, 1.5], [0.2, 0.4]);
    }, { repeat: [1, 1] });
  },
  /** Architectural asphalt shingles. One tile = 1 m. */
  shingles() {
    return canvasTex(512, 512, (g, w, h) => {
      const r = rng(55);
      g.fillStyle = '#5e5a55';
      g.fillRect(0, 0, w, h);
      const rows = 7;
      const rh = h / rows;
      for (let y = 0; y < rows; y++) {
        let x = (y % 2) * 30 - 30;
        while (x < w) {
          const tw = 30 + r() * 50;
          const v = 78 + r() * 44;
          g.fillStyle = `rgb(${v + 6},${v + 3},${v})`;
          g.fillRect(x + 2, y * rh + 2, tw - 3, rh - 3);
          x += tw;
        }
        g.fillStyle = 'rgba(0,0,0,0.55)';
        g.fillRect(0, y * rh + rh - 4, w, 4);
      }
      speckle(g, w, h, r, 9000, ['#1e1d1c', '#58554f', '#6a645c'], [0.6, 1.6], [0.2, 0.6]);
    }, { repeat: [1, 1] });
  },
  /** Mown lawn. */
  grass(repeat) {
    return canvasTex(512, 512, (g, w, h) => {
      const r = rng(57);
      g.fillStyle = '#5f8a3c';
      g.fillRect(0, 0, w, h);
      mottle(g, w, h, r, 60, ['#557d34', '#6c9646', '#76994a', '#4d7030'], 60, 0.55);
      speckle(g, w, h, r, 22000, ['#46672c', '#86a656', '#3e5c26', '#94b064'], [0.6, 1.8], [0.2, 0.7]);
    }, { repeat });
  },
  /** Wide-plank white oak flooring, boards running along v. One tile = 1.2 m. */
  oak() {
    return canvasTex(512, 1024, (g, w, h) => {
      const r = rng(59);
      g.fillStyle = '#b99467';
      g.fillRect(0, 0, w, h);
      const boards = 6;
      const bw = w / boards;
      for (let b = 0; b < boards; b++) {
        const tone = r();
        g.fillStyle = `rgba(${150 + tone * 50},${115 + tone * 40},${75 + tone * 30},0.6)`;
        g.fillRect(b * bw, 0, bw, h);
        for (let i = 0; i < 40; i++) {
          const x = b * bw + r() * bw;
          g.strokeStyle = `rgba(110,75,40,${0.06 + r() * 0.18})`;
          g.lineWidth = 0.5 + r() * 1.5;
          g.beginPath();
          g.moveTo(x, 0);
          for (let y = 0; y <= h; y += 24) g.lineTo(x + Math.sin(y * 0.006 + i) * 3, y);
          g.stroke();
        }
        g.fillStyle = 'rgba(60,40,20,0.55)';
        g.fillRect(b * bw, 0, 2, h);
        const end = r() * h;
        g.fillRect(b * bw, end, bw, 2);
      }
    }, { repeat: [1 / 1.2, 1 / 1.2] });
  },
  /** Interlocking concrete pavers. One tile = 1.2 m. */
  pavers(base = '#8d857b') {
    return canvasTex(512, 512, (g, w, h) => {
      const r = rng(61);
      g.fillStyle = '#4f4a44';
      g.fillRect(0, 0, w, h);
      const n = 6;
      const s = w / n;
      for (let y = 0; y < n * 2; y++) {
        for (let x = 0; x < n; x++) {
          const off = y % 2 ? s / 2 : 0;
          const tone = (r() - 0.5) * 26;
          g.fillStyle = base;
          g.filter = `brightness(${100 + tone}%)`;
          g.fillRect(x * s + off + 2, y * (s / 2) + 2, s - 4, s / 2 - 4);
          g.fillRect(x * s + off + 2 - w, y * (s / 2) + 2, s - 4, s / 2 - 4);
        }
      }
      g.filter = 'none';
      speckle(g, w, h, r, 5000, ['#5f5952', '#a39b90'], [0.5, 1.5], [0.2, 0.5]);
    }, { repeat: [1 / 1.2, 1 / 1.2] });
  },
  /** Board-on-board cedar fence, vertical boards. One tile = 1.2 m wide. */
  fence() {
    return canvasTex(512, 512, (g, w, h) => {
      const r = rng(63);
      g.fillStyle = '#6b5442';
      g.fillRect(0, 0, w, h);
      const n = 9;
      const bw = w / n;
      for (let i = 0; i < n; i++) {
        const tone = r();
        g.fillStyle = `rgb(${120 + tone * 40},${92 + tone * 30},${68 + tone * 22})`;
        g.fillRect(i * bw + 1, 0, bw - 2, h);
        for (let k = 0; k < 14; k++) {
          g.strokeStyle = `rgba(60,40,25,${0.1 + r() * 0.2})`;
          g.lineWidth = 0.6 + r();
          const x = i * bw + r() * bw;
          g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 4, h); g.stroke();
        }
        g.fillStyle = 'rgba(25,15,8,0.6)';
        g.fillRect(i * bw, 0, 2, h);
      }
    }, { repeat: [1 / 1.2, 1 / 1.8] });
  },
  /** Deck boards: neutral grain, tinted by material colour (cedar or composite). */
  deckBoard() {
    return canvasTex(1024, 128, (g, w, h) => {
      const r = rng(65);
      g.fillStyle = '#d8d8d8';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) {
        const y = r() * h;
        g.strokeStyle = `rgba(80,60,40,${0.08 + r() * 0.22})`;
        g.lineWidth = 0.6 + r() * 1.6;
        g.beginPath();
        g.moveTo(0, y);
        for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.008 + i) * 2.5);
        g.stroke();
      }
    }, { repeat: [1 / 2.4, 1 / 0.146] });
  },
  /** Sectional garage door: four raised-panel rows. */
  garageDoor() {
    return canvasTex(512, 256, (g, w, h) => {
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, w, h);
      const rows = 4;
      const rh = h / rows;
      for (let i = 0; i < rows; i++) {
        g.fillStyle = 'rgba(0,0,0,0.5)';
        g.fillRect(0, i * rh, w, 3);
        g.fillStyle = 'rgba(0,0,0,0.12)';
        g.fillRect(0, i * rh + rh * 0.45, w, 2);
        g.fillStyle = 'rgba(255,255,255,0.4)';
        g.fillRect(0, i * rh + 3, w, 2);
      }
    });
  },
  /** Lit window seen from outside: curtain folds and a soft lamp-lit gradient (emissive map). */
  curtain() {
    return canvasTex(256, 256, (g, w, h) => {
      const r = rng(67);
      const grd = g.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, '#b0b0b0');
      grd.addColorStop(0.6, '#ffffff');
      grd.addColorStop(1, '#d8d8d8');
      g.fillStyle = grd;
      g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 2) {
        const f = 0.5 + 0.5 * Math.sin(x * 0.11 + Math.sin(x * 0.031) * 2);
        g.fillStyle = `rgba(40,30,20,${0.05 + 0.32 * f})`;
        g.fillRect(x, 0, 2, h);
      }
      // a few darker panels: drawn curtains, a bookcase silhouette
      for (let i = 0; i < 3; i++) {
        g.fillStyle = `rgba(20,14,10,${0.25 + r() * 0.3})`;
        g.fillRect(r() * w, 0, 20 + r() * 50, h);
      }
    }, { repeat: [1 / 1.3, 1 / 3.05] });
  },
  bark() {
    return canvasTex(64, 512, (g, w, h) => {
      const r = rng(23);
      g.fillStyle = '#5a4a3c';
      g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 4 + r() * 6) {
        g.fillStyle = `rgba(30,22,16,${0.3 + r() * 0.4})`;
        g.fillRect(0, y, w, 1 + r() * 2);
      }
      speckle(g, w, h, r, 800, ['#3a2e24', '#7a6a5a'], [0.5, 1.5]);
    }, { repeat: [1, 6] });
  },
  /** Round soft sprite for city-light points. */
  sprite() {
    return canvasTex(64, 64, (g, w, h) => {
      const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      grd.addColorStop(0, 'rgba(255,255,255,1)');
      grd.addColorStop(0.25, 'rgba(255,255,255,0.65)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, w, h);
    });
  },
};
