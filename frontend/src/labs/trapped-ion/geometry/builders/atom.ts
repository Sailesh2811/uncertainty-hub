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

/**
 * The whole diagram's layout in one table: where each column stands, how the
 * ladder maps energy to height, how bars, labels and arrows are spaced, and
 * where the electron cloud and the footnotes sit.
 */
const LAYOUT = {
  column: { S: -1.8, P: 2.8, D: 7.2, F: 10.8, virtual: 2.8 } as Record<Level["column"], number>,
  /** Height of the P1/2 level; every other level is scaled against it. */
  pHeight: 6.4,
  /** The virtual level of a Raman transition stands this far above P1/2. */
  virtualLift: 1.0,
  /** Vertical step between drawn hyperfine sublevels. */
  subStep: 0.34,
  barWidth: 2.6,
  barThickness: 0.07,
  barDepth: 0.5,
  /** Gap between a bar and its labels. */
  labelGap: 0.12,
  /** Side offset between two arrows joining the same pair of levels. */
  arrowPairStep: 0.7,
  /** Where an arrow inside one level is drawn, beside the bars. */
  insideOffset: 1.9,
  arrowZ: 0.1,
  /** Wavelength labels: where along the arrow, how far to its right, and the step between two. */
  arrowLabelAt: 0.5,
  arrowLabelSide: 0.45,
  arrowLabelRow: 0.5,
  arrowLabelHeight: 0.36,
  /** Row for roles a species does not use, and for the footnote. */
  unusedY: -1.0,
  noteY: -1.1,
  /** Where along a decay curve its branching fraction is written, and how far below it. */
  decayLabelAt: 0.45,
  decayLabelDrop: 0.32,
  decayLabelOut: 0.9,
  cloud: new THREE.Vector3(-7.0, 3.2, 0),
};

/** Label inks, taken from the lab's materials so the palette lives in one place. */
const inkOf = (key: Parameters<typeof material>[0]) => `#${material(key).color.getHexString()}`;

