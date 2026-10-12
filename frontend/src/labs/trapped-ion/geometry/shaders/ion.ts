import * as THREE from "three";

/**
 * Fluorescence of one trapped ion, drawn as a camera-facing quad.
 *
 * A bright ion scatters millions of photons a second, so it reads as a
 * saturated core with a soft halo that shimmers slightly (shot noise). A dark
 * ion scatters none: a dim grey ring and no halo. The brightness is the
 * probability of the bright state, so a superposition glows at half strength,
 * which is what an average over many shots would look like.
 *
 * Drawn with normal blending and a saturated colour: additive glow vanishes
 * on the cream ground.
 */
const VERTEX = /* glsl */ `
  uniform float uScale;
  varying vec2 vUv;
  void main() {
    vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    mv.xy += position.xy * uScale;
    vUv = uv;
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uBright;
  uniform float uTime;
  uniform float uSeed;
  uniform float uSelected;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv - 0.5;
    float r = length(p) * 2.0;
    float shimmer = 0.93 + 0.07 * sin(uTime * (6.0 + uSeed * 5.0) + uSeed * 20.0);
    float core = smoothstep(0.26, 0.0, r);
    float halo = pow(max(1.0 - r, 0.0), 2.4) * uBright * shimmer;
    float ring = smoothstep(0.30, 0.27, r) * smoothstep(0.20, 0.23, r);
    vec3 dark = vec3(0.42, 0.40, 0.38);
    vec3 lit = mix(uColor, vec3(1.0), core * 0.82 * uBright);
    vec3 col = mix(dark, lit, uBright);
    float a = halo * 0.85 + core * mix(0.9, 1.0, uBright) + ring * (1.0 - uBright) * 0.9;
    // A thin ring marks the selected ion.
    float sel = smoothstep(0.02, 0.0, abs(r - 0.82)) * uSelected;
    col = mix(col, vec3(0.1, 0.1, 0.1), sel);
    a = max(a, sel * 0.9);
    gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
    #include <colorspace_fragment>
  }
`;

export function ionMaterial(color: THREE.ColorRepresentation, seed: number): THREE.ShaderMaterial {
  const m = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uBright: { value: 1 },
      uTime: { value: 0 },
      uSeed: { value: seed },
      uScale: { value: 1.6 },
      uSelected: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  m.userData.beam = true;
  return m;
}

export const ionQuad = () => new THREE.PlaneGeometry(1, 1);
