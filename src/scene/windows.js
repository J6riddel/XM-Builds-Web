/**
 * Procedural lit windows for curtain-wall glass and city buildings.
 * Patches a MeshStandard/MeshPhysical material so its vertical faces get a
 * floor × bay grid of mullions, with a hashed subset of "rooms" glowing warm.
 * Works with InstancedMesh. Pattern is in world space, so scaled boxes keep
 * correctly sized windows.
 */
import { Color } from 'three';

export const cityGlow = { value: 1 }; // global multiplier, animated by lighting.js

export function withWindows(material, opts = {}) {
  const u = {
    uWinColor: { value: new Color(opts.color ?? '#ffb36b') },
    uFloorH: { value: opts.floorH ?? 3.6 },
    uBay: { value: opts.bay ?? 1.5 },
    uRatio: { value: opts.ratio ?? 0.3 },
    uSeed: { value: opts.seed ?? 0 },
    uRoom: { value: opts.room ?? 3 },
    uMullion: { value: opts.mullion ?? 0.06 },
    uStrength: { value: opts.strength ?? 1.6 },
    uShade: { value: opts.shade ?? 0.45 },
    uGlobal: opts.global ?? cityGlow,
  };
  material.userData.windowUniforms = u;

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWinPos;\nvarying vec3 vWinNrm;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 winP = vec4(transformed, 1.0);
        vec3 winN = objectNormal;
        #ifdef USE_INSTANCING
          winP = instanceMatrix * winP;
          winN = mat3(instanceMatrix) * winN;
        #endif
        vWinPos = (modelMatrix * winP).xyz;
        vWinNrm = normalize(mat3(modelMatrix) * winN);`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWinPos;
        varying vec3 vWinNrm;
        uniform vec3 uWinColor;
        uniform float uFloorH, uBay, uRatio, uSeed, uRoom, uMullion, uStrength, uShade, uGlobal;
        float winHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        {
          vec3 n = normalize(vWinNrm);
          if (abs(n.y) < 0.5) {
            bool sideX = abs(n.x) > abs(n.z);
            float u = sideX ? vWinPos.z : vWinPos.x;
            float face = sideX ? sign(n.x) * 2.0 : sign(n.z);
            vec2 cell = vec2(floor(u / uBay), floor(vWinPos.y / uFloorH));
            vec2 f = vec2(fract(u / uBay), fract(vWinPos.y / uFloorH));
            float room = winHash(vec2(floor(cell.x / uRoom), cell.y) + face * 17.31 + uSeed);
            float lit = step(1.0 - uRatio, room);
            float pane = step(uMullion, f.x) * step(f.x, 1.0 - uMullion) * step(0.1, f.y) * step(f.y, 0.94);
            float tone = 0.55 + 0.45 * winHash(cell * 1.37 + uSeed);
            float grad = mix(0.6, 1.0, f.y);
            // occasional cool TV / daylight-balanced room
            vec3 c = mix(uWinColor, vec3(0.75, 0.85, 1.0), step(0.93, winHash(cell + 3.1)));
            totalEmissiveRadiance += c * lit * pane * tone * grad * uStrength * uGlobal;
            diffuseColor.rgb *= mix(uShade, 1.0, pane);
            // every pane is a slightly different piece of glass: tint + reflection waviness
            float pv = winHash(cell * 0.73 + face + uSeed * 1.7);
            diffuseColor.rgb *= 0.9 + 0.2 * pv;
            roughnessFactor = clamp(roughnessFactor + (pv - 0.5) * 0.09, 0.02, 1.0);
          }
        }`
      );
  };
  material.customProgramCacheKey = () => 'win' + (opts.key ?? '');
  return material;
}
