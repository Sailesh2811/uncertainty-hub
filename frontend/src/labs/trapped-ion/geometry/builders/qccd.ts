import * as THREE from "three";
import { tagPart } from "@lab-ti/engine/PartRegistry";
import type { LiveInput, LiveView } from "@lab-ti/engine/LiveView";
import { ShuttleRunner } from "@lab-ti/engine/ShuttleRunner";
import { SPECIES, COOLANT_FOR } from "@lab-ti/data/species";
import { laser } from "@lab-ti/data/lasers";
import { SHUTTLING, SURFACE_TRAP, surfaceGeometry } from "@lab-ti/config/defaults";
import { transport } from "@lab-ti/physics/shuttling";
import { AMU, TWO_PI } from "@lab-ti/physics/constants";
import { material } from "../materials";
import { cable, slab, labelSprite } from "../primitives";
import { makeHalo } from "../glow";
import { makeBeam } from "../beams";
import { CHIP, DEMO_ROUTE, LANES, SEGMENT, ZONES, zone, zonePoint } from "../specs/qccd.spec";

/**
 * A multi-zone (QCCD) chip. One scene unit is a millimetre.
 *
 * Every lane is a row of DC segments, drawn as one instanced mesh. The
 * demonstration crystal, a qubit ion with a coolant ion beside it, is
 * shuttled along a route through the junctions to a gate zone and back; while
 * it crosses the first lane, the electrodes of that lane are coloured by the
 * waveform that `physics/shuttling.ts` computes for that move.
 */

export function QCCD_HOME() {
  return { position: new THREE.Vector3(1.2, 11.5, 12), target: new THREE.Vector3(0.4, 0, 0.2) };
}

const Y_TOP = 0.0;

