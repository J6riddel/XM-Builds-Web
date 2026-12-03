/**
 * The 3D experience. Lazy-loaded by main.js only when WebGL mode is chosen.
 * Exposes update(progress) — the ONLY input; the master scroll progress drives
 * camera, lighting, the build sequence (blueprint → footings → framing →
 * envelope → deck) and the interior lights.
 */
import {
  ACESFilmicToneMapping, Color, DirectionalLight, FogExp2, HalfFloatType, HemisphereLight, Mesh,
  PCFShadowMap, PCFSoftShadowMap, PerspectiveCamera, PMREMGenerator, Scene, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget,
} from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { createSky } from './sky.js';
import { buildWorld } from './world.js';
import { buildHouse } from './house.js';
import { buildDeck } from './deck.js';
import { buildBlueprint } from './blueprint.js';
import { stageK } from './rise.js';
import { buildInterior } from './interior.js';
import { sampleCamera } from './cameraPath.js';
import { sampleLighting, sunDirection } from './lighting.js';
import { cityGlow } from './windows.js';
import { loadModel } from './model.js';

export async function createExperience(canvas, { model, mobile = false, maxPixelRatio = mobile ? 1.5 : 2 } = {}) {
  const renderer = new WebGLRenderer({
    canvas, antialias: false, powerPreference: 'high-performance', stencil: false, preserveDrawingBuffer: false,
  });
  let pixelRatio = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
  renderer.setPixelRatio(pixelRatio);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  // phones: cheaper hardware PCF instead of the soft multi-tap filter
  renderer.shadowMap.type = mobile ? PCFShadowMap : PCFSoftShadowMap;
  RectAreaLightUniformsLib.init();

  const scene = new Scene();
  scene.fog = new FogExp2('#c59a86', 0.004);
  scene.background = new Color('#101626');
  const camera = new PerspectiveCamera(42, 1, 0.08, 6000);

  // ---- sky + lights
  const sky = createSky(4000);
  scene.add(sky.mesh);

  const sun = new DirectionalLight('#ffa765', 3);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
  // tight around the lot: the house, its neighbours' near walls and the yard trees
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 150, far: 480 });
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3;
  sun.target.position.set(2, 2, -4);
  scene.add(sun, sun.target);

  const fill = new DirectionalLight('#6f8dcc', 0.2); // cool dusk sky through the windows
  fill.position.set(30, 70, 160);
  scene.add(fill);

  const hemi = new HemisphereLight('#9fb2d2', '#4a3426', 0.7);
  scene.add(hemi);

  // ---- the procedural world, all generated from floorplan.js
  if (document.fonts?.ready) await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
  const world = buildWorld();
  const house = buildHouse();
  const deck = buildDeck();
  const blueprint = buildBlueprint();
  const interior = buildInterior();
  scene.add(world.group, house.group, deck.group, blueprint.group, interior.group);

  // ---- environment maps for reflections: sunset, dusk, interior
  const pmrem = new PMREMGenerator(renderer);
  const bakeSky = (p) => {
    const L = sampleLighting(p);
    const mat = sky.mesh.material.clone();
    mat.uniforms.uTop.value.copy(L.top);
    mat.uniforms.uMid.value.copy(L.mid);
    mat.uniforms.uHorizon.value.copy(L.horizon);
    mat.uniforms.uGlow.value.copy(L.glow);
    mat.uniforms.uGlowStrength.value = L.glowK;
    mat.uniforms.uSunDisc.value = 0;
    sunDirection(L.sunAz, L.sunEl, mat.uniforms.uSunDir.value);
    const s = new Scene();
    s.add(new Mesh(sky.mesh.geometry, mat));
    const rt = pmrem.fromScene(s, 0, 1, 5000);
    mat.dispose();
    return rt.texture;
  };
  const envs = {
    sunset: bakeSky(0.2),
    dusk: bakeSky(0.6),
    interior: pmrem.fromScene(new RoomEnvironment(), 0.04).texture,
  };
  scene.environment = envs.sunset;

  // ---- post: bloom for lamps, windows and the sun; tone mapping in OutputPass
  const samples = mobile ? 0 : pixelRatio > 1.5 ? 2 : 4;
  const composer = new EffectComposer(renderer, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples }));
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new Vector2(1, 1), 0.5, 0.55, 1.0);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ---- sizing
  let width = 1;
  let height = 1;
  function resize(force = false) {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    if (!force && w === width && h === height) return; // e.g. mobile URL bar toggling
    width = w;
    height = h;
    renderer.setSize(width, height, false);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);
    camera.aspect = width / height;
    dirty = true;
  }

  // ---- per-frame update
  const cam = { pos: new Vector3(), look: new Vector3(), fov: 40 };
  const sunDir = new Vector3();
  let lastP = -1;
  let dirty = true;
  const perf = { frames: 0, time: 0 };

  function apply(p) {
    const L = sampleLighting(p);
    const u = sky.uniforms;
    u.uTop.value.copy(L.top);
    u.uMid.value.copy(L.mid);
    u.uHorizon.value.copy(L.horizon);
    u.uGlow.value.copy(L.glow);
    u.uGlowStrength.value = L.glowK;
    u.uSunDisc.value = Math.min(1, L.sunI / 3.2) * Math.min(1, L.sunEl / 1.5);
    sunDirection(L.sunAz, L.sunEl, sunDir);
    u.uSunDir.value.copy(sunDir);

    sun.color.copy(L.sun);
    sun.intensity = L.sunI;
    sun.position.copy(sun.target.position).addScaledVector(sunDir, 320);
    fill.color.copy(L.fill);
    fill.intensity = L.fillI;
    hemi.color.copy(L.hemiSky);
    hemi.groundColor.copy(L.hemiGround);
    hemi.intensity = L.hemiI;
    scene.fog.color.copy(L.fog);
    scene.fog.density = L.fogD;
    renderer.toneMappingExposure = L.exposure;
    bloom.strength = L.bloom;
    scene.environment = envs[L.envMap];
    scene.environmentIntensity = L.env;

    cityGlow.value = L.city;
    world.lampMat.emissiveIntensity = 1.5 + 4 * L.city;
    world.update(p, L.city);
    blueprint.update(p);
    const glaze = house.update(p, L.interior);
    deck.update(p, L.interior);
    // the rooms are furnished once the drywall is up; lamps come on with the windows
    interior.group.visible = !interior.group.userData.hidden && stageK('finish', p) >= 1;
    interior.setLevel(L.interior * Math.max(0, glaze * 2 - 1));

    sampleCamera(p, cam);
    camera.position.copy(cam.pos);
    camera.lookAt(cam.look);
    // keep framing on narrow windows: widen the lens as the aspect drops
    const aspectBoost = camera.aspect < 1.4 ? Math.min(1.45, 1.4 / camera.aspect) : 1;
    camera.fov = cam.fov * aspectBoost;
    camera.updateProjectionMatrix();
    sky.mesh.position.copy(camera.position);
  }

  function render(p, dt = 16) {
    if (!dirty && Math.abs(p - lastP) < 1e-6) return false; // idle: nothing moved, skip the GPU work
    apply(p);
    composer.render();
    lastP = p;
    dirty = false;
    adapt(dt);
    return true;
  }

  // Drop the pixel ratio if frames are consistently slow while moving.
  function adapt(dt) {
    if (dt > 100) return; // tab switch / first frame
    perf.frames++;
    perf.time += dt;
    if (perf.frames < 50) return;
    const avg = perf.time / perf.frames;
    perf.frames = 0;
    perf.time = 0;
    if (avg > (mobile ? 24 : 28) && pixelRatio > 1) {
      pixelRatio = Math.max(1, pixelRatio - 0.25);
      renderer.setPixelRatio(pixelRatio);
      resize(true);
    }
  }

  resize();
  apply(0);
  // Compile against the composer's render target: materials rendered into a
  // target get a different shader variant (no in-shader tone mapping) than
  // ones rendered to the screen, so compiling for the screen would be wasted.
  if (renderer.compileAsync) {
    renderer.setRenderTarget(composer.readBuffer);
    await renderer.compileAsync(scene, camera);
    renderer.setRenderTarget(null);
  }
  render(0);

  if (model?.url) loadModel(model, scene, { world: world.group, house: house.group, deck: deck.group, blueprint: blueprint.group, interior: interior.group }).then(() => (dirty = true));

  return {
    renderer,
    scene,
    camera,
    render,
    resize,
    invalidate() { dirty = true; },
    dispose() {
      renderer.dispose();
      composer.dispose();
    },
  };
}
