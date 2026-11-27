/**
 * "From nothing, a form": the tower is revealed from the ground up by
 * discarding fragments above a world-space height uniform.
 *
 * (Material clipping planes would do the same, but three's compile() can't
 * pre-compile them, which caused seconds of synchronous shader compilation
 * on the first frame. A uniform keeps the program identical at all times.)
 */
import { MeshDepthMaterial, RGBADepthPacking } from 'three';

export const riseHeight = { value: 1e5 };

export function withRise(material) {
  if (material.userData.rise) return material;
  material.userData.rise = true;
  const prev = material.onBeforeCompile;
  const prevKey = material.customProgramCacheKey.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    prev.call(material, shader, renderer);
    shader.uniforms.uRiseH = riseHeight;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vRiseY;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        {
          vec4 rp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            rp = instanceMatrix * rp;
          #endif
          vRiseY = (modelMatrix * rp).y;
        }`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vRiseY;\nuniform float uRiseH;')
      .replace('void main() {', 'void main() {\n  if (vRiseY > uRiseH) discard;');
  };
  material.customProgramCacheKey = () => prevKey() + '|rise';
  return material;
}

/** Patch every material under root, and give shadow casters a matching depth material. */
export function applyRise(root) {
  const depth = withRise(new MeshDepthMaterial({ depthPacking: RGBADepthPacking }));
  root.traverse((o) => {
    if (!o.isMesh || o.userData.noRise) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach(withRise);
    if (o.castShadow) o.customDepthMaterial = depth;
  });
}
