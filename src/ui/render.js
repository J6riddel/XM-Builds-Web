/**
 * Builds the page from src/config.js. Two journey layouts share the same
 * beat markup:
 *   3d     — a sticky stage (canvas + text overlay) above tall spacer sections
 *   static — stacked full-height chapters with a still image behind each
 */
import { site, nav, chapters, beats, residences, closing } from '../config.js';

const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const lines = (s) => esc(s).replace(/\n/g, '<br>');

function headline([sans, serif], tag = 'h2', cls = 'headline') {
  return `<${tag} class="${cls}"><span class="h-sans">${lines(sans)}</span> <span class="h-serif">${lines(serif)}</span></${tag}>`;
}

function chapterOf(id) {
  return chapters.find((c) => c.id === id);
}

function beatMarkup(b, i) {
  const ch = chapterOf(b.chapter);
  if (b.layout === 'hero') {
    return `
    <div class="beat beat--hero" data-beat="${i}">
      <div class="hero-copy">
        <p class="hero-sub"><em>${esc(b.headline[0])}</em> <span>${esc(b.headline[1])}</span></p>
        <p class="hero-hint"><span class="dash"></span>${esc(b.scrollHint)}</p>
      </div>
      <p class="hero-body">${esc(b.body)}</p>
      <h1 class="hero-word" aria-label="${esc(site.name)} ${esc(site.suffix)}">${esc(b.word)}</h1>
    </div>`;
  }
  const ghost = b.ghost ? `<div class="beat-ghost" aria-hidden="true">${esc(b.ghost)}</div>` : '';
  const buttons = b.buttons
    ? `<div class="beat-buttons">${b.buttons
        .map((btn) => `<a class="pill pill--${btn.style === 'solid' ? 'white' : 'outline'}" href="${esc(btn.href)}">${esc(btn.label)}</a>`)
        .join('')}</div>`
    : '';
  return `
    <div class="beat beat--${b.layout}" data-beat="${i}">
      ${ghost}
      <div class="beat-inner">
        <p class="beat-kicker"><span class="line"></span>${esc(ch.num)} — ${esc(ch.title)}</p>
        ${headline(b.headline)}
        ${b.body ? `<p class="beat-body">${esc(b.body)}</p>` : ''}
        ${buttons}
      </div>
    </div>`;
}

function header() {
  return `
  <header class="hdr">
    <div class="hdr-brand">
      <a class="logo" href="#chapter-1" data-chapter-link="1"><b>${esc(site.name)}</b><small>${esc(site.suffix)}</small></a>
      <p class="logo-sub">${esc(site.subline)}</p>
    </div>
    <nav class="nav" aria-label="Primary">
      ${nav.map((n) => `<a href="${esc(n.href)}"><span>${esc(n.num)}</span>${esc(n.label)}</a>`).join('')}
    </nav>
    <a class="pill pill--cream hdr-cta" href="#closing">${esc(site.bookLabel)}</a>
  </header>`;
}

function hud() {
  return `
  <div class="hud" aria-hidden="false">
    <div class="hud-chapter" aria-live="polite">
      <i class="br br-tl"></i><i class="br br-tr"></i><i class="br br-bl"></i><i class="br br-br"></i>
      <span class="hud-chapter-text">${esc(chapters[0].num)} — ${esc(chapters[0].title)}</span>
    </div>
    <ol class="hud-list">
      ${chapters
        .map(
          (c) => `<li><button type="button" data-chapter-link="${c.id}" class="${c.id === 1 ? 'is-active' : ''}">
            <span class="hud-line"></span><span class="hud-num">${esc(c.num)}</span><span class="hud-title">${esc(c.title)}</span>
          </button></li>`
        )
        .join('')}
    </ol>
    <button type="button" class="hud-scroll" aria-label="Scroll to next chapter"><span>SCROLL</span></button>
    <div class="hud-tc"><i class="rec"></i><span class="tc-label">TC</span><span class="tc">00:00:00:00</span></div>
  </div>`;
}

