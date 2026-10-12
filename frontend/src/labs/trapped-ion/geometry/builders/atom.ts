import * as THREE from "three";
import { tagPart } from "@lab-ti/engine/PartRegistry";
import type { LiveInput, LiveView } from "@lab-ti/engine/LiveView";
import { SPECIES, transitionComponent, type Level, type Species, type Transition } from "@lab-ti/data/species";
import { laser, spectrumLabel } from "@lab-ti/data/lasers";
import { quality } from "@lab-ti/systems/quality";
import { exploration } from "@lab-ti/systems/ExplorationStore";
import { sim } from "@lab-ti/systems/SimulationStore";
import { ambientMotionAllowed } from "@lab-ti/systems/motion";
import { material } from "../materials";
import { slab, labelSprite } from "../primitives";
import { makeBeam } from "../beams";
import { makeHalo } from "../glow";

/**
 * One ion: an electron cloud on the left and, to its right, the energy levels
 * the lasers connect, drawn from the species data.
 *
 * The ladder is a diagram, not a scale drawing: heights follow the level
 * energies (squeezed so the largest gap is the optical one), but hyperfine
 * sublevels are spaced evenly and drawn far larger than their real splitting,
 * which is a million times smaller than the gaps between levels. Each
 * transition is a beam in its own colour and style, so the 3D scene and the
 * level diagram panel are the same picture. Hovering a transition in the panel
 * lights the beam here.
 */

export function ATOM_HOME() {
  return { position: new THREE.Vector3(2.0, 6.4, 27), target: new THREE.Vector3(0.6, 4.0, 0) };
}

const COLUMN_X: Record<Level["column"], number> = { S: -1.8, P: 2.8, D: 7.2, F: 10.8, virtual: 2.8 };
const SUB_STEP = 0.34;

function levelHeight(level: Level, sp: Species): number {
  const p = sp.levels.find((l) => l.id === "P1/2")!;
  if (level.virtual) return (p.energyCm / p.energyCm) * 6.4 + 1.0;
  return (level.energyCm / p.energyCm) * 6.4;
}

type Spot = { x: number; y: number };

