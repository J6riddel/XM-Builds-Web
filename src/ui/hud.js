/**
 * Fixed HUD: top-right chapter label, right-hand chapter list, SCROLL button,
 * bottom-left timecode.
 */
export function formatTimecode(seconds, fps) {
  const total = Math.max(0, Math.floor(seconds * fps));
  const f = total % fps;
  const s = Math.floor(total / fps);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(f)}`;
}

export function createHud(dom, chapters, timecode) {
  let active = -1;
  let tcText = '';
  return {
    get active() {
      return active;
    },
    /** chapterIndex: 0-based; pageFraction: 0..1 of the whole page for the timecode. */
    update(chapterIndex, pageFraction) {
      if (chapterIndex !== active) {
        active = chapterIndex;
        const c = chapters[chapterIndex];
        dom.hudText.textContent = `${c.num} — ${c.title}`;
        dom.hudButtons.forEach((b, i) => {
          b.classList.toggle('is-active', i === chapterIndex);
          if (i === chapterIndex) b.setAttribute('aria-current', 'step');
          else b.removeAttribute('aria-current');
        });
      }
      const t = formatTimecode(pageFraction * timecode.duration, timecode.fps);
      if (t !== tcText) {
        tcText = t;
        dom.tc.textContent = t;
      }
    },
  };
}

export function chapterAt(p, chapters) {
  for (let i = chapters.length - 1; i >= 0; i--) if (p >= chapters[i].range[0] - 1e-6) return i;
  return 0;
}
