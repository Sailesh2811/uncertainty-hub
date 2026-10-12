import * as THREE from "three";

/**
 * Rydberg shells and blockade spheres: translucent instanced spheres with a
 * bright rim and a slow pulse.
 *
 * The same shader draws both. For the shell around an excited atom the sphere
 * radius is the real orbit of the Rydberg electron against the tweezer, and
 * for the blockade sphere it is the blockade radius. A per-instance
 * probability scales the opacity, so an atom that is half in the Rydberg state
 * shows a half-strength shell. A Fresnel term keeps the rim visible against the
 * cream ground, where a plain translucent fill would vanish.
 */
const VERTEX = /* glsl */ `
  attribute float aProb;
  attribute float aSeed;
  varying float vProb;
  varying float vSeed;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 world = instanceMatrix * vec4(position, 1.0);
    vec4 mv = modelViewMatrix * world;
    vNormal = normalize(normalMatrix * mat3(instanceMatrix) * normal);
    vView = normalize(-mv.xyz);
    vProb = aProb;
    vSeed = aSeed;
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uFill;
  uniform float uRim;
  varying float vProb;
  varying float vSeed;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    if (vProb < 0.01) discard;
    float fres = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.2);
    float pulse = 0.88 + 0.12 * sin(uTime * 3.2 + vSeed * 17.0);
    float a = (uFill + uRim * fres) * vProb * pulse;
    gl_FragColor = vec4(uColor, clamp(a, 0.0, 0.9));
    #include <colorspace_fragment>
  }
`;

export function shellMaterial(color: THREE.ColorRepresentation, fill: number, rim: number): THREE.ShaderMaterial {
  const m = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uTime: { value: 0 },
      uFill: { value: fill },
      uRim: { value: rim },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  m.userData.beam = true;
  return m;
}