export function buildQccd(): THREE.Group {
  const root = new THREE.Group();
  tagPart(root, "qccd-chip", true);

  const die = slab({ width: CHIP.width, height: 0.4, depth: CHIP.depth, material: "silicon" });
  die.position.set(0, -0.3, 0);
  const carrier = slab({ width: CHIP.width + 2.4, height: 0.6, depth: CHIP.depth + 2.4, material: "ceramic" });
  carrier.position.set(0, -0.8, 0);
  root.add(die, carrier);

  // Electrodes: segments along every lane, plus RF rails beside the lanes.
  const segs: { p: THREE.Vector3; rot: number; lane: number }[] = [];
  const rails: THREE.Mesh[] = [];
  LANES.forEach(([a, b], laneIndex) => {
    const A = zonePoint(a, Y_TOP);
    const B = zonePoint(b, Y_TOP);
    const dir = B.clone().sub(A);
    const length = dir.length();
    dir.normalize();
    const rot = Math.atan2(-dir.z, dir.x);
    const margin = 0.5;
    const n = Math.floor((length - 2 * margin) / SEGMENT.pitch);
    for (let i = 0; i <= n; i += 1) {
      const p = A.clone().addScaledVector(dir, margin + i * SEGMENT.pitch + (length - 2 * margin - n * SEGMENT.pitch) / 2);
      segs.push({ p, rot, lane: laneIndex });
    }
    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    for (const s of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(length - 1.0, 0.07, 0.2), material("electrode"));
      rail.position.copy(A).addScaledVector(dir, length / 2).addScaledVector(side, s * (SEGMENT.width / 2 + 0.22));
      rail.rotation.y = rot;
      rails.push(rail);
    }
  });
  const dcMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(SEGMENT.length, 0.07, SEGMENT.width), material("electrode").clone(), segs.length);
  (dcMesh.material as THREE.Material).userData.shared = false;
  const m4 = new THREE.Matrix4();
  segs.forEach((s, i) => {
    m4.compose(s.p, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.rot), new THREE.Vector3(1, 1, 1));
    dcMesh.setMatrixAt(i, m4);
    dcMesh.setColorAt(i, new THREE.Color(0xffffff));
  });
  root.add(dcMesh, ...rails);

  // Junction pads: a square of electrodes where lanes meet.
  for (const id of ["X", "Y"]) {
    const j = zonePoint(id, Y_TOP);
    for (const [dx, dz] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]] as const) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.7), material("electrode"));
      pad.position.set(j.x + dx, Y_TOP, j.z + dz);
      root.add(pad);
    }
  }

  // Zone overlays: translucent boxes tagged with the component, so a zone can be picked and lit.
  const overlays = new Map<string, THREE.Group>();
  for (const z of ZONES) {
    let group = overlays.get(z.component);
    if (!group) {
      group = new THREE.Group();
      tagPart(group, z.component, true);
      overlays.set(z.component, group);
      root.add(group);
    }
    const size = z.kind === "x-junction" || z.kind === "y-junction" ? 1.9 : 1.6;
    const color = z.kind === "loading" ? 0x4338ca : z.kind === "gate" ? 0xa21caf : z.kind === "storage" ? 0x2f6f9f : 0xb4561b;
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(size, 0.5, size),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.14, depthWrite: false, toneMapped: false }),
    );
    box.position.set(z.at[0], 0.15, z.at[1]);
    const frame = new THREE.LineSegments(new THREE.EdgesGeometry(box.geometry), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.7, toneMapped: false }));
    frame.position.copy(box.position);
    group.add(box, frame);
    const text = labelSprite(
      z.kind === "loading" ? "loading" : z.kind === "storage" ? "storage" : z.kind === "gate" ? "gate zone" : z.kind === "x-junction" ? "X junction" : "Y junction",
      { height: 0.5, color: "#0b0f2a" },
    );
    text.position.set(z.at[0], 1.0, z.at[1]);
    group.add(text);
  }

  // The transport lane, drawn as a dashed route the crystal follows.
  const lane = new THREE.Group();
  tagPart(lane, "transport-lane", true);
  const route = DEMO_ROUTE.map((id) => zonePoint(id, 0.2));
  const laneLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(route),
    new THREE.LineDashedMaterial({ color: 0x1a8163, dashSize: 0.25, gapSize: 0.18, toneMapped: false, transparent: true, opacity: 0.85 }),
  );
  laneLine.computeLineDistances();
  lane.add(laneLine);
  root.add(lane);

  // The coolant ion lives in the crystal; it is tagged so it can be picked.
  const ions = new THREE.Group();
  tagPart(ions, "coolant-ion", true);
  const qubitHalo = makeHalo(0x6d28d9, 0.9, 0.8);
  const coolantHalo = makeHalo(0x0e9f9a, 0.9, 0.8);
  const qubitCore = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), new THREE.MeshBasicMaterial({ color: 0xf1ebff, toneMapped: false }));
  const coolantCore = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), new THREE.MeshBasicMaterial({ color: 0xe6faf6, toneMapped: false }));
  ions.add(qubitHalo, coolantHalo, qubitCore, coolantCore);
  root.add(ions);

  // The cooling light for the coolant ion and the Raman beams over the gate zones.
  const beams = new THREE.Group();
  for (const g of ["G1", "G2"]) {
    const p = zonePoint(g, 0.2);
    beams.add(makeBeam({ id: `raman-${g}`, laser: "raman-355", points: [new THREE.Vector3(p.x - 3.5, 0.2, p.z + 0.5), new THREE.Vector3(p.x, 0.2, p.z)], radius: 0.07, part: "gate-zone" }));
    beams.add(makeBeam({ id: `raman2-${g}`, laser: "raman-355", points: [new THREE.Vector3(p.x - 0.5, 0.2, p.z - 3.2), new THREE.Vector3(p.x, 0.2, p.z)], radius: 0.07, part: "gate-zone" }));
  }
  beams.add(makeBeam({ id: "pi-load", laser: "pi-399", points: [new THREE.Vector3(zone("L").at[0], 0.2, 4.6), new THREE.Vector3(zone("L").at[0], 0.2, -4.6)], radius: 0.07, part: "loading-zone" }));
  root.add(beams);

  // The ribbon cable that carries the waveforms off the chip.
  const ribbon = new THREE.Group();
  tagPart(ribbon, "waveform-timeline", true);
  for (let i = 0; i < 6; i += 1) {
    ribbon.add(
      cable({
        points: [new THREE.Vector3(CHIP.width / 2 - 0.2, -0.3, -2 + i * 0.8), new THREE.Vector3(CHIP.width / 2 + 2.2, -0.2, -2 + i * 0.8), new THREE.Vector3(CHIP.width / 2 + 4, 1.0, -2.6 + i * 1.0)],
        radius: 0.07,
        material: "fibre",
        segments: 16,
      }),
    );
  }
  root.add(ribbon);

  root.userData.live = new QccdView(dcMesh, segs.map((s) => s.lane), ions, qubitHalo, coolantHalo, qubitCore, coolantCore);
  return root;
}

