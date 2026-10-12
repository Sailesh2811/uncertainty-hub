import * as THREE from "three";
import type { Laser } from "@lab-ti/data/lasers";

/**
 * Shaders for light beams and for radio and microwave fields.
 *
 * Beams are tubes with a soft round profile, drawn with normal blending and a
 * saturated colour so they read on the cream ground. Additive blending, the
 * usual choice for light, would wash out to nothing here. Visible light is
 * solid with faint travelling pulses; ultraviolet is hatched; infrared is
 * dashed; microwave and RF are a rippling ribbon. The style carries the
 * "this is invisible in reality" message even without the label.
 */

const BEAM_VERTEX = /* glsl */ `
  attribute float aDist;
  attribute float aAngle;
  varying float vDist;
  varying float vAngle;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mv.xyz);
    vDist = aDist;
    vAngle = aAngle;
    gl_Position = projectionMatrix * mv;
  }
`;

const BEAM_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uStyle;   // 0 solid, 1 hatch, 2 dashed
  uniform float uLevel;   // 0 off, ~0.2 dim, 1 on, 1.4 emphasised
  uniform float uFade;
  uniform float uFreq;    // pattern cycles per world unit
  varying float vDist;
  varying float vAngle;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    float facing = abs(dot(normalize(vNormal), normalize(vViewDir)));
    float core = smoothstep(0.0, 0.9, facing);
    float alpha = mix(pow(facing, 1.3) * 0.5, 1.0, core * core);
    float pattern = 1.0;
    if (uStyle < 0.5) {
      float f = fract(vDist * uFreq * 0.2 - uTime * 0.35);
      pattern = 0.8 + 0.2 * smoothstep(0.0, 0.15, f) * (1.0 - smoothstep(0.15, 0.4, f));
    } else if (uStyle < 1.5) {
      float h = fract(vDist * uFreq * 1.1 + vAngle * 0.3183 - uTime * 0.4);
      pattern = mix(0.22, 1.0, step(h, 0.5));
    } else {
      float d = fract(vDist * uFreq * 0.7 - uTime * 0.5);
      pattern = mix(0.1, 1.0, step(d, 0.55));
    }
    float a = clamp(alpha * pattern * uLevel * uFade, 0.0, 1.0);
    vec3 col = uColor * (0.82 + 0.18 * core);
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }
`;

const RIBBON_VERTEX = /* glsl */ `
  attribute float aDist;
  attribute float aSide;
  uniform float uTime;
  uniform float uAmp;
  uniform float uWavenumber;
  varying float vDist;
  varying float vSide;
  void main() {
    vDist = aDist;
    vSide = aSide;
    vec3 p = position + normal * uAmp * sin(aDist * uWavenumber - uTime * 3.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const RIBBON_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uLevel;
  uniform float uFade;
  uniform float uWavenumber;
  varying float vDist;
  varying float vSide;
  void main() {
    float edge = 1.0 - pow(abs(vSide), 2.5);
    float crest = 0.55 + 0.45 * sin(vDist * uWavenumber - uTime * 3.0);
    float a = clamp(edge * crest * uLevel * uFade, 0.0, 1.0);
    gl_FragColor = vec4(uColor, a);
    #include <colorspace_fragment>
  }
`;

export const STYLE_INDEX = { solid: 0, hatch: 1, dashed: 2, ribbon: 0 } as const;

/** Material for a tube beam. `uFreq` is pattern cycles per world unit. */
export function beamMaterial(laser: Laser, freq: number): THREE.ShaderMaterial {
  const material = new THREE.ShaderMaterial({
    vertexShader: BEAM_VERTEX,
    fragmentShader: BEAM_FRAGMENT,
    uniforms: {
      uColor: { value: new THREE.Color(laser.color) },
      uTime: { value: 0 },
      uStyle: { value: STYLE_INDEX[laser.style] },
      uLevel: { value: 1 },
      uFade: { value: 1 },
      uFreq: { value: freq },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  material.userData.beam = true;
  return material;
}

/** Material for a microwave or RF ribbon. */
export function ribbonMaterial(laser: Laser, wavenumber: number, amplitude: number): THREE.ShaderMaterial {
  const material = new THREE.ShaderMaterial({
    vertexShader: RIBBON_VERTEX,
    fragmentShader: RIBBON_FRAGMENT,
    uniforms: {
      uColor: { value: new THREE.Color(laser.color) },
      uTime: { value: 0 },
      uLevel: { value: 1 },
      uFade: { value: 1 },
      uAmp: { value: amplitude },
      uWavenumber: { value: wavenumber },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  material.userData.beam = true;
  return material;
}
