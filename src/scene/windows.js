/**
 * Procedural lit windows for distant houses (and curtain-wall glass).
 * Patches a MeshStandard/MeshPhysical material so its vertical faces get a
 * floor × bay grid of windows, with a hashed subset of "rooms" glowing warm.
 * `pane` = [x0, x1, y0, y1] is the glass within each bay × floor cell;
 * `yOffset` shifts the floor grid, `maxFloors` stops it (no windows in gables),
 * `darkGlass` = 1 darkens the panes instead of the mullions (house walls).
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
    uPane: { value: opts.pane ?? [opts.mullion ?? 0.06, 1 - (opts.mullion ?? 0.06), 0.1, 0.94] },
    uYOff: { value: opts.yOffset ?? 0 },
    uMaxF: { value: opts.maxFloors ?? 1000 },
    uDarkGlass: { value: opts.darkGlass ?? 0 },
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
        uniform float uFloorH, uBay, uRatio, uSeed, uRoom, uMullion, uStrength, uShade, uGlobal, uYOff, uMaxF, uDarkGlass;
        uniform vec4 uPane;
        float winHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        {
          vec3 n = normalize(vWinNrm);
          float wy = vWinPos.y - uYOff;
          if (abs(n.y) < 0.5 && wy > 0.0 && wy < uMaxF * uFloorH) {
            bool sideX = abs(n.x) > abs(n.z);
            float u = sideX ? vWinPos.z : vWinPos.x;
            float face = sideX ? sign(n.x) * 2.0 : sign(n.z);
            vec2 cell = vec2(floor(u / uBay), floor(wy / uFloorH));
            vec2 f = vec2(fract(u / uBay), fract(wy / uFloorH));
            float room = winHash(vec2(floor(cell.x / uRoom), cell.y) + face * 17.31 + uSeed);
            float lit = step(1.0 - uRatio, room);
            float pane = step(uPane.x, f.x) * step(f.x, uPane.y) * step(uPane.z, f.y) * step(f.y, uPane.w);
            float tone = 0.55 + 0.45 * winHash(cell * 1.37 + uSeed);
            float grad = mix(0.6, 1.0, f.y);
            // occasional cool TV / daylight-balanced room
            vec3 c = mix(uWinColor, vec3(0.75, 0.85, 1.0), step(0.93, winHash(cell + 3.1)));
            totalEmissiveRadiance += c * lit * pane * tone * grad * uStrength * uGlobal;
            diffuseColor.rgb *= mix(mix(uShade, 1.0, pane), mix(1.0, uShade, pane), uDarkGlass);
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
