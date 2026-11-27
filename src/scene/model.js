/**
 * GLB HOOK — load your own model (Meshy AI, Spline, Blender…) in place of
 * the procedural tower or the whole world. Configure it in src/config.js →
 * `model`. The loader is only downloaded when a URL is set.
 */
export async function loadModel(config, scene, parts) {
  if (!config?.url) return null;
  try {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const gltf = await new GLTFLoader().loadAsync(config.url);
    const root = gltf.scene;
    root.position.set(...(config.position ?? [0, 0, 0]));
    root.rotation.y = config.rotationY ?? 0;
    root.scale.setScalar(config.scale ?? 1);
    root.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    scene.add(root);
    if (config.replace === 'all') {
      parts.world.visible = false;
      parts.tower.visible = false;
      parts.interior.visible = false;
    } else {
      parts.tower.visible = false;
    }
    return root;
  } catch (err) {
    console.warn('[SOLCO] Could not load model, keeping the procedural scene.', err);
    return null;
  }
}