class QccdView implements LiveView {
  private runner = new ShuttleRunner();
  private volts: Float64Array | null = null;
  private segments = 0;
  private steps = 0;
  private lastKey = "";
  private laneZero = 0;

  constructor(
    private mesh: THREE.InstancedMesh,
    private laneOf: number[],
    private ions: THREE.Group,
    private qubitHalo: THREE.Sprite,
    private coolantHalo: THREE.Sprite,
    private qubitCore: THREE.Mesh,
    private coolantCore: THREE.Mesh,
  ) {
    const stops = DEMO_ROUTE.map((id) => zonePoint(id, 0.2));
    const bends: (THREE.Vector3 | null)[] = [null, null, null, null, null, null];
    this.runner.setRoute(stops, bends);
    this.laneZero = laneOf.findIndex((l) => l === 0);
  }

  apply(input: LiveInput) {
    const { state } = input;
    const key = `${state.species}|${state.transportS}|${state.coolantIon}`;
    if (key === this.lastKey) return;
    this.lastKey = key;
    const sp = SPECIES[state.species];
    const coolant = SPECIES[COOLANT_FOR[state.species] ?? "ba138"];
    this.qubitHalo.material.color.set(laser(sp.cooling.laser).color);
    this.coolantHalo.material.color.set(laser(coolant.cooling.laser).color);
    // The waveform of the first leg, from the real transport solver.
    const geo = surfaceGeometry(12);
    const mass = sp.massAmu * AMU;
    const r = transport({
      geometry: geo,
      mass,
      from: geo.dc[0]!.x1 + 0.3e-3,
      to: geo.dc[11]!.x1 - 0.3e-3,
      omega: TWO_PI * SHUTTLING.holdHz,
      limit: SURFACE_TRAP.dacLimitVolts,
      steps: 40,
      duration: state.transportS,
    });
    this.volts = r.volts;
    this.segments = r.segments;
    this.steps = 40;
    this.runner.realLegSeconds = state.transportS;
  }

  update(delta: number): boolean {
    const settled = this.runner.update(delta);
    const p = this.runner.position;
    this.ions.position.set(0, 0, 0);
    this.qubitHalo.position.set(p.x - 0.12, p.y, p.z);
    this.qubitCore.position.copy(this.qubitHalo.position);
    this.coolantHalo.position.set(p.x + 0.12, p.y, p.z);
    this.coolantCore.position.copy(this.coolantHalo.position);
    this.paint();
    return settled;
  }

  /** Colour the first lane's electrodes by the waveform at the moment of the first leg. */
  private paint() {
    if (!this.volts || this.laneZero < 0) return;
    const onFirstLeg = this.runner.stopIndex === 0;
    const u = onFirstLeg ? Math.min(Math.max((this.runner.position.x - zone("L").at[0]) / (zone("X").at[0] - zone("L").at[0]), 0), 1) : 0;
    const step = Math.min(this.steps, Math.round(u * this.steps));
    const c = new THREE.Color();
    let k = 0;
    for (let i = 0; i < this.laneOf.length; i += 1) {
      if (this.laneOf[i] !== 0) continue;
      const seg = Math.min(this.segments - 1, Math.round((k / Math.max(1, this.laneOf.filter((l) => l === 0).length - 1)) * (this.segments - 1)));
      const v = this.volts[step * this.segments + seg] ?? 0;
      const t = Math.max(-1, Math.min(1, v / SURFACE_TRAP.dacLimitVolts));
      if (t < 0) c.setRGB(1 + t * 0.6, 1 + t * 0.4, 1);
      else c.setRGB(1, 1 - t * 0.45, 1 - t * 0.7);
      this.mesh.setColorAt(i, c);
      k += 1;
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}