function levelHeight(level: Level, sp: Species): number {
  const p = sp.levels.find((l) => l.id === "P1/2")!;
  if (level.virtual) return LAYOUT.pHeight + LAYOUT.virtualLift;
  return (level.energyCm / p.energyCm) * LAYOUT.pHeight;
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

  const ink = { strong: inkOf("anodised"), soft: inkOf("darkSteel") };
  for (const level of sp.levels) {
    const x = LAYOUT.column[level.column];
    const y = levelHeight(level, sp);
    const group = level.id === "P1/2" ? groups.P! : level.column === "S" ? groups.S! : level.column === "D" || level.column === "F" ? groups.D! : root;
    const subs = level.sublevels ?? [];
    const width = LAYOUT.barWidth;
    const bars = Math.max(subs.length, 1);
    for (let k = 0; k < bars; k += 1) {
      const by = y + k * LAYOUT.subStep;
      let bar: THREE.Object3D;
      if (level.virtual) {
        bar = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x - width / 2, by, 0), new THREE.Vector3(x + width / 2, by, 0)]),
          new THREE.LineDashedMaterial({ color: material("darkSteel").color, dashSize: 0.18, gapSize: 0.14, toneMapped: false }),
        );
        (bar as THREE.Line).computeLineDistances();
      } else {
        const mesh = slab({ width, height: LAYOUT.barThickness, depth: LAYOUT.barDepth, material: "darkSteel" });
        mesh.position.set(x, by, 0);
        bar = mesh;
      }
      group.add(bar);
      const sub = subs[k];
      if (sub) {
        spots.set(sub.id, { x, y: by });
        const text = labelSprite(sub.label, { height: 0.34, color: ink.soft, align: "right" });
        text.position.set(x - width / 2 - LAYOUT.labelGap, by, 0);
        group.add(text);
      }
    }
    const midY = y + ((bars - 1) * LAYOUT.subStep) / 2;
    spots.set(level.id, { x, y: midY });
    // The virtual level is named on its left: its right is where the repump arrow's label lands.
    const leftName = level.virtual === true;
    const name = labelSprite(level.label + (level.lifetime ? `  ${level.lifetime}` : ""), { height: 0.42, color: ink.strong, align: leftName ? "right" : "left" });
    name.position.set(leftName ? x - width / 2 - LAYOUT.labelGap : x + width / 2 + LAYOUT.labelGap, midY, 0);
    group.add(name);
    // Spare-level hit target so the whole level is easy to click.
    const hit = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, bars * LAYOUT.subStep + 0.5, 0.8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(x, midY, 0);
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
  /**
   * Wavelength labels, placed once every arrow is drawn: one per laser per
   * pair of levels (two arrows of the same light say it once), to the right
   * of the whole fan of arrows between those levels, stacked down a row each.
   */
  const labels = new Map<string, { key: string; text: string; color: string; group: THREE.Group }>();
  const fan = new Map<string, { maxX: number; midY: number }>();
  sp.transitions.forEach((t) => {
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
    const dx = (n - 0.5) * LAYOUT.arrowPairStep * (t.from === t.to ? 0 : 1);
    let p0 = new THREE.Vector3(from.x + dx, from.y, LAYOUT.arrowZ);
    let p1 = new THREE.Vector3(to.x + dx, to.y, LAYOUT.arrowZ);
    if (t.from === t.to) {
      // A transition inside one level: drawn beside the bars.
      p0 = new THREE.Vector3(from.x + LAYOUT.insideOffset, from.y, LAYOUT.arrowZ);
      p1 = new THREE.Vector3(to.x + LAYOUT.insideOffset, to.y, LAYOUT.arrowZ);
    }
    const rad = l.style === "ribbon" ? 0.2 : 0.075;
    // The beam is untagged: its group carries the transition's id, once.
    group.add(makeBeam({ id: `tr:${t.id}`, laser: t.laser, points: [p0, p1], radius: rad }));
    // Arrowhead.
    const dir = p1.clone().sub(p0).normalize();
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.4, 12), new THREE.MeshBasicMaterial({ color: l.color, toneMapped: false }));
    head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    head.position.copy(p1).addScaledVector(dir, -0.2);
    head.userData.beam = undefined;
    group.add(head);
    const labelKey = `${t.laser}|${key}`;
    if (!labels.has(labelKey)) labels.set(labelKey, { key, text: spectrumLabel(l), color: l.color, group });
    const span = fan.get(key) ?? { maxX: -Infinity, midY: p0.clone().lerp(p1, LAYOUT.arrowLabelAt).y };
    span.maxX = Math.max(span.maxX, p0.x, p1.x);
    fan.set(key, span);
  });
  const rows = new Map<string, number>();
  for (const label of labels.values()) {
    const span = fan.get(label.key)!;
    const k = rows.get(label.key) ?? 0;
    rows.set(label.key, k + 1);
    const text = labelSprite(label.text, { height: LAYOUT.arrowLabelHeight, color: label.color, align: "left" });
    text.position.set(span.maxX + LAYOUT.arrowLabelSide, span.midY - k * LAYOUT.arrowLabelRow, LAYOUT.arrowZ + 0.1);
    label.group.add(text);
  }

  // Roles this species does not use still need something to select.
  for (const [id, text] of [
    ["raman-transition", "Not used in this species"],
    ["pumping-transition", "Not used in this species"],
    ["qubit-transition", "Not used in this species"],
  ] as const) {
    const g = comps.get(id)!;
    if (g.children.length === 0) {
      const marker = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), material("ceramic"));
      marker.position.set(LAYOUT.column.S, LAYOUT.unusedY, 0);
      const label = labelSprite(text, { height: 0.36, color: ink.soft, align: "left" });
      label.position.set(LAYOUT.column.S + 0.45, LAYOUT.unusedY, 0);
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
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 24, 0.022, 5, false),
      new THREE.MeshBasicMaterial({ color: material("darkSteel").color, transparent: true, opacity: 0.7, toneMapped: false }),
    );
    decays.add(tube);
    const text = labelSprite(`${(b.fraction * 100).toFixed(1)} %`, { height: 0.32, color: ink.soft });
    // Below the curve (above it, the P to D label lands on the P level's
    // name), and on the outer side of a leftward decay, away from the arrows.
    const outward = c.x < a.x ? -LAYOUT.decayLabelOut : 0;
    text.position.copy(curve.getPoint(LAYOUT.decayLabelAt)).add(new THREE.Vector3(outward, -LAYOUT.decayLabelDrop, 0));
    decays.add(text);
  }
  root.add(decays);

  const note = labelSprite("Hyperfine sublevels are spaced for readability, not to scale", { height: 0.36, color: ink.soft });
  note.position.set(LAYOUT.column.P, LAYOUT.noteY, 0);
  root.add(note);

  // ---------------------------------------------------------- electron cloud
  const cloud = buildCloud(laser(sp.cooling.laser).color, ink.soft);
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

function buildCloud(colour: THREE.ColorRepresentation, ink: string): Cloud {
  const group = new THREE.Group();
  group.name = "electron-cloud";
  group.position.copy(LAYOUT.cloud);
  const count = Math.round(1500 * quality().particleScale + 300);
  const targets = { S: sampleOrbital("S", count), P: sampleOrbital("P", count), D: sampleOrbital("D", count) };
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(targets.S), 3));
  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ size: 0.09, color: colour, transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false }),
  );
  group.add(points);
  // The nucleus and inner electrons, as shells, drawn far too large for the cloud around them.
  const nucleus = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), material("gold"));
  group.add(nucleus);
  for (const [r, o] of [[0.55, 0.16], [0.95, 0.1]] as const) {
    const shell = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: o, depthWrite: false, toneMapped: false }));
    group.add(shell);
  }
  group.add(makeHalo(colour, 5.2, 0.16));
  const name = labelSprite("valence electron", { height: 0.36, color: ink });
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
