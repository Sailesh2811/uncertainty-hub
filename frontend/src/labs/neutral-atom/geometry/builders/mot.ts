import * as THREE from "three";
import { tagPart } from "@lab-na/engine/PartRegistry";
import { material } from "@lab-na/geometry/materials";
import { makeHalo } from "@lab-na/geometry/glow";
import { makeBeam } from "@lab-na/geometry/beams";
import { quality } from "@lab-na/systems/quality";
import { ambientMotionAllowed } from "@lab-na/systems/motion";
import { KB, AMU, TWO_PI } from "@lab-na/physics/constants";
import { ATOMS } from "@lab-na/config/defaults";
import type { LiveInput, LiveView } from "../../engine/LiveView";
import { VaporField } from "../../engine/VaporField";
import { makeCloud } from "../shaders/cloud";

/**
 * The MOT region, one scene unit about a millimetre.
 *
 * Six beams cross at the centre where a cloud of atoms collects, an
 * anti-Helmholtz pair of coils above and below makes the quadrupole field,
 * and shim coils null the stray field. The atom vapor enters from the right.
 * The cloud, its size, density and temperature, follow the sliders of the
 * MOT panel; the cooling sequence is shown stage by stage. Distances are not
 * to scale: the beams are drawn narrow and the cloud three times larger than
 * it is, so it can be seen against them.
 */

export const MOT_UNIT = 1e-3;
const VISUAL_GAIN = 3;
const BEAM_REACH = 11;

