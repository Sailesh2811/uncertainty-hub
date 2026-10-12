import * as THREE from "three";

/**
 * The trap potential as a height field.
 *
 * A grid of vertices lies under the array and is displaced downward by a
 * height texture, so every tweezer shows as a well whose depth is the trap
 * depth. The texture is computed on the CPU from the sum of the Gaussian wells
 * (`physics/tweezer.ts` gives the depth), 8 bits per texel with linear
 * filtering. Colour runs from cream at the rim to orange at the bottom, with
 * faint contour lines so the shape reads on the cream ground.
 */
const VERTEX = /* glsl */ `
  uniform sampler2D uHeight;
  uniform float uDepth;
  varying float vH;
  varying vec2 vUv;
  void main() {
    float h = texture2D(uHeight, uv).r;
    vH = h;
    vUv = uv;
    vec3 p = position;
    p.y -= h * uDepth;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uShallow;
  uniform vec3 uDeep;
  uniform float uOpacity;
  varying float vH;
  varying vec2 vUv;
  void main() {
    vec3 col = mix(uShallow, uDeep, smoothstep(0.0, 1.0, vH));
    float contour = smoothstep(0.08, 0.0, abs(fract(vH * 8.0) - 0.5) - 0.42) * step(0.02, vH);
    col = mix(col, vec3(0.35, 0.18, 0.05), contour * 0.35);
    float a = uOpacity * (0.25 + 0.75 * smoothstep(0.0, 0.12, vH));
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }
`;

export function surfaceMaterial(texture: THREE.Texture): THREE.ShaderMaterial {
  const m = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      uHeight: { value: texture },
      uDepth: { value: 2.4 },
      uShallow: { value: new THREE.Color(0xf1e8d6) },
      uDeep: { value: new THREE.Color(0xd9480f) },
      uOpacity: { value: 0.82 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  m.userData.beam = true;
  return m;
}

/** An 8-bit height texture of the given size, filled with zeros. */
export function heightTexture(size: number): THREE.DataTexture {
  const data = new Uint8Array(size * size);
  const t = new THREE.DataTexture(data, size, size, THREE.RedFormat, THREE.UnsignedByteType);
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
}
