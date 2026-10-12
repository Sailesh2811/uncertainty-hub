import * as THREE from "three";
import { tagPart } from "@lab-ti/engine/PartRegistry";
import type { LiveInput, LiveView } from "@lab-ti/engine/LiveView";
import { AtomicBeamField } from "@lab-ti/engine/AtomicBeamField";
import { SURFACE_TRAP, ROD_TRAP, surfaceGeometry } from "@lab-ti/config/defaults";
import { SPECIES } from "@lab-ti/data/species";
import { AMU, TWO_PI, E_CHARGE } from "@lab-ti/physics/constants";
import { dcPotentialAt, pseudopotential, type Rect } from "@lab-ti/physics/potentials";
import { material } from "../materials";
import { cable, rod, slab, labelSprite } from "../primitives";
import { makeBeam } from "../beams";
import { makeHalo } from "../glow";
import { quality } from "@lab-ti/systems/quality";
import { exploration } from "@lab-ti/systems/ExplorationStore";

/**
 * The trap at the scale of its electrodes: one scene unit is 200 micrometres.
 *
 * Two forms, chosen by the user: a four-rod trap and a five-wire surface chip.
 * The surface form is drawn from the very same electrode geometry the
 * potentials are computed from (`config/defaults.ts`, `physics/potentials.ts`),
 * so what you see and what the numbers describe cannot disagree. The live view
 * recomputes the pseudopotential bowl and the axial well from the current
 * voltages whenever a slider moves.
 */

/** Metres per scene unit on this stage. */
export const TRAP_UNIT = 0.0002;
const U = 1 / TRAP_UNIT;

export function TRAP_HOME() {
  return { position: new THREE.Vector3(3.5, 9.5, 17.5), target: new THREE.Vector3(0.2, 0.2, 0) };
}

/** Where the loading region sits along the axis, in units. */
const LOAD_X = -2.2;
/** Where the stored ions sit. */
const ION_X = 1.4;

export function buildTrap(): THREE.Group {
  const form = exploration.get().trapForm;
  const root = new THREE.Group();
  tagPart(root, "trap-assembly", false);
  const geo = surfaceGeometry();
  const body = form === "surface" ? buildSurface(geo.height * U) : buildRod();
  root.add(body.group);
  root.add(buildOven(body.axisY));
  const loading = buildLoading(body.axisY);
  root.add(loading.group);
  root.add(buildPhotoionization(body.axisY));
  root.add(buildAxis(body.axisY));
  root.add(buildCrystal(body.axisY));
  const potential = buildPotentialViews(form, body.axisY);
  root.add(potential.group);
  const atoms = new AtomicBeamField({
    origin: new THREE.Vector3(LOAD_X - 5.4, body.axisY + 1.0, 2.2),
    target: new THREE.Vector3(LOAD_X, body.axisY, 0),
    crossingRadius: 0.55,
  });
  tagPart(atoms.points, "atomic-beam", false);
  root.add(atoms.points);
  root.userData.live = new TrapView(form, body, potential, atoms);
  return root;
}

type Body = { group: THREE.Group; axisY: number; dcMesh: THREE.InstancedMesh | null; dcCount: number };

// ---------------------------------------------------------------- surface

function rectBox(r: Rect, y: number, thickness: number, mat: THREE.Material) {
  const w = (r.x2 - r.x1) * U;
  const d = (r.y2 - r.y1) * U;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, thickness, d), mat);
  mesh.position.set(((r.x1 + r.x2) / 2) * U, y, ((r.y1 + r.y2) / 2) * U);
  return mesh;
}

