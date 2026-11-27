/**
 * Entry point.
 *  1. pick a mode (3d fly-through vs static sections)
 *  2. render the DOM from config
 *  3. one master progress value (0 → 1 over #journey) drives text, HUD and,
 *     once lazily loaded, the WebGL camera + lighting
 */
import './styles/main.css';
import { site, chapters, beats, model } from './config.js';
import { decideMode, prefersReducedMotion, isMobileDevice } from './ui/mode.js';
import { renderApp } from './ui/render.js';
import { initScroll, gsap, ScrollTrigger } from './ui/scroll.js';
import { createBeats } from './ui/beats.js';
import { createHud, chapterAt } from './ui/hud.js';

const params = new URLSearchParams(location.search);
const captureP = params.has('capture') ? parseFloat(params.get('capture')) || 0 : null;
const mode = decideMode(params);
const mobile = isMobileDevice();
const reduced = prefersReducedMotion();
const html = document.documentElement;
html.dataset.mode = mode;
if (captureP !== null) html.classList.add('is-capture');

const dom = renderApp(mode);
const scroll = initScroll({ smooth: mode === '3d' && captureP === null, reduced });
const hud = createHud(dom, chapters, site.timecode);
// mobile browsers resize the viewport as the URL bar shows/hides; don't re-layout the journey for that
ScrollTrigger.config({ ignoreMobileResize: true });

// ------------------------------------------------------------- layout cache
let pageMax = 1;
let journeyTop = 0;
let journeyLen = 1;
function measure() {
  pageMax = Math.max(1, scroll.max());
  journeyTop = dom.journey.getBoundingClientRect().top + scroll.y;
  journeyLen = Math.max(1, dom.journey.offsetHeight - window.innerHeight);
}
ScrollTrigger.addEventListener('refresh', measure);
measure();

const pageFraction = () => Math.min(1, Math.max(0, scroll.y / pageMax));

// ------------------------------------------------------------- navigation
function chapterY(id) {
  if (mode === '3d') {
    if (id === 1) return 0;
    const first = beats.find((b) => b.chapter === id);
    const ch = chapters.find((c) => c.id === id);
    const p = first ? first.at[0] + 0.035 : ch.range[0];
    return journeyTop + p * journeyLen;
  }
  const el = document.getElementById(`chapter-${id}`);
  return el.getBoundingClientRect().top + scroll.y;
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-chapter-link], a[href^="#"]');
  if (!el) return;
  const href = el.getAttribute('href') || '';
  const id = el.dataset.chapterLink || (href.match(/^#chapter-(\d+)$/) || [])[1];
  let y;
  if (id) y = chapterY(Number(id));
  else {
    const target = href.length > 1 && document.querySelector(href);
    if (!target) return;
    y = target.getBoundingClientRect().top + scroll.y;
  }
  e.preventDefault();
  scroll.scrollTo(y);
});

dom.scrollBtn.addEventListener('click', () => {
  const next = hud.active + 1;
  if (next < chapters.length && !html.classList.contains('is-after')) scroll.scrollTo(chapterY(chapters[next].id));
  else scroll.scrollTo(dom.residences.getBoundingClientRect().top + scroll.y);
});

// HUD fades its chapter widgets once the fly-through is over
ScrollTrigger.create({
  trigger: dom.residences,
  start: 'top 65%',
  onEnter: () => html.classList.add('is-after'),
  onLeaveBack: () => html.classList.remove('is-after'),
});
// header gets a soft backdrop once content scrolls beneath it
ScrollTrigger.create({
  start: () => (mode === '3d' ? journeyTop + journeyLen + window.innerHeight * 0.5 : window.innerHeight * 0.6),
  onEnter: () => html.classList.add('is-scrolled'),
  onLeaveBack: () => html.classList.remove('is-scrolled'),
});

// reveal-on-enter for the normal sections (and static beats)
const io = new IntersectionObserver(
  (entries) => entries.forEach((en) => en.isIntersecting && en.target.classList.add('is-in')),
  { rootMargin: '0px 0px -12% 0px' }
);
document.querySelectorAll('.reveal, .journey--static .beat').forEach((el) => io.observe(el));

// ------------------------------------------------------------- modes
if (mode === '3d') start3D();
else startStatic();

function start3D() {
  const master = { target: captureP ?? 0, value: captureP ?? 0 };
  ScrollTrigger.create({
    trigger: dom.journey,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => {
      if (captureP === null) master.target = self.progress;
    },
  });

  const beatCtl = createBeats(dom.beatEls, beats);
  let exp = null;
  let ticksSinceReady = -1;

  // debug / screenshot hook: __solco.jump(0.42) lands exactly on a progress value
  window.__solco = {
    jump(p) {
      measure();
      scroll.scrollTo(journeyTop + p * journeyLen, { immediate: true });
      master.target = master.value = p;
    },
    get progress() {
      return master.value;
    },
    get ready() {
      return !!exp;
    },
  };

  gsap.ticker.add((time, deltaMs) => {
    const dt = Math.min(deltaMs, 100) / 1000;
    // Dolly damping: progress glides toward the scroll position instead of snapping to it.
    master.value += (master.target - master.value) * (1 - Math.exp(-dt * 3.6));
    if (Math.abs(master.target - master.value) < 1e-5) master.value = master.target;
    const p = master.value;

    beatCtl.update(p);
    hud.update(chapterAt(p, chapters), pageFraction());
    if (exp) {
      exp.render(p, deltaMs);
      if (ticksSinceReady >= 0 && ++ticksSinceReady === 4) window.__captureReady = true;
    }
  });

  const fallback = (err) => {
    console.warn('[SOLCO] WebGL unavailable, switching to static mode.', err);
    const url = new URL(location.href);
    url.searchParams.set('mode', 'static');
    location.replace(url);
  };
  dom.canvas.addEventListener('webglcontextlost', fallback);

  const boot = () =>
    import('./scene/index.js')
      .then(({ createExperience }) => createExperience(dom.canvas, { model, mobile: mobile && captureP === null }))
      .then((e) => {
        exp = e;
        window.addEventListener('resize', () => e.resize());
        requestAnimationFrame(() => html.classList.add('is-live'));
        if (captureP !== null) ticksSinceReady = 0;
      })
      .catch(fallback);

  // lazy: let the poster, fonts and text paint first
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 150));
  if (document.readyState === 'complete') idle(boot, { timeout: 800 });
  else window.addEventListener('load', () => idle(boot, { timeout: 800 }), { once: true });
}

function startStatic() {
  const sections = [...document.querySelectorAll('.chapter')];
  let active = 0;
  sections.forEach((s, i) =>
    ScrollTrigger.create({
      trigger: s,
      start: 'top 55%',
      end: 'bottom 55%',
      onToggle: (self) => {
        if (self.isActive) active = i;
      },
    })
  );
  let queued = false;
  const tick = () => {
    queued = false;
    hud.update(active, pageFraction());
  };
  window.addEventListener('scroll', () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(tick);
    }
  }, { passive: true });
  tick();
}