export function buildAtom(): THREE.Group {
  const sp = SPECIES[sim.get().species];
  const root = new THREE.Group();
  tagPart(root, "ion-atom", true);

  // ----------------------------------------------------------------- levels
  const groups: Record<string, THREE.Group> = {
    S: new THREE.Group(),
    P: new THREE.Group(),
    D: new THREE.Group(),
  };
  tagPart(groups.S!, "qubit-states", true);
  tagPart(groups.P!, "excited-state", true);
  tagPart(groups.D!, "metastable-state", true);
  const spots = new Map<string, Spot>();

  for (const level of sp.levels) {
    const x = COLUMN_X[level.column];
    const y = levelHeight(level, sp);
    const group = level.id === "P1/2" ? groups.P! : level.column === "S" ? groups.S! : level.column === "D" || level.column === "F" ? groups.D! : root;
    const subs = level.sublevels ?? [];
    const width = level.virtual ? 2.6 : 2.6;
    const bars = Math.max(subs.length, 1);
    for (let k = 0; k < bars; k += 1) {
      const by = y + k * SUB_STEP;
      let bar: THREE.Object3D;
      if (level.virtual) {
        bar = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x - width / 2, by, 0), new THREE.Vector3(x + width / 2, by, 0)]),
          new THREE.LineDashedMaterial({ color: 0x6b6358, dashSize: 0.18, gapSize: 0.14, toneMapped: false }),
        );
        (bar as THREE.Line).computeLineDistances();
      } else {
        const mesh = slab({ width, height: 0.07, depth: 0.5, material: "darkSteel" });
        mesh.position.set(x, by, 0);
        bar = mesh;
      }
      group.add(bar);
      const sub = subs[k];
      if (sub) {
        spots.set(sub.id, { x, y: by });
        const text = labelSprite(sub.label, { height: 0.34, color: "#4a4338", align: "right" });
        text.position.set(x - width / 2 - 0.12, by, 0);
        group.add(text);
      }
    }
    spots.set(level.id, { x, y: y + ((bars - 1) * SUB_STEP) / 2 });
    const name = labelSprite(level.label + (level.lifetime ? `  ${level.lifetime}` : ""), { height: 0.42, color: "#0b0f2a", align: "left" });
    name.position.set(x + width / 2 + 0.12, y + ((bars - 1) * SUB_STEP) / 2, 0);
    group.add(name);
    // Spare-level hit target so the whole level is easy to click.
    const hit = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, bars * SUB_STEP + 0.5, 0.8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(x, y + ((bars - 1) * SUB_STEP) / 2, 0);
    group.add(hit);
  }
  root.add(groups.S!, groups.P!, groups.D!);

  // ------------------------------------------------------------ transitions
  const comps = new Map<string, THREE.Group>();
  for (const id of ["cooling-transition", "repump-transition", "pumping-transition", "qubit-transition", "raman-transition"]) {
    const g = new THREE.Group();
    tagPart(g, id, true);
    comps.set(id, g);
    root.add(g);
  }
  const offsetByLevel = new Map<string, number>();
  const drawn = new Set<string>();
  sp.transitions.forEach((t, index) => {
    // Detection uses the cooling transition's light, so it shares its arrow.
    const sig = `${t.from}|${t.fromSub}|${t.to}|${t.toSub}|${t.laser}`;
    if (drawn.has(sig)) return;
    drawn.add(sig);
    const group = comps.get(transitionComponent(t.role))!;
    const from = spots.get(t.fromSub ?? t.from);
    const to = spots.get(t.toSub ?? t.to);
    if (!from || !to) return;
    const l = laser(t.laser);
    const key = `${t.from}->${t.to}`;
    const n = offsetByLevel.get(key) ?? 0;
    offsetByLevel.set(key, n + 1);
    const dx = (n - 0.5) * 0.7 * (t.from === t.to ? 0 : 1);
    let p0 = new THREE.Vector3(from.x + dx, from.y, 0.1);
    let p1 = new THREE.Vector3(to.x + dx, to.y, 0.1);
    if (t.from === t.to) {
      // A transition inside one level: drawn beside the bars.
      p0 = new THREE.Vector3(from.x + 1.9, from.y, 0.1);
      p1 = new THREE.Vector3(to.x + 1.9, to.y, 0.1);
    }
    const rad = l.style === "ribbon" ? 0.2 : 0.075;
    group.add(makeBeam({ id: `tr:${t.id}`, laser: t.laser, points: [p0, p1], radius: rad, part: transitionComponent(t.role) }));
    // Arrowhead.
    const dir = p1.clone().sub(p0).normalize();
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.4, 12), new THREE.MeshBasicMaterial({ color: l.color, toneMapped: false }));
    head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    head.position.copy(p1).addScaledVector(dir, -0.2);
    head.userData.beam = undefined;
    group.add(head);
    const text = labelSprite(spectrumLabel(l), { height: 0.36, color: l.color });
    // Labels sit near the top of each arrow, staggered so they do not collide.
    text.position.copy(p0.clone().lerp(p1, 0.78)).add(new THREE.Vector3(0.75 + (index % 3) * 0.5, (index % 2) * 0.35 - 0.1, 0.1));
    group.add(text);
  });
  // Roles this species does not use still need something to select.
  for (const [id, text] of [
    ["raman-transition", "Not used in this species"],
    ["pumping-transition", "Not used in this species"],
    ["qubit-transition", "Not used in this species"],
  ] as const) {
    const g = comps.get(id)!;
    if (g.children.length === 0) {
      const marker = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshBasicMaterial({ color: 0x9a9082, transparent: true, opacity: 0.6, toneMapped: false }));
      marker.position.set(COLUMN_X.S, -1.0, 0);
      const label = labelSprite(text, { height: 0.36, color: "#6f6558" });
      label.position.set(COLUMN_X.S + 0.4, -1.0, 0);
      g.add(marker, label);
    }
  }

  // Spontaneous decay, drawn as thin curves with their branching fractions.
  const decays = new THREE.Group();
  decays.name = "decays";
  for (const b of sp.branching) {
    const a = spots.get(b.from);
    const c = spots.get(b.to);
    if (!a || !c) continue;
    const mid = new THREE.Vector3((a.x + c.x) / 2, (a.y + c.y) / 2, 0.3).add(new THREE.Vector3(0, 0.4, 0));
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(a.x - 0.9, a.y, 0.05), mid, new THREE.Vector3(c.x + (c.x < a.x ? 0.9 : -0.9), c.y, 0.05));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.022, 5, false), new THREE.MeshBasicMaterial({ color: 0x7c7366, transparent: true, opacity: 0.7, toneMapped: false }));
    decays.add(tube);
    const text = labelSprite(`${(b.fraction * 100).toFixed(b.fraction < 0.1 ? 1 : 1)} %`, { height: 0.32, color: "#6f6558" });
    text.position.copy(curve.getPoint(0.5)).add(new THREE.Vector3(0, 0.25, 0));
    decays.add(text);
  }
  root.add(decays);

  const note = labelSprite("Hyperfine sublevels are spaced for readability, not to scale", { height: 0.36, color: "#6f6558" });
  note.position.set(2.8, -1.1, 0);
  root.add(note);

  // ---------------------------------------------------------- electron cloud
  const cloud = buildCloud();
  root.add(cloud.group);
  root.userData.live = new AtomView(cloud, sp);
  return root;
}