export function MOT_HOME() {
  return { position: new THREE.Vector3(12, 8, 34), target: new THREE.Vector3(0, 0, 0) };
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function buildMot(): THREE.Group {
  const root = new THREE.Group();
  tagPart(root, "mot-cloud", false);

  const cloudCount = Math.round(7000 * quality().particleScale) + 800;
  const { points, material: cloudMat } = makeCloud(cloudCount, 0xd1242a);
  const halo = makeHalo(0xd1242a, 2, 0.5);
  const cloud = new THREE.Group();
  tagPart(cloud, "mot-cloud", true);
  const hit = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 8), new THREE.MeshBasicMaterial({ visible: false }));
  cloud.add(points, halo, hit);
  root.add(cloud);

  // Six cooling beams, along the three axes.
  const beams = new THREE.Group();
  tagPart(beams, "mot-beams", true);
  const axes: [string, THREE.Vector3][] = [
    ["xp", v(1, 0, 0)],
    ["xm", v(-1, 0, 0)],
    ["yp", v(0, 1, 0)],
    ["ym", v(0, -1, 0)],
    ["zp", v(0, 0, 1)],
    ["zm", v(0, 0, -1)],
  ];
  for (const [name, d] of axes) {
    beams.add(makeBeam({ id: `mot-${name}`, laser: "cool-780", points: [d.clone().multiplyScalar(BEAM_REACH), v(0, 0, 0)], radius: 0.28, part: "mot-beams" }));
  }
  root.add(beams);

  // The repump overlaps one of them.
  const repump = new THREE.Group();
  tagPart(repump, "repump-beam", true);
  repump.add(makeBeam({ id: "repump", laser: "repump-780", points: [v(BEAM_REACH, 0.7, 0.4), v(0, 0.2, 0.1)], radius: 0.16, part: "repump-beam", level: 0.85 }));
  root.add(repump);

  // Gray molasses beams on the D1 line, along the diagonals of the horizontal plane.
  const d1 = new THREE.Group();
  tagPart(d1, "d1-beams", true);
  const diag = Math.SQRT1_2;
  for (const [name, d] of [
    ["a", v(diag, 0, diag)],
    ["b", v(-diag, 0, -diag)],
    ["c", v(diag, 0, -diag)],
    ["d", v(-diag, 0, diag)],
    ["e", v(0, diag, diag)],
    ["f", v(0, -diag, -diag)],
  ] as const) {
    d1.add(makeBeam({ id: `d1-${name}`, laser: "d1-795", points: [d.clone().multiplyScalar(BEAM_REACH - 1), v(0, 0, 0)], radius: 0.2, part: "d1-beams", level: 0.35 }));
  }
  root.add(d1);

  // The anti-Helmholtz coils, above and below, with opposite currents marked by arrows.
  const coils = new THREE.Group();
  tagPart(coils, "anti-helmholtz-coils", true);
  for (const s of [-1, 1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(7.5, 0.7, 12, 64), material("copper"));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = s * 5.2;
    coils.add(ring);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.2, 12), new THREE.MeshBasicMaterial({ color: s > 0 ? 0xc2410c : 0x1f5fb8, toneMapped: false }));
    arrow.userData.shared = false;
    (arrow.material as THREE.Material).userData.shared = false;
    arrow.position.set(7.5, s * 5.2, 0);
    arrow.rotation.x = s > 0 ? 0 : Math.PI;
    arrow.rotation.z = Math.PI / 2;
    coils.add(arrow);
  }
  root.add(coils);

  // Shim coils: three thin Helmholtz pairs, one per axis.
  const shim = new THREE.Group();
  tagPart(shim, "shim-coils", true);
  const pair = (axis: "x" | "y" | "z", radius: number) => {
    for (const s of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.14, 8, 56), material("gold"));
      const off = radius * 0.5 * s;
      if (axis === "x") {
        ring.rotation.y = Math.PI / 2;
        ring.position.x = off;
      } else if (axis === "y") {
        ring.rotation.x = Math.PI / 2;
        ring.position.y = off;
      } else {
        ring.position.z = off;
      }
      shim.add(ring);
    }
  };
  pair("x", 13.5);
  pair("y", 15);
  pair("z", 14.2);
  root.add(shim);

  // The quadrupole field: streamlines of B = g (-x/2, y, -z/2).
  const field = new THREE.Group();
  tagPart(field, "quadrupole-field", true);
  const fieldMat = new THREE.LineBasicMaterial({ color: 0x0f766e, transparent: true, opacity: 0.6, toneMapped: false });
  fieldMat.userData.shared = false;
  const seeds = 14;
  for (let k = 0; k < seeds; k += 1) {
    const phi = (k / seeds) * Math.PI * 2;
    for (const [elev, sign] of [[0.55, 1], [1.0, 1], [0.55, -1]] as const) {
      const p0 = v(Math.cos(phi) * 4.2 * Math.cos(elev), sign * 4.2 * Math.sin(elev), Math.sin(phi) * 4.2 * Math.cos(elev));
      const pts: THREE.Vector3[] = [];
      for (const dir of [1, -1]) {
        const p = p0.clone();
        const side: THREE.Vector3[] = [];
        for (let i = 0; i < 40; i += 1) {
          const b = v(-p.x / 2, p.y, -p.z / 2);
          const len = Math.max(b.length(), 1e-6);
          p.addScaledVector(b, (dir * 0.28) / len);
          if (p.length() > 11 || p.length() < 0.3) break;
          side.push(p.clone());
        }
        if (dir === 1) pts.push(...side);
        else pts.unshift(...side.reverse());
        if (dir === 1) pts.unshift(p0.clone());
      }
      if (pts.length > 2) field.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), fieldMat));
    }
  }
  root.add(field);

  // Vapor entering from the right.
  const vaporGroup = new THREE.Group();
  tagPart(vaporGroup, "vapor-flux", true);
  const vapor = new VaporField({ origin: v(15, -1.5, 0), target: v(0, 0, 0), captureRadius: 2.2, size: 0.22 });
  vaporGroup.add(vapor.points);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(2.4, 9, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x8a8174, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  cone.userData.shared = false;
  (cone.material as THREE.Material).userData.shared = false;
  cone.rotation.z = Math.PI / 2 + 0.1;
  cone.position.set(10.5, -1, 0);
  vaporGroup.add(cone);
  root.add(vaporGroup);

  // The tweezer: a dashed infrared beam from above to a small bright focus.
  const tweezer = new THREE.Group();
  tagPart(tweezer, "tweezer-focus", true);
  tweezer.add(makeBeam({ id: "tweezer-in", laser: "tweezer-850", points: [v(0, 14, 0), v(0, 0, 0)], radius: 0.12, part: "tweezer-focus" }));
  const focus = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), new THREE.MeshBasicMaterial({ color: 0xd9480f, toneMapped: false }));
  focus.userData.shared = false;
  (focus.material as THREE.Material).userData.shared = false;
  const focusHit = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
  tweezer.add(focus, focusHit);
  root.add(tweezer);

  root.userData.live = new MotView({ cloudMat, halo, fieldMat, vapor, cone });
  return root;
}