function buildSurface(axisY: number): Body {
  const geo = surfaceGeometry();
  const S = SURFACE_TRAP;
  const group = new THREE.Group();
  tagPart(group, "trap-body", true);

  // The chip: a silicon die on a ceramic carrier.
  const die = slab({ width: 13.5, height: 0.35, depth: 6.6, material: "silicon" });
  die.position.set(0, -0.2, 0);
  const carrier = slab({ width: 17, height: 0.5, depth: 9.5, material: "ceramic" });
  carrier.position.set(0, -0.65, 0);
  group.add(die);

  const pkg = new THREE.Group();
  tagPart(pkg, "trap-package", true);
  pkg.add(carrier);
  // Bond pads along both long edges of the die and of the carrier, joined by
  // low gold wire bonds: one per DC channel, as on a real chip.
  for (let i = 0; i < 18; i += 1) {
    const x = -7 + i * 0.82;
    for (const side of [-1, 1]) {
      const diePad = slab({ width: 0.3, height: 0.03, depth: 0.32, material: "gold" });
      diePad.position.set(x * 0.92, -0.01, side * 3.05);
      pkg.add(diePad);
      const pad = slab({ width: 0.34, height: 0.04, depth: 0.5, material: "gold" });
      pad.position.set(x, -0.38, side * 4.1);
      pkg.add(pad);
      const bond = cable({
        points: [
          new THREE.Vector3(x * 0.92, 0.0, side * 3.05),
          new THREE.Vector3(x * 0.95, 0.22, side * 3.4),
          new THREE.Vector3(x, 0.05, side * 3.85),
          new THREE.Vector3(x, -0.35, side * 4.1),
        ],
        radius: 0.012,
        material: "gold",
        segments: 14,
      });
      pkg.add(bond);
    }
  }
  // The carrier's gold seal ring round the die cavity.
  for (const side of [-1, 1]) {
    const long = slab({ width: 16, height: 0.02, depth: 0.12, material: "gold" });
    long.position.set(0, -0.39, side * 4.55);
    const short = slab({ width: 0.12, height: 0.02, depth: 9.2, material: "gold" });
    short.position.set(side * 8.0, -0.39, 0);
    pkg.add(long, short);
  }
  group.add(pkg);

  // RF rails.
  const rf = new THREE.Group();
  tagPart(rf, "rf-electrodes", true);
  for (const r of geo.rf) {
    const clipped: Rect = { ...r, x1: -6.4 * TRAP_UNIT, x2: 6.4 * TRAP_UNIT };
    rf.add(rectBox(clipped, 0.0, 0.07, material("electrode")));
  }
  group.add(rf);

  // Outer ground planes.
  for (const side of [-1, 1]) {
    const y1 = (S.centreWidth / 2 + S.railWidth + 12e-6) * U;
    const plane = slab({ width: 12.8, height: 0.06, depth: 1.6, material: "electrode" });
    plane.position.set(0, 0, side * (y1 + 0.8));
    group.add(plane);
  }

  // DC segments: the outermost two are the endcaps; the rest are instanced.
  const n = geo.dc.length;
  const inner = geo.dc.slice(1, n - 1);
  const dcGroup = new THREE.Group();
  tagPart(dcGroup, "dc-electrodes", true);
  const dcMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.07, 1), material("electrode").clone(), inner.length);
  (dcMesh.material as THREE.Material).userData.shared = false;
  const m4 = new THREE.Matrix4();
  inner.forEach((r, i) => {
    m4.compose(
      new THREE.Vector3(((r.x1 + r.x2) / 2) * U, 0.0, ((r.y1 + r.y2) / 2) * U),
      new THREE.Quaternion(),
      new THREE.Vector3((r.x2 - r.x1) * U, 1, (r.y2 - r.y1) * U),
    );
    dcMesh.setMatrixAt(i, m4);
    dcMesh.setColorAt(i, new THREE.Color(0xffffff));
  });
  dcMesh.instanceMatrix.needsUpdate = true;
  dcGroup.add(dcMesh);
  group.add(dcGroup);

  const caps = new THREE.Group();
  tagPart(caps, "endcaps", true);
  for (const r of [geo.dc[0]!, geo.dc[n - 1]!]) caps.add(rectBox(r, 0.0, 0.07, material("electrode")));
  group.add(caps);

  return { group, axisY, dcMesh, dcCount: inner.length };
}

