import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry, Vector3 } from 'three';

const vertexShader = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = p.xyww; // pin to the far plane
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uGlow;
  uniform vec3 uSunDir;
  uniform float uGlowStrength;
  uniform float uSunDisc;
  varying vec3 vDir;

  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453); }

  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    float s = max(dot(d, normalize(uSunDir)), 0.0);

    // three-stop vertical gradient: horizon -> mid -> top
    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.18, h));
    col = mix(col, uTop, smoothstep(0.12, 0.75, h));

    // warm band hugging the horizon on the sun side
    float band = exp(-abs(h) * 9.0);
    col += uGlow * band * (0.25 + 0.75 * pow(s, 3.0)) * uGlowStrength;

    // sun halo + disc
    col += uGlow * (pow(s, 12.0) * 0.5 + pow(s, 120.0) * 1.2) * uGlowStrength;
    col += vec3(1.0, 0.85, 0.6) * smoothstep(0.9993, 0.9997, s) * uSunDisc * 3.0;

    // below the horizon: haze into the ground
    col = mix(col, uHorizon * 0.45, smoothstep(0.0, -0.08, h));

    // tiny dither against banding
    col += (hash(d * 512.0) - 0.5) / 255.0;

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createSky(radius = 3000) {
  const uniforms = {
    uTop: { value: new Color('#1c355f') },
    uMid: { value: new Color('#4d6f9c') },
    uHorizon: { value: new Color('#f2a36b') },
    uGlow: { value: new Color('#ff9a5a') },
    uSunDir: { value: new Vector3(-0.4, 0.06, -1).normalize() },
    uGlowStrength: { value: 1 },
    uSunDisc: { value: 1 },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    side: BackSide,
    depthWrite: false,
    depthTest: true,
    fog: false,
  });
  const mesh = new Mesh(new SphereGeometry(radius, 48, 24), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  mesh.name = 'sky';
  return { mesh, uniforms };
}