// -------------------------------------------------------------------- cloud

type Cloud = { group: THREE.Group; points: THREE.Points; targets: Record<"S" | "P" | "D", Float32Array>; count: number };

function sampleOrbital(kind: "S" | "P" | "D", count: number): Float32Array {
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    // Radial distribution of a hydrogen-like orbital, crudely: gamma-distributed radius.
    const r = (kind === "S" ? 0.8 : kind === "P" ? 1.1 : 1.35) * (-Math.log(1 - Math.random() * 0.97) * (kind === "S" ? 1.0 : 0.85) + 0.2);
    let x: number, y: number, z: number;
    for (;;) {
      const u = Math.random() * 2 - 1;
      const phi = Math.random() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      x = s * Math.cos(phi);
      y = s * Math.sin(phi);
      z = u;
      // Angular acceptance: |Y|^2 for the shape.
      const w = kind === "S" ? 1 : kind === "P" ? y * y : (3 * z * z - 1) ** 2 / 4;
      if (Math.random() < w) break;
    }
    out[i * 3] = x * r;
    out[i * 3 + 1] = y * r;
    out[i * 3 + 2] = z * r;
  }
  return out;
}

function buildCloud(): Cloud {
  const group = new THREE.Group();
  group.position.set(-7.0, 3.2, 0);
  const count = Math.round(1500 * quality().particleScale + 300);
  const targets = { S: sampleOrbital("S", count), P: sampleOrbital("P", count), D: sampleOrbital("D", count) };
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(targets.S), 3));
  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ size: 0.09, color: 0x7a2fb5, transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false }),
  );
  group.add(points);
  // The nucleus and inner electrons, as shells, drawn far too large for the cloud around them.
  const nucleus = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), material("gold"));
  group.add(nucleus);
  for (const [r, o] of [[0.55, 0.16], [0.95, 0.1]] as const) {
    const shell = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color: 0x4338ca, transparent: true, opacity: o, depthWrite: false, toneMapped: false }));
    group.add(shell);
  }
  group.add(makeHalo(0x7a2fb5, 5.2, 0.16));
  const name = labelSprite("valence electron", { height: 0.36, color: "#4a4338" });
  name.position.set(0, -3.2, 0);
  group.add(name);
  return { group, points, targets, count };
}

class AtomView implements LiveView {
  private shape: "S" | "P" | "D" = "S";
  private mix = { S: 1, P: 0, D: 0 };
  private time = 0;

  constructor(
    private cloud: Cloud,
    private sp: Species,
  ) {}

  apply(input: LiveInput) {
    // The cloud takes the shape of the level the user is looking at: selected
    // states, or the level a hovered transition ends on.
    const selected = exploration.get().selected;
    let shape: "S" | "P" | "D" = "S";
    if (selected === "excited-state") shape = "P";
    else if (selected === "metastable-state") shape = "D";
    const hovered = input.hoveredTransition ? this.sp.transitions.find((t) => t.id === input.hoveredTransition) : undefined;
    if (hovered) {
      const to = this.sp.levels.find((l) => l.id === hovered.to);
      if (to?.column === "P") shape = "P";
      else if (to?.column === "D" || to?.column === "F") shape = "D";
    }
    this.shape = shape;
  }

  update(delta: number): boolean {
    this.time += delta;
    const reduce = !ambientMotionAllowed();
    const rate = reduce ? 40 : 3.2;
    let moving = false;
    for (const k of ["S", "P", "D"] as const) {
      const target = this.shape === k ? 1 : 0;
      const d = target - this.mix[k];
      if (Math.abs(d) > 0.002) {
        this.mix[k] += d * Math.min(1, rate * delta);
        moving = true;
      }
    }
    const pos = this.cloud.points.geometry.attributes.position as THREE.BufferAttribute;
    const t = this.cloud.targets;
    const wob = reduce ? 0 : 0.05;
    for (let i = 0; i < this.cloud.count; i += 1) {
      const k = i * 3;
      const jitter = Math.sin(this.time * 2 + i) * wob;
      pos.array[k] = (this.mix.S * t.S[k]! + this.mix.P * t.P[k]! + this.mix.D * t.D[k]!) * (1 + jitter);
      pos.array[k + 1] = (this.mix.S * t.S[k + 1]! + this.mix.P * t.P[k + 1]! + this.mix.D * t.D[k + 1]!) * (1 + jitter);
      pos.array[k + 2] = (this.mix.S * t.S[k + 2]! + this.mix.P * t.P[k + 2]! + this.mix.D * t.D[k + 2]!) * (1 + jitter);
    }
    pos.needsUpdate = true;
    return reduce && !moving;
  }

  dispose() {
    this.cloud.points.geometry.dispose();
    (this.cloud.points.material as THREE.Material).dispose();
  }
}

export type { Transition };