// -------------------------------------------------------------------- rod

function buildRod(): Body {
  const group = new THREE.Group();
  tagPart(group, "trap-body", true);
  const R0 = ROD_TRAP.r0 * U; // axis to rod surface
  const rodR = 0.95;
  const c = (R0 + rodR) / Math.SQRT2;
  const axisY = 1.5;
  const length = 11;

  const rf = new THREE.Group();
  tagPart(rf, "rf-electrodes", true);
  for (const [dy, dz] of [[c, c], [-c, -c]] as const) {
    const r = rod({ radius: rodR, length, material: "electrode" });
    r.rotation.z = Math.PI / 2;
    r.position.set(0, axisY + dy, dz);
    rf.add(r);
  }
  group.add(rf);

  const dc = new THREE.Group();
  tagPart(dc, "dc-electrodes", true);
  for (const [dy, dz] of [[c, -c], [-c, c]] as const) {
    // Segmented rods: three sections with ceramic spacers between them.
    const parts = 3;
    const seg = (length - 0.5 * (parts - 1)) / parts;
    for (let i = 0; i < parts; i += 1) {
      const r = rod({ radius: rodR, length: seg, material: "electrode" });
      r.rotation.z = Math.PI / 2;
      r.position.set(-length / 2 + seg / 2 + i * (seg + 0.5), axisY + dy, dz);
      dc.add(r);
      if (i < parts - 1) {
        const spacer = rod({ radius: rodR * 0.92, length: 0.5, material: "ceramic" });
        spacer.rotation.z = Math.PI / 2;
        spacer.position.set(-length / 2 + seg + 0.25 + i * (seg + 0.5), axisY + dy, dz);
        dc.add(spacer);
      }
    }
  }
  group.add(dc);

  // Needle endcaps on the axis, coming through the holders: sharpened
  // tungsten or steel tips that close the trap along its length.
  const caps = new THREE.Group();
  tagPart(caps, "endcaps", true);
  for (const s of [-1, 1]) {
    const shaft = rod({ radius: 0.16, length: 2.0, material: "stainless" });
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(s * (length / 2 + 1.4), axisY, 0);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 16), material("electrode"));
    tip.rotation.z = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    tip.position.set(s * (length / 2 - 0.05), axisY, 0);
    caps.add(shaft, tip);
  }
  group.add(caps);

  // Machined ceramic holders at each end: the rods and the endcap pass
  // through bored holes, and screws clamp the stack to the base plate.
  const pkg = new THREE.Group();
  tagPart(pkg, "trap-package", true);
  for (const s of [-1, 1]) {
    const holder = slab({ width: 0.9, height: 4.6, depth: 4.6, material: "ceramic" });
    holder.position.set(s * (length / 2 + 0.25), axisY, 0);
    pkg.add(holder);
    for (const [dy, dz] of [[1.75, 1.75], [1.75, -1.75], [-1.75, 1.75], [-1.75, -1.75]] as const) {
      const screw = rod({ radius: 0.16, length: 0.95, material: "steel" });
      screw.rotation.z = Math.PI / 2;
      screw.position.set(s * (length / 2 + 0.25), axisY + dy, dz);
      pkg.add(screw);
    }
    // A Kapton-insulated lead to each rod from behind the holder.
    for (const [dy, dz] of [[c, c], [-c, -c], [c, -c], [-c, c]] as const) {
      pkg.add(
        cable({
          points: [
            new THREE.Vector3(s * (length / 2 + 0.7), axisY + dy, dz),
            new THREE.Vector3(s * (length / 2 + 1.3), axisY + dy * 0.6, dz * 1.2),
            new THREE.Vector3(s * (length / 2 + 1.6), axisY - 2.2, dz * 1.4),
          ],
          radius: 0.05,
          material: "fibre",
        }),
      );
    }
  }
  const base = slab({ width: length + 5, height: 0.4, depth: 5.2, material: "stainless" });
  base.position.set(0, axisY - 2.5, 0);
  pkg.add(base);
  group.add(pkg);

  return { group, axisY, dcMesh: null, dcCount: 0 };
}

