const SOFTWARE_RENDERER = /swiftshader|llvmpipe|softpipe|software rasterizer|microsoft basic render/i;

/**
 * True when a hardware-accelerated WebGL context can be created.
 *
 * `?nowebgl` forces the static SVG cube sculpture fallback; `?webgl=force`
 * permits software rasterisers for testing.
 */
export function detectWebgl(): boolean {
  if (typeof document === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  if (params.has('nowebgl')) return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    if (!gl) return false;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    if (SOFTWARE_RENDERER.test(renderer) && params.get('webgl') !== 'force') return false;
    return true;
  } catch {
    return false;
  }
}

export const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  if (new URLSearchParams(window.location.search).has('reduced')) return true;
  return window.matchMedia(reducedMotionQuery).matches;
}
