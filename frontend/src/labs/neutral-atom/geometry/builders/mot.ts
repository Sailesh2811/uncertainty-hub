import * as THREE from "three";
import { tagPart } from "@lab-na/engine/PartRegistry";
import { glowMaterial, material, type MaterialKey } from "@lab-na/geometry/materials";
import { labelSprite, member, rod } from "@lab-na/geometry/primitives";
import { makeHalo } from "@lab-na/geometry/glow";
import { makeBeam } from "@lab-na/geometry/beams";
import { quality } from "@lab-na/systems/quality";
import { ambientMotionAllowed } from "@lab-na/systems/motion";
import { KB, AMU } from "@lab-na/physics/constants";
import { ATOMS } from "@lab-na/config/defaults";
import { laser } from "@lab-na/data/lasers";
import { categoryColor } from "@lab-na/data/categories";
import { CELL, CELL_END_X, MOT_COILS, OBJECTIVE, TABLE_TOP, motCollimator, motDirections } from "../specs/lab.spec";
import { COIL_CAGE, MOT_K, biasFrames, frameCorners, metresPerUnit, toStage } from "../specs/inner.spec";
import type { LiveInput, LiveView } from "../../engine/LiveView";
import { VaporField } from "../../engine/VaporField";
import { makeCloud } from "../shaders/cloud";

/**
 * The MOT region: the middle of the cell at `MOT_K` times the lab, 1 cm per
 * scene unit measured on the cell (see `specs/inner.spec.ts`).
 *
 * Everything is placed from the lab spec. The six MOT beams arrive along
 * `motDirections()`: two horizontal pairs at 45 degrees to the cell's long
 * axis, through its side faces, and one pair tilted 30 degrees off vertical
 * in the x-y plane, through the top and bottom faces beside the objective.
 * Each comes from a fibre collimator fed by the one splitter that shares the
 * cooling, repump and D1 light, so the cooling, the repump sideband and the
 * gray-molasses light leave the same six collimators and are drawn as three
 * coaxial beams. The anti-Helmholtz pair sits above and below the cell, the
 * rectangular bias frames hang on the coil cage, and the objective looks down
 * through the top coil's bore at the tweezer focus. The glass is context,
 * cut open like the stage above.
 *
 * Not to scale in two ways, and the cards say so: the beams are drawn
 * narrower than their 1 cm radius so they do not hide one another, and the
 * cloud is drawn `VISUAL_GAIN` times its real size so it reads against them.
 */

export const MOT_UNIT = metresPerUnit(MOT_K);
const VISUAL_GAIN = 30;
const K = MOT_K;
const UP = new THREE.Vector3(0, 1, 0);
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Keeps the back half of the glass: points with z > 0 are clipped. */
const CUT = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
const TABLE_Y = (TABLE_TOP - CELL.centre.y) * K;

export function MOT_HOME() {
  return { position: new THREE.Vector3(11, 8, 31), target: new THREE.Vector3(0, -0.8, 0) };
}