type Parts = { cloudMat: THREE.ShaderMaterial; halo: THREE.Sprite; fieldMat: THREE.LineBasicMaterial; vapor: VaporField; cone: THREE.Mesh };

class MotView implements LiveView {
  private time = 0;
  private levels: Record<string, number> | null = null;

  constructor(private parts: Parts) {}

  apply(input: LiveInput) {
    const { state, derived } = input;
    const stage = state.cooling.shown;
    const m = derived.mot;
    const T = derived.stageTemperatures[stage];
    const atom = ATOMS[state.atom];
    const mass = atom.massAmu * AMU;
    // Cloud size at the shown stage. The MOT size comes from the model; later stages
    // follow the equipartition scaling with temperature, and without the field the
    // cloud expands ballistically for the stage time.
    let sigma = m.sigma;
    if (stage === "cmot") sigma = m.sigma * Math.sqrt(T / Math.max(m.temperatureK, 1e-9)) * Math.sqrt(state.mot.gradientGaussPerCm / Math.max(state.cooling.cmotGradient, 1)) * 0.85;
    if (stage === "pgc" || stage === "gray") {
      const t = (stage === "pgc" ? state.cooling.pgcMs : state.cooling.grayMs) * 1e-3;
      const s0 = m.sigma * 0.5;
      sigma = Math.hypot(s0, Math.sqrt((KB * T) / mass) * t);
    }
    const unitSigma = (sigma / MOT_UNIT) * VISUAL_GAIN;
    const u = this.parts.cloudMat.uniforms;
    u.uSigma!.value = Math.max(0.25, Math.min(unitSigma, 5));
    // Visible fraction follows the atom number on a log scale from 1e5 to 1e9.
    const frac = Math.min(1, Math.max(0.08, (Math.log10(Math.max(m.atoms, 1)) - 4) / 5));
    u.uVisible!.value = frac;
    u.uJitter!.value = 0.05 + 0.35 * Math.sqrt(Math.max(T, 1e-7) / 5e-4);
    this.parts.halo.scale.setScalar(Math.max(1.2, u.uSigma!.value * 3.2));
    (this.parts.halo.material as THREE.SpriteMaterial).opacity = 0.18 + 0.4 * frac;
    // The field lines follow the gradient and vanish when the coils are off.
    const coilsOn = stage === "mot" || stage === "cmot";
    const gradient = stage === "cmot" ? state.cooling.cmotGradient : state.mot.gradientGaussPerCm;
    this.parts.fieldMat.opacity = coilsOn ? 0.15 + 0.5 * Math.min(1, gradient / 30) : 0.04;
    // Vapor density follows the pressure.
    this.parts.vapor.setRate(Math.min(2, Math.max(0.2, 0.55 + 0.45 * Math.log10(state.mot.vaporPressureMbar / 1e-9))));
    this.parts.vapor.setCapture(m.loadingRate > 0 ? 0.8 : 0);
    (this.parts.cone.material as THREE.MeshBasicMaterial).opacity = 0.05 + 0.08 * Math.min(1, state.mot.vaporPressureMbar / 1e-8);

    // Which beams are lit in each stage.
    const dim = 0.18;
    const mot = (level: number) => ({ "mot-xp": level, "mot-xm": level, "mot-yp": level, "mot-ym": level, "mot-zp": level, "mot-zm": level });
    const d1 = (level: number) => ({ "d1-a": level, "d1-b": level, "d1-c": level, "d1-d": level, "d1-e": level, "d1-f": level });
    if (stage === "gray") this.levels = { ...mot(dim), ...d1(1), repump: 0.7 };
    else if (stage === "pgc") this.levels = { ...mot(0.8), ...d1(0.2), repump: 0.7 };
    else this.levels = { ...mot(1), ...d1(0.2), repump: 0.85 };
  }

  beamLevels() {
    return this.levels;
  }

  update(delta: number): boolean {
    this.time += delta;
    this.parts.cloudMat.uniforms.uTime!.value = this.time;
    const vaporRest = this.parts.vapor.update(delta);
    void TWO_PI;
    return !ambientMotionAllowed() && vaporRest;
  }

  dispose() {
    this.parts.cloudMat.dispose();
    this.parts.vapor.dispose();
    this.parts.fieldMat.dispose();
  }
}
