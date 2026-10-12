import * as THREE from "three";

/**
 * The cold atom cloud, drawn as a swarm of soft points.
 *
 * Each point carries a fixed sample of a unit Gaussian and a random seed. The
 * live view sets the width of the cloud, the fraction of points shown (the
 * atom number) and the amplitude of the thermal jitter (the temperature) as
 * uniforms, so the sliders change the cloud without rebuilding any geometry.
 * Normal blending with a saturated red: additive glow vanishes on the cream
 * ground.
 */
const VERTEX = /* glsl */ `
  attribute vec3 aPos;
  attribute float aSeed;
  uniform float uSigma;
  uniform float uVisible;
  uniform float uJitter;
  uniform float uTime;
  uniform float uSize;
  varying float vAlpha;
  void main() {
    float vis = step(aSeed, uVisible);
    vec3 p = aPos * uSigma;
    p += uJitter * vec3(
      sin(uTime * (3.0 + aSeed * 9.0) + aSeed * 40.0),
      sin(uTime * (2.0 + aSeed * 7.0) + aSeed * 21.0),
      sin(uTime * (4.0 + aSeed * 5.0) + aSeed * 33.0));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (300.0 / max(-mv.z, 0.1)) * vis;
    vAlpha = vis * 0.6;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c) * 2.0;
    float a = smoothstep(1.0, 0.0, r) * vAlpha;
    gl_FragColor = vec4(uColor, a);
    #include <colorspace_fragment>
  }
`;

/** Points of a unit Gaussian cloud and the material that draws them. */
export function makeCloud(count: number, color: THREE.ColorRepresentation): { points: THREE.Points; material: THREE.ShaderMaterial } {
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  const zero = new Float32Array(count * 3);
  // Box-Muller from a seeded sequence so the cloud is the same each time.
  let s = 12345;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const normal = () => Math.sqrt(-2 * Math.log(Math.max(rnd(), 1e-9))) * Math.cos(2 * Math.PI * rnd());
  for (let i = 0; i < count; i += 1) {
    pos[i * 3] = normal();
    pos[i * 3 + 1] = normal();
    pos[i * 3 + 2] = normal();
    seed[i] = i / count;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(zero, 3));
  geometry.setAttribute("aPos", new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uSigma: { value: 1 },
      uVisible: { value: 1 },
      uJitter: { value: 0.05 },
      uTime: { value: 0 },
      uSize: { value: 0.07 },
    },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  material.userData.beam = true;
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return { points, material };
}