export function buildMot(): THREE.Group {
  const root = new THREE.Group();
  // Untagged: `mot-cloud` is the cloud itself, tagged once below.
  root.name = "mot-stage";
  root.add(buildCell());
  root.add(section(buildCage()));

  const cloudCount = Math.round(7000 * quality().particleScale) + 800;
  const red = laser("cool-780").color;
  const { points, material: cloudMat } = makeCloud(cloudCount, red);
  const halo = makeHalo(red, 2, 0.5);
  const cloud = new THREE.Group();
  tagPart(cloud, "mot-cloud", true);
  const hit = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 8), new THREE.MeshBasicMaterial({ visible: false }));
  cloud.add(points, halo, hit);
  root.add(cloud);

  // The light: three coaxial beams per collimator, each kind in its own group.
  const dirs = motDirections();
  const beams = new THREE.Group();
  tagPart(beams, "mot-beams", true);
  const repump = new THREE.Group();
  tagPart(repump, "repump-beam", true);
  const d1 = new THREE.Group();
  tagPart(d1, "d1-beams", true);
  dirs.forEach((_, k) => {
    const from = collimatorFace(k);
    beams.add(makeBeam({ id: `mot-${k}`, laser: "cool-780", points: [from, v(0, 0, 0)], radius: 0.62 }));
    d1.add(makeBeam({ id: `d1-${k}`, laser: "d1-795", points: [from, v(0, 0, 0)], radius: 0.42, level: 0.35 }));
    repump.add(makeBeam({ id: `repump-${k}`, laser: "repump-780", points: [from, v(0, 0, 0)], radius: 0.26, level: 0.85 }));
  });
  root.add(beams, d1, repump);
  root.add(buildCollimators());

  // The coils and their cage surround the cloud on every side, so they are
  // sectioned with the glass: the front coil halves, the front uprights and
  // the front bias frame would otherwise stand between the camera and the
  // atoms. The beams and collimators are drawn whole.
  root.add(section(buildCoils()));
  root.add(section(buildBias()));

  // The quadrupole field: streamlines of B = g (-x/2, y, -z/2).
  const field = new THREE.Group();
  tagPart(field, "quadrupole-field", true);
  const fieldMat = new THREE.LineBasicMaterial({ color: categoryColor("detection"), transparent: true, opacity: 0.6, toneMapped: false });
  fieldMat.userData.shared = false;
  const seeds = 14;
  const reach = MOT_COILS.gap * K * 0.85;
  for (let k = 0; k < seeds; k += 1) {
    const phi = (k / seeds) * Math.PI * 2;
    for (const [elev, sign] of [[0.55, 1], [1.0, 1], [0.55, -1]] as const) {
      const p0 = v(Math.cos(phi) * reach * Math.cos(elev), sign * reach * Math.sin(elev), Math.sin(phi) * reach * Math.cos(elev));
      const pts: THREE.Vector3[] = [];
      for (const dir of [1, -1]) {
        const p = p0.clone();
        const side: THREE.Vector3[] = [];
        for (let i = 0; i < 40; i += 1) {
          const b = v(-p.x / 2, p.y, -p.z / 2);
          const len = Math.max(b.length(), 1e-6);
          p.addScaledVector(b, (dir * 0.28) / len);
          if (p.length() > 2.2 * reach || p.length() < 0.3) break;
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

  // Rubidium from the dispenser enters through the neck at +x, crosses the
  // centre and stops at the cell's closed end, where it starts over.
  const neck = (CELL_END_X - CELL.centre.x) * K;
  const vaporGroup = new THREE.Group();
  tagPart(vaporGroup, "vapor-flux", true);
  const farWall = new THREE.Plane(new THREE.Vector3(1, 0, 0), neck - CELL.wall * K);
  const vapor = new VaporField({ origin: v(neck + 2, -0.4, 0), target: v(0, 0, 0), captureRadius: 2.2, size: 0.18, stop: farWall });
  (vapor.points.material as THREE.Material).clippingPlanes = [farWall];
  vaporGroup.add(vapor.points);
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(CELL.neckRadius * K, neck - 1, 24, 1, true),
    own("ceramic", (m) => {
      m.color = new THREE.Color(categoryColor("support"));
      m.transparent = true;
      m.opacity = 0.1;
      m.depthWrite = false;
      m.side = THREE.DoubleSide;
    }),
  );
  cone.rotation.z = Math.PI / 2;
  cone.position.set((neck + 1) / 2 + 0.5, -0.2, 0);
  vaporGroup.add(cone);
  root.add(vaporGroup);

  root.add(buildObjective());

  // The tweezer: the light converging from the objective's nose to a small
  // bright focus at the centre of the cloud. The beam is untagged; the group
  // carries the id.
  const tweezer = new THREE.Group();
  tagPart(tweezer, "tweezer-focus", true);
  const nose = (OBJECTIVE.bottom - CELL.centre.y) * K;
  const orange = laser("tweezer-850").color;
  tweezer.add(makeBeam({ id: "tweezer-in", laser: "tweezer-850", points: [v(0, nose, 0), v(0, 0, 0)], radius: 0.1 }));
  const converge = new THREE.Mesh(new THREE.ConeGeometry(OBJECTIVE.noseRadius * 0.8 * K, nose, 32, 1, true), glowMaterial(orange, 0.12));
  converge.rotation.x = Math.PI;
  converge.position.y = nose / 2;
  const focus = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), glowMaterial(orange));
  const focusHit = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
  tweezer.add(converge, focus, focusHit);
  root.add(tweezer);

  root.userData.live = new MotView({ cloudMat, halo, fieldMat, vapor, cone });
  return root;
}