function journey3d() {
  const total = site.journeyLength;
  const spacers = chapters
    .map((c) => `<section class="chapter-spacer" id="chapter-${c.id}" style="height:${((c.range[1] - c.range[0]) * total).toFixed(2)}vh" aria-label="${esc(c.title)}"></section>`)
    .join('');
  return `
  <div class="journey journey--3d" id="journey">
    <div class="stage">
      <picture>
        ${chapters[0].stillMobile ? `<source media="(max-width: 820px) and (orientation: portrait)" srcset="${esc(chapters[0].stillMobile)}" />` : ''}
        <img class="stage-poster" src="${esc(chapters[0].still)}" alt="" fetchpriority="high" />
      </picture>
      <canvas class="stage-canvas" aria-label="3D fly-through of ${esc(site.name)} ${esc(site.suffix)}"></canvas>
      <div class="stage-loading"><span></span>PREPARING THE SITE</div>
      <div class="stage-beats">${beats.map(beatMarkup).join('')}</div>
    </div>
    ${spacers}
  </div>`;
}

function journeyStatic() {
  return `
  <div class="journey journey--static" id="journey">
    ${chapters
      .map((c) => {
        const own = beats.map((b, i) => [b, i]).filter(([b]) => b.chapter === c.id);
        return `
        <section class="chapter" id="chapter-${c.id}" data-chapter="${c.id}">
          <div class="chapter-media"><picture>
            ${c.stillMobile ? `<source media="(max-width: 820px) and (orientation: portrait)" srcset="${esc(c.stillMobile)}" />` : ''}
            <img src="${esc(c.still)}" alt="${esc(c.title)}" ${c.id === 1 ? 'fetchpriority="high"' : 'loading="lazy"'} />
          </picture></div>
          ${own.map(([b, i]) => beatMarkup(b, i)).join('')}
        </section>`;
      })
      .join('')}
  </div>`;
}

function residencesSection() {
  return `
  <section class="residences" id="residences">
    <div class="res-head">
      <p class="label"><span class="line"></span>${esc(residences.label)}</p>
      <p class="res-intro">${esc(residences.intro)}</p>
    </div>
    <ul class="res-list">
      ${residences.items
        .map(
          (r, i) => `
        <li class="res-row reveal">
          <a href="#closing">
            <span class="res-idx">${String(i + 1).padStart(2, '0')}</span>
            <span class="res-name">${esc(r.name)}</span>
            <span class="res-meta">${r.meta.map(esc).join('<br>')}</span>
            <span class="res-thumb"><img src="${esc(r.image)}" alt="${esc(r.name)} interior" loading="lazy" /></span>
          </a>
        </li>`
        )
        .join('')}
    </ul>
  </section>`;
}

function closingSection() {
  return `
  <section class="closing" id="closing">
    <div class="closing-main reveal">
      ${headline(closing.headline, 'h2', 'closing-title')}
      <div class="closing-side">
        <p>${esc(closing.body)}</p>
        <a class="pill pill--white" href="mailto:${esc(closing.columns[1].lines[1])}">${esc(site.bookLabel)}</a>
      </div>
    </div>
    <div class="closing-cols reveal">
      ${closing.columns
        .map((c) => `<div><p class="label">${esc(c.title)}</p>${c.lines.map((l) => `<p>${esc(l)}</p>`).join('')}</div>`)
        .join('')}
    </div>
    <hr class="rule" />
    <div class="closing-base">
      <p>${esc(closing.copyright)}</p>
      <button type="button" class="loop" data-chapter-link="1">${esc(closing.loopLabel)} <span aria-hidden="true">↺</span></button>
    </div>
  </section>`;
}

export function renderApp(mode, root = document.getElementById('app')) {
  root.innerHTML = `
    ${header()}
    ${hud()}
    <main>
      ${mode === '3d' ? journey3d() : journeyStatic()}
      ${residencesSection()}
      ${closingSection()}
    </main>
    <div class="fx-grain" aria-hidden="true"></div>
    <div class="fx-vignette" aria-hidden="true"></div>`;

  return {
    root,
    journey: root.querySelector('#journey'),
    stage: root.querySelector('.stage'),
    canvas: root.querySelector('.stage-canvas'),
    beatEls: [...root.querySelectorAll('[data-beat]')],
    hud: root.querySelector('.hud'),
    hudText: root.querySelector('.hud-chapter-text'),
    hudButtons: [...root.querySelectorAll('.hud-list button')],
    scrollBtn: root.querySelector('.hud-scroll'),
    tc: root.querySelector('.tc'),
    residences: root.querySelector('#residences'),
  };
}
