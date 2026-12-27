import * as THREE from 'three';

/**
 * Verifies that a WebGLRenderTarget is actually framebuffer-complete on the active GPU/browser
 * driver before any physics shader samples from it (prevents silent 0-coordinate particle blackouts).
 */
export function verifyRenderTargetComplete(
  renderer: THREE.WebGLRenderer,
  target: THREE.WebGLRenderTarget
): boolean {
  const gl = renderer.getContext();
  if (!gl) return false;
  const prevTarget = renderer.getRenderTarget();
  try {
    renderer.setRenderTarget(target);
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    return status === gl.FRAMEBUFFER_COMPLETE;
  } catch {
    return false;
  } finally {
    renderer.setRenderTarget(prevTarget);
  }
}

/**
 * Probes which floating-point render target type is genuinely renderable on this GPU/driver.
 * Tries HalfFloat first when preferFullFloat is false (lighter VRAM & wider driver support).
 */
export function probeFloatRenderTargetType(
  renderer: THREE.WebGLRenderer,
  preferFullFloat = false
): THREE.TextureDataType | null {
  if (!renderer.capabilities.isWebGL2) return null;
  const hasFloatExt = Boolean(renderer.extensions.get('EXT_color_buffer_float'));
  const hasHalfExt = Boolean(renderer.extensions.get('EXT_color_buffer_half_float'));
  if (!hasFloatExt && !hasHalfExt) return null;

  const candidates: THREE.TextureDataType[] = preferFullFloat
    ? [
        ...(hasFloatExt ? [THREE.FloatType] : []),
        THREE.HalfFloatType,
      ]
    : [
        THREE.HalfFloatType,
        ...(hasFloatExt ? [THREE.FloatType] : []),
      ];

  for (const type of candidates) {
    const probe = new THREE.WebGLRenderTarget(4, 4, {
      type,
      format: THREE.RGBAFormat,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: false,
      stencilBuffer: false,
    });
    const ok = verifyRenderTargetComplete(renderer, probe);
    probe.dispose();
    if (ok) return type;
  }
  return null;
}