// ------------------------------------------------------------------ helpers

function own(key: MaterialKey, set: (m: THREE.MeshStandardMaterial) => void = () => {}): THREE.MeshStandardMaterial {
  const m = material(key).clone();
  set(m);
  m.userData = { ...m.userData, shared: false };
  return m;
}

/** Clips every mesh under `root` with the cut, sharing one clipped copy per surface. */
function section<T extends THREE.Object3D>(root: T): T {
  const copies = new Map<THREE.Material, THREE.Material>();
  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    const clip = (source: THREE.Material) => {
      let copy = copies.get(source);
      if (!copy) {
        copy = source.clone();
        copy.clippingPlanes = [CUT];
        copy.side = THREE.DoubleSide;
        copy.userData = { ...copy.userData, shared: false };
        copies.set(source, copy);
      }
      return copy;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(clip) : clip(mesh.material);
  });
  return root;
}

/** Where beam k leaves its collimator: the collimator's front face. */
function collimatorFace(k: number): THREE.Vector3 {
  const at = toStage(motCollimator(k), K);
  return at.addScaledVector(motDirections()[k]!, -0.11 * K);
}

// --------------------------------------------------------------- context

/** The middle of the cuvette, cut open like the vacuum stage, with its wall thickness. */
function buildCell(): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "cell-context";
  const L = CELL.length * K;
  const W = CELL.width * K;
  const wall = CELL.wall * K;
  const glass = (opacity: number) =>
    own("quartz", (m) => {
      m.transparent = true;
      m.opacity = opacity;
      m.depthWrite = false;
      m.side = THREE.DoubleSide;
      m.clippingPlanes = [CUT];
    });
  const edge = new THREE.LineBasicMaterial({ color: categoryColor("vacuum"), transparent: true, opacity: 0.55, toneMapped: false, depthWrite: false, clippingPlanes: [CUT] });
  edge.userData.shared = false;
  for (const [size, opacity] of [
    [new THREE.Vector3(L, W, W), 0.14],
    [new THREE.Vector3(L - 2 * wall, W - 2 * wall, W - 2 * wall), 0.05],
  ] as const) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z), glass(opacity));
    box.add(new THREE.LineSegments(new THREE.EdgesGeometry(box.geometry, 24), edge));
    g.add(box);
  }
  // The cut faces of the walls.
  const cap = own("quartz", (m) => {
    m.transparent = true;
    m.opacity = 0.5;
    m.depthWrite = false;
  });
  for (const [w, h, x, y] of [
    [L, wall, 0, W / 2 - wall / 2],
    [L, wall, 0, -W / 2 + wall / 2],
    [wall, W - 2 * wall, -L / 2 + wall / 2, 0],
  ] as const) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.02), cap);
    s.position.set(x, y, -0.011);
    g.add(s);
  }
  const label = labelSprite("glass cell wall", { height: 0.5, color: categoryColor("vacuum"), align: "left" });
  label.position.set(-L / 2 + 0.6, W / 2 + 0.5, -W / 2);
  g.add(label);
  return g;
}

