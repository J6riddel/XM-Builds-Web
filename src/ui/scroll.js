/**
 * Smooth scrolling: Lenis, synced to GSAP's ticker so Lenis, ScrollTrigger and
 * the WebGL render all run in one requestAnimationFrame.
 * In static mode (mobile / reduced motion) native scrolling is kept.
 */
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function initScroll({ smooth, reduced }) {
  let lenis = null;
  if (smooth) {
    lenis = new Lenis({ lerp: 0.08, wheelMultiplier: 0.85, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const max = () => document.documentElement.scrollHeight - window.innerHeight;

  return {
    lenis,
    get y() {
      return lenis ? lenis.scroll : window.scrollY;
    },
    max,
    scrollTo(y, { immediate = false } = {}) {
      const dist = Math.abs(y - (lenis ? lenis.scroll : window.scrollY));
      if (lenis) {
        const duration = immediate ? 0 : Math.min(4.5, 1.2 + (dist / window.innerHeight) * 0.22);
        lenis.scrollTo(y, { duration, immediate, easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) });
      } else {
        window.scrollTo({ top: y, behavior: immediate || reduced ? 'auto' : 'smooth' });
      }
    },
  };
}

export { gsap, ScrollTrigger };