// ------------------------------------------------------- oven and loading

function buildOven(axisY: number): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "atom-oven", true);
  const start = new THREE.Vector3(LOAD_X - 5.4, axisY + 1.0, 2.2);
  const end = new THREE.Vector3(LOAD_X, axisY, 0);
  const dir = end.clone().sub(start).normalize();
  const tube = rod({ radius: 0.34, length: 3.2, material: "oven" });
  tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  tube.position.copy(start).addScaledVector(dir, -1.0);
  g.add(tube);
  // Heater wire wound round the tube, glowing a dull red where it is hot.
  const pts: THREE.Vector3[] = [];
  const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(side, dir).normalize();
  for (let i = 0; i <= 60; i += 1) {
    const t = i / 60;
    const a = t * Math.PI * 14;
    pts.push(start.clone().addScaledVector(dir, -2.5 + 2.8 * t).addScaledVector(side, Math.cos(a) * 0.4).addScaledVector(up, Math.sin(a) * 0.4));
  }
  const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.03, 5, false), new THREE.MeshBasicMaterial({ color: 0xc2410c, toneMapped: false }));
  g.add(wire);
  // A collimating nozzle at the open end.
  const nozzle = rod({ radius: 0.2, length: 0.5, material: "stainless" });
  nozzle.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  nozzle.position.copy(start).addScaledVector(dir, 0.35);
  g.add(nozzle);
  return g;
}

function buildLoading(axisY: number) {
  const g = new THREE.Group();
  tagPart(g, "loading-region", true);
  const zone = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.2, 1.5),
    new THREE.MeshBasicMaterial({ color: 0x4338ca, transparent: true, opacity: 0.08, depthWrite: false, toneMapped: false }),
  );
  zone.position.set(LOAD_X, axisY, 0);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(zone.geometry),
    new THREE.LineBasicMaterial({ color: 0x4338ca, transparent: true, opacity: 0.5, toneMapped: false }),
  );
  edges.position.copy(zone.position);
  g.add(zone, edges);
  return { group: g };
}

function buildPhotoionization(axisY: number): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "photoionization-beams", true);
  // Two beams cross the loading region from opposite sides at the ion height.
  const beam = (id: string, laser: "pi-399" | "ionise-369", from: THREE.Vector3, to: THREE.Vector3) =>
    g.add(makeBeam({ id, laser, points: [from, to], radius: 0.07 }));
  beam("pi-a", "pi-399", new THREE.Vector3(LOAD_X - 0.4, axisY, -6), new THREE.Vector3(LOAD_X - 0.4, axisY, 6));
  beam("pi-b", "ionise-369", new THREE.Vector3(LOAD_X + 0.4, axisY, 6), new THREE.Vector3(LOAD_X + 0.4, axisY, -6));
  return g;
}

function buildAxis(axisY: number): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "trap-axis", true);
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-7, axisY, 0), new THREE.Vector3(7, axisY, 0)]),
    new THREE.LineDashedMaterial({ color: 0x4a4338, dashSize: 0.2, gapSize: 0.14, toneMapped: false, transparent: true, opacity: 0.7 }),
  );
  line.computeLineDistances();
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 14, 8), new THREE.MeshBasicMaterial({ visible: false }));
  hit.rotation.z = Math.PI / 2;
  hit.position.set(0, axisY, 0);
  g.add(line, hit);
  const label = labelSprite("trap axis", { height: 0.34, color: "#4a4338" });
  label.position.set(5.6, axisY + 0.45, 0);
  g.add(label);
  return g;
}