/** The coil cage's uprights and top frame, and a patch of the table: untagged, they carry the bias frames. */
function buildCage(): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "cage-context";
  const cx = COIL_CAGE.x * K;
  const cz = COIL_CAGE.z * K;
  const top = COIL_CAGE.top * K;
  const corners: [number, number][] = [
    [-cx, -cz],
    [cx, -cz],
    [cx, cz],
    [-cx, cz],
  ];
  for (const [x, z] of corners) g.add(member(v(x, TABLE_Y, z), v(x, top, z), { size: 0.045 * K, material: "extrusion" }));
  for (let i = 0; i < 4; i += 1) {
    const [ax, az] = corners[i]!;
    const [bx, bz] = corners[(i + 1) % 4]!;
    g.add(member(v(ax, top, az), v(bx, top, bz), { size: 0.04 * K, material: "extrusion" }));
  }
  const w = 2 * cx + 0.5 * K;
  const d = 2 * cz + 0.5 * K;
  const geometry = new THREE.BoxGeometry(w, 0.5, d);
  const uv = geometry.attributes.uv as THREE.BufferAttribute;
  const tile = 0.5 * K;
  for (let i = 8; i < 12; i += 1) uv.setXY(i, uv.getX(i) * (w / tile), uv.getY(i) * (d / tile));
  const side = material("tableSide");
  const table = new THREE.Mesh(geometry, [side, side, material("tableTop"), side, side, side]);
  table.position.set(0, TABLE_Y - 0.25, 0);
  g.add(table);
  return g;
}

/**
 * The six fibre collimators, from the spec. Each carries the cooling light
 * with its repump sideband and the D1 light from one splitter, through a
 * quarter-wave plate. Context: the lab stage owns them.
 */
function buildCollimators(): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "collimators";
  const plate = own("quartz", (m) => {
    m.transparent = true;
    m.opacity = 0.6;
  });
  motDirections().forEach((dir, k) => {
    const at = toStage(motCollimator(k), K);
    const inward = dir.clone().negate();
    const length = 0.15 * K;
    const tube = rod({ radius: 0.034 * K, length, material: "steel" });
    tube.quaternion.setFromUnitVectors(UP, inward);
    tube.position.copy(at);
    const wave = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * K, 0.04 * K, 0.012 * K, 24), plate);
    wave.quaternion.setFromUnitVectors(UP, inward);
    wave.position.copy(at).addScaledVector(inward, 0.11 * K);
    g.add(tube, wave);
    // A post to the table, except for the upper tilted one, which hangs from the breadboard above.
    if (dir.y < 0.5) g.add(member(v(at.x, at.y - 0.04 * K, at.z), v(at.x, TABLE_Y, at.z), { size: 0.022 * K * 2, material: "steel", round: true }));
    else g.add(member(v(at.x, at.y + 0.04 * K, at.z), v(at.x, at.y + 0.3 * K, at.z), { size: 0.02 * K * 2, material: "steel", round: true }));
  });
  // Labelled on the lower tilted one, which stands clear of the cage in the home view.
  const first = toStage(motCollimator(5), K);
  const label = labelSprite("collimator: cooling, repump and D1", { height: 0.45, color: categoryColor("support"), align: "left" });
  label.position.copy(first).add(v(1.2, -0.6, 0.6));
  g.add(label);
  return g;
}

/** The objective over the top window, as context; the tweezer focus below it is the part. */
function buildObjective(): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "objective-context";
  const bottom = (OBJECTIVE.bottom - CELL.centre.y) * K;
  const length = OBJECTIVE.length * K;
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(OBJECTIVE.radius * 0.85 * K, OBJECTIVE.noseRadius * K, 0.08 * K, 40), material("darkSteel"));
  nose.position.set(0, bottom + 0.04 * K, 0);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(OBJECTIVE.radius * K, OBJECTIVE.radius * K, length - 0.08 * K, 40), material("anodised"));
  barrel.position.set(0, bottom + 0.08 * K + (length - 0.08 * K) / 2, 0);
  const ring = new THREE.Mesh(new THREE.TorusGeometry((OBJECTIVE.radius + 0.002) * K, 0.01 * K, 8, 40), material("gold"));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, bottom + 0.2 * K, 0);
  g.add(nose, barrel, ring);
  const label = labelSprite("objective", { height: 0.55, color: categoryColor("support"), align: "right" });
  label.position.set(-OBJECTIVE.radius * K - 0.6, bottom + 0.3 * K, 0);
  g.add(label);
  return g;
}

