/**
 * Decides between the WebGL fly-through ('3d') and the lightweight
 * stacked-sections version ('static'). Phones and tablets get the 3D
 * fly-through too (with a lighter render profile, see isMobileDevice);
 * only prefers-reduced-motion, data-saver, very low-memory devices or
 * missing WebGL2 fall back to 'static'.
 * Override for testing with ?mode=3d or ?mode=static.
 */
export function hasWebGL2() {
  try {
    const c = document.createElement('canvas');
    return !!c.getContext('webgl2');
  } catch {
    return false;
  }
}

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Touch device or small screen: used to pick the lighter 3D render profile. */
export const isMobileDevice = () =>
  window.matchMedia('(pointer: coarse)').matches || Math.min(window.innerWidth, window.innerHeight) < 820;

export function decideMode(params) {
  const forced = params.get('mode');
  if (forced === '3d' || forced === 'static') return forced;
  if (params.has('capture')) return '3d';
  if (prefersReducedMotion()) return 'static';
  if (navigator.connection?.saveData) return 'static';
  if (navigator.deviceMemory && navigator.deviceMemory < 2) return 'static';
  if (!hasWebGL2()) return 'static';
  return '3d';
}
