/**
 * Decides between the WebGL fly-through ('3d') and the lightweight
 * stacked-sections version ('static'): mobile, small screens,
 * prefers-reduced-motion or no WebGL2 all get 'static'.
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

export function decideMode(params) {
  const forced = params.get('mode');
  if (forced === '3d' || forced === 'static') return forced;
  if (params.has('capture')) return '3d';
  if (prefersReducedMotion()) return 'static';
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  if (window.innerWidth < 820 || (coarse && window.innerWidth < 1100)) return 'static';
  if (!hasWebGL2()) return 'static';
  return '3d';
}