function buildCrystal(axisY: number): THREE.Object3D {
  const g = new THREE.Group();
  tagPart(g, "ion-crystal", true);
  // At this scale a chain of ions is a few micrometres: a glowing point.
  const halo = makeHalo(0x6d28d9, 1.1, 0.75);
  halo.position.set(ION_X, axisY, 0);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), new THREE.MeshBasicMaterial({ color: 0xf5f0ff, toneMapped: false }));
  core.position.copy(halo.position);
  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.copy(halo.position);
  g.add(halo, core, hit);
  return g;
}

// ---------------------------------------------------------- potential views

type PotentialViews = {
  group: THREE.Group;
  bowl: THREE.Mesh;
  well: THREE.Mesh;
  grid: number;
};

function buildPotentialViews(form: "rod" | "surface", axisY: number): PotentialViews {
  const group = new THREE.Group();
  tagPart(group, "potential-surface", true);
  const grid = quality().potentialGrid;
  // The radial bowl lives in the plane x = 0: width in y... drawn along z and
  // y of the scene, displaced along x.
  const bowlGeo = new THREE.PlaneGeometry(2.6, 2.6, grid - 1, grid - 1);
  bowlGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(grid * grid * 3), 3));
  const bowl = new THREE.Mesh(
    bowlGeo,
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }),
  );
  bowl.rotation.y = Math.PI / 2;
  bowl.position.set(0.0, axisY, 0);
  bowl.renderOrder = 4;
  bowl.name = "pseudopotential";
  group.add(bowl);

  // The axial well: a ribbon along the axis, displaced up by the potential.
  const samples = 121;
  const wellGeo = new THREE.BufferGeometry();
  const pos = new Float32Array(samples * 2 * 3);
  wellGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const idx: number[] = [];
  for (let i = 0; i < samples - 1; i += 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  wellGeo.setIndex(idx);
  const well = new THREE.Mesh(
    wellGeo,
    new THREE.MeshBasicMaterial({ color: 0x1a8163, side: THREE.DoubleSide, transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false }),
  );
  well.renderOrder = 4;
  well.frustumCulled = false;
  well.name = "axial-well";
  group.add(well);
  void form;
  return { group, bowl, well, grid };
}

// ----------------------------------------------------------------- live view

class TrapView implements LiveView {
  private lastKey = "";

  constructor(
    private form: "rod" | "surface",
    private body: Body,
    private potential: PotentialViews,
    private atoms: AtomicBeamField,
  ) {}

  apply(input: LiveInput) {
    const { state, derived } = input;
    const key = `${this.form}|${state.species}|${state.axialHz}|${state.rodRfVolts}|${state.rodRfHz}|${state.rodDcBias}|${state.surfaceRfVolts}|${state.chainSize}`;
    if (key === this.lastKey) return;
    this.lastKey = key;
    const mass = SPECIES[state.species].massAmu * AMU;
    if (this.form === "surface") this.updateSurface(state.surfaceRfVolts, mass, derived.trap.dcVolts);
    else this.updateRod(derived.trap.radialHz, derived.trap.axialHz, mass);
  }