// ------------------------------------------------------------------ fields

/** The anti-Helmholtz pair from the spec, with the opposite currents marked by arrows. */
function buildCoils(): THREE.Object3D {
  const coils = new THREE.Group();
  tagPart(coils, "anti-helmholtz-coils", true);
  const inner = MOT_COILS.inner * K;
  const outer = MOT_COILS.outer * K;
  const width = MOT_COILS.thickness * K;
  for (const s of [-1, 1]) {
    const profile = [
      new THREE.Vector2(inner, -width / 2),
      new THREE.Vector2(outer, -width / 2),
      new THREE.Vector2(outer, width / 2),
      new THREE.Vector2(inner, width / 2),
      new THREE.Vector2(inner, -width / 2),
    ];
    const winding = new THREE.Mesh(new THREE.LatheGeometry(profile, 72), material("copper"));
    winding.position.y = s * MOT_COILS.gap * K;
    coils.add(winding);
    // The current runs one way in the top coil and the other way in the bottom one.
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 12), glowMaterial(categoryColor("trap")));
    arrow.position.set(outer + 0.5, s * MOT_COILS.gap * K, 0);
    arrow.rotation.x = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    coils.add(arrow);
  }
  return coils;
}

/** The six rectangular bias frames, exactly where the lab draws them. */
function buildBias(): THREE.Object3D {
  const shim = new THREE.Group();
  tagPart(shim, "shim-coils", true);
  const cx = COIL_CAGE.x * K;
  for (const f of biasFrames()) {
    const pts = frameCorners(f, K);
    for (let i = 0; i < 4; i += 1) shim.add(member(pts[i]!, pts[(i + 1) % 4]!, { size: 0.026 * K, material: "copper" }));
    if (f.axis === "z") for (const p of pts) shim.add(member(p, v(Math.sign(p.x) * cx, p.y, p.z), { size: 0.022 * K, material: "extrusion" }));
  }
  return shim;
}

// ------------------------------------------------------------------- live view

type Parts = { cloudMat: THREE.ShaderMaterial; halo: THREE.Sprite; fieldMat: THREE.LineBasicMaterial; vapor: VaporField; cone: THREE.Mesh };

const BEAMS = motDirections().map((_, k) => k);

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
    u.uSigma!.value = Math.max(0.25, Math.min(unitSigma, 4));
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
    (this.parts.cone.material as THREE.MeshStandardMaterial).opacity = 0.05 + 0.08 * Math.min(1, state.mot.vaporPressureMbar / 1e-8);

    // Which light is on in each stage. All three kinds leave the same six collimators.
    const set = (prefix: string, level: number) => Object.fromEntries(BEAMS.map((k) => [`${prefix}-${k}`, level]));
    if (stage === "gray") this.levels = { ...set("mot", 0.18), ...set("d1", 1), ...set("repump", 0.7) };
    else if (stage === "pgc") this.levels = { ...set("mot", 0.8), ...set("d1", 0.2), ...set("repump", 0.7) };
    else this.levels = { ...set("mot", 1), ...set("d1", 0.2), ...set("repump", 0.85) };
  }

  beamLevels() {
    return this.levels;
  }

  update(delta: number): boolean {
    this.time += delta;
    this.parts.cloudMat.uniforms.uTime!.value = this.time;
    const vaporRest = this.parts.vapor.update(delta);
    return !ambientMotionAllowed() && vaporRest;
  }

  dispose() {
    this.parts.cloudMat.dispose();
    this.parts.vapor.dispose();
    this.parts.fieldMat.dispose();
  }
}
