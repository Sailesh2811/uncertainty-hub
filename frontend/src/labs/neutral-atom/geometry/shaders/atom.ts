import * as THREE from "three";

/**
 * Fluorescence of trapped atoms, drawn as camera-facing quads, one instance
 * per site.
 *
 * A bright atom scatters hundreds of thousands of photons a second, so it
 * reads as a saturated core with a soft halo that shimmers slightly (shot
 * noise). Per-instance attributes carry the brightness (the probability that
 * the atom is present and bright), the Rydberg probability (the core shifts
 * to blue and an outer ring grows) and flags: 1 moving in a tweezer, 2
 * selected, 3 both. Sites with zero brightness are discarded, so an empty
 * tweezer costs nothing but the instance slot.
 *
 * Drawn with normal blending and a saturated colour: additive glow vanishes on
 * the cream ground. One draw call for the whole array, which is what lets
 * thousands of atoms render at frame rate.
 */
const VERTEX = /* glsl */ `
  attribute float aBright;
  attribute float aRyd;
  attribute float aFlag;
  attribute float aSeed;
  uniform float uScale;
  varying vec2 vUv;
  varying float vBright;
  varying float vRyd;
  varying float vFlag;
  varying float vSeed;
  void main() {
    vec4 mv = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float grow = 1.0 + 0.35 * step(0.5, mod(aFlag, 2.0)) + 0.2 * step(1.5, aFlag);
    mv.xy += position.xy * uScale * grow;
    vUv = uv;
    vBright = aBright;
    vRyd = aRyd;
    vFlag = aFlag;
    vSeed = aSeed;
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uRydColor;
  uniform float uTime;
  varying vec2 vUv;
  varying float vBright;
  varying float vRyd;
  varying float vFlag;
  varying float vSeed;
  void main() {
    if (vBright < 0.01) discard;
    vec2 p = vUv - 0.5;
    float r = length(p) * 2.0;
    float shimmer = 0.94 + 0.06 * sin(uTime * (6.0 + vSeed * 5.0) + vSeed * 20.0);
    float core = smoothstep(0.24, 0.0, r);
    float halo = pow(max(1.0 - r, 0.0), 2.4) * vBright * shimmer;
    vec3 base = mix(uColor, uRydColor, clamp(vRyd, 0.0, 1.0));
    vec3 lit = mix(base, vec3(1.0), core * 0.8 * vBright);
    float a = halo * 0.85 + core * 0.95;
    vec3 col = lit;
    // An outer ring grows with the Rydberg probability.
    float ring = smoothstep(0.03, 0.0, abs(r - 0.62)) * vRyd;
    col = mix(col, uRydColor, ring);
    a = max(a, ring * 0.8);
    // Orange ring for an atom being carried by a moving tweezer.
    float moving = step(0.5, mod(vFlag, 2.0));
    float mr = smoothstep(0.04, 0.0, abs(r - 0.78)) * moving;
    col = mix(col, vec3(0.85, 0.28, 0.06), mr);
    a = max(a, mr * 0.9);
    // A dark ring marks the selected atom.
    float sel = step(1.5, vFlag) * smoothstep(0.03, 0.0, abs(r - 0.9));
    col = mix(col, vec3(0.1, 0.1, 0.1), sel);
    a = max(a, sel * 0.9);
    gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
    #include <colorspace_fragment>
  }
`;

export type AtomMaterialOptions = { color?: THREE.ColorRepresentation; rydColor?: THREE.ColorRepresentation; scale?: number };

export function atomMaterial(options: AtomMaterialOptions = {}): THREE.ShaderMaterial {
  const m = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      uColor: { value: new THREE.Color(options.color ?? 0xd1242a) },
      uRydColor: { value: new THREE.Color(options.rydColor ?? 0x1565d8) },
      uTime: { value: 0 },
      uScale: { value: options.scale ?? 0.36 },
    },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  m.userData.beam = true;
  return m;
}

export const atomQuad = () => new THREE.PlaneGeometry(1, 1);