  /** Bowl and well from the electrode geometry and the current voltages. */
  private updateSurface(vrf: number, mass: number, volts: Float64Array | null) {
    const geo = surfaceGeometry();
    const omega = TWO_PI * SURFACE_TRAP.rfHz;
    const { bowl, grid, well } = this.potential;
    const posAttr = bowl.geometry.attributes.position as THREE.BufferAttribute;
    const colAttr = bowl.geometry.attributes.color as THREE.BufferAttribute;
    const ref = 1.0 * E_CHARGE; // 1 eV sets the colour scale
    const color = new THREE.Color();
    for (let j = 0; j < grid; j += 1) {
      for (let i = 0; i < grid; i += 1) {
        const k = j * grid + i;
        // Plane coordinates: u across the chip (scene z), v up from the chip (scene y).
        const u = (i / (grid - 1) - 0.5) * 2.6;
        const v = (1 - j / (grid - 1)) * 2.6 - 1.3 + 1.3;
        const yReal = u * TRAP_UNIT;
        const zReal = Math.max(v * TRAP_UNIT, 4e-6);
        const psi = pseudopotential(geo, vrf, omega, mass, 0, yReal, zReal);
        const level = Math.tanh(psi / ref);
        posAttr.setXYZ(k, u, v - 1.3, level * 0.9);
        color.setHSL(0.72 - level * 0.7, 0.75, 0.52 - level * 0.14);
        colAttr.setXYZ(k, color.r, color.g, color.b);
      }
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    this.paintDc(volts);
    this.updateWell(geo, volts, well);
  }

  private updateRod(radialHz: number, axialHz: number, mass: number) {
    const { bowl, grid, well } = this.potential;
    const posAttr = bowl.geometry.attributes.position as THREE.BufferAttribute;
    const colAttr = bowl.geometry.attributes.color as THREE.BufferAttribute;
    const wr = TWO_PI * radialHz;
    const ref = 1.0 * E_CHARGE;
    const color = new THREE.Color();
    for (let j = 0; j < grid; j += 1) {
      for (let i = 0; i < grid; i += 1) {
        const k = j * grid + i;
        const u = (i / (grid - 1) - 0.5) * 2.6;
        const v = (j / (grid - 1) - 0.5) * 2.6;
        const r = Math.hypot(u, v) * TRAP_UNIT;
        const psi = 0.5 * mass * wr * wr * r * r;
        const level = Math.tanh(psi / ref);
        posAttr.setXYZ(k, u, -v, level * 0.9);
        color.setHSL(0.72 - level * 0.7, 0.75, 0.52 - level * 0.14);
        colAttr.setXYZ(k, color.r, color.g, color.b);
      }
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    // Axial: a harmonic well of the requested frequency along the whole axis.
    const wz = TWO_PI * axialHz;
    const pos = well.geometry.attributes.position as THREE.BufferAttribute;
    const samples = pos.count / 2;
    for (let s = 0; s < samples; s += 1) {
      const x = (s / (samples - 1) - 0.5) * 12;
      const energy = (0.5 * mass * wz * wz * (x * TRAP_UNIT) ** 2) / E_CHARGE;
      const y = this.body.axisY + Math.min(energy * 6, 2.4) + 0.02;
      pos.setXYZ(s * 2, x, y, -0.06);
      pos.setXYZ(s * 2 + 1, x, y, 0.06);
    }
    pos.needsUpdate = true;
  }

  private updateWell(geo: ReturnType<typeof surfaceGeometry>, volts: Float64Array | null, well: THREE.Mesh) {
    const pos = well.geometry.attributes.position as THREE.BufferAttribute;
    const samples = pos.count / 2;
    for (let s = 0; s < samples; s += 1) {
      const x = (s / (samples - 1) - 0.5) * 12;
      const phi = volts ? dcPotentialAt(geo, volts, x * TRAP_UNIT, 0, geo.height) : 0;
      const y = this.body.axisY + 0.1 + Math.min(Math.max(phi, -0.4), 1.0) * 1.1 + 0.2;
      pos.setXYZ(s * 2, x, y, -0.06);
      pos.setXYZ(s * 2 + 1, x, y, 0.06);
    }
    pos.needsUpdate = true;
  }

  /** Segment colour from its voltage: cool for negative, warm for positive. */
  private paintDc(volts: Float64Array | null) {
    const mesh = this.body.dcMesh;
    if (!mesh || !volts) return;
    const c = new THREE.Color();
    for (let i = 0; i < this.body.dcCount; i += 1) {
      const v = volts[i + 1] ?? 0;
      const t = Math.max(-1, Math.min(1, v / SURFACE_TRAP.dacLimitVolts));
      if (t < 0) c.setRGB(1 + t * 0.55, 1 + t * 0.35, 1);
      else c.setRGB(1, 1 - t * 0.45, 1 - t * 0.7);
      mesh.setColorAt(i, c);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  update(delta: number): boolean {
    return this.atoms.update(delta);
  }

  dispose() {
    this.atoms.dispose();
  }
}
