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
  /** Alpha mask for a palm frond: a rachis with drooping leaflets. */
  frond() {
    return canvasTex(512, 128, (g, w, h) => {
      const r = rng(17);
      g.fillStyle = '#000';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#fff';
      g.lineCap = 'round';
      g.lineWidth = 5;
      g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
      for (let x = 12; x < w - 6; x += 5) {
        const t = x / w;
        const len = (h / 2) * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (0.75 + r() * 0.25);
        g.lineWidth = 3.6 * (1 - t * 0.55);
        for (const s of [-1, 1]) {
          g.beginPath();
          g.moveTo(x, h / 2);
          g.quadraticCurveTo(x + len * 0.35, h / 2 + s * len * 0.6, x + len * 0.7, h / 2 + s * len);
          g.stroke();
        }
      }
    }, { color: false });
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
