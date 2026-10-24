import * as THREE from "three";
import { tagPart } from "@lab-na/engine/PartRegistry";
import { SPECIES, transitionComponent, type AtomSpecies, type Level } from "@lab-na/data/atoms";
import { laser, spectrumLabel } from "@lab-na/data/lasers";
import { quality } from "@lab-na/systems/quality";
import { ambientMotionAllowed } from "@lab-na/systems/motion";
import { material } from "@lab-na/geometry/materials";
import { slab, labelSprite } from "@lab-na/geometry/primitives";
import { makeBeam } from "@lab-na/geometry/beams";
import { makeHalo } from "@lab-na/geometry/glow";
import { categoryColor } from "@lab-na/data/categories";
import { orbitRadius, groundOrbitRadius } from "@lab-na/physics/rydberg";
import { exploration } from "../../systems/ExplorationStore";
import { sim } from "../../systems/SimulationStore";
import type { LiveInput, LiveView } from "../../engine/LiveView";

/**
 * One atom: an electron cloud on the left and, to its right, the energy levels
 * the lasers connect, drawn from the species data.
 *
 * The ladder is a diagram, not a scale drawing: heights follow the level
 * energies (squeezed so the largest ordinary gap is the optical one), the
 * Rydberg level sits on a broken axis near the top because it lies within a few
 * wavenumbers of the ionization limit, and hyperfine sublevels are spaced
 * evenly and drawn far larger than their real splitting, which is a thousand
 * times smaller than the gaps between levels. Each transition is a beam in its
 * own colour and style, so the 3D scene and the level diagram panel are the
 * same picture. Hovering a transition in the panel lights the beam here.
 */

export function ATOM_HOME() {
  return { position: new THREE.Vector3(1.4, 5.6, 33), target: new THREE.Vector3(1.4, 5.0, 0) };
}

/**
 * The level diagram's columns, in one table: where each kind of level stands,
 * which component it selects as, and the order kinds stack in. The Rydberg
 * level and the virtual intermediate of a two-photon ladder are placed by
 * `layout()` rather than by stacking, so their order is never used.
 */
const COLUMNS: Record<Level["column"], { x: number; part: "qubit-states" | "excited-states" | "rydberg-state"; order: number }> = {
  S: { x: -2.2, part: "qubit-states", order: 0 },
  P: { x: 2.6, part: "excited-states", order: 1 },
  metastable: { x: 7.0, part: "excited-states", order: 2 },
  intermediate: { x: 7.0, part: "excited-states", order: 3 },
  rydberg: { x: 11.6, part: "rydberg-state", order: 4 },
  virtual: { x: 2.6, part: "rydberg-state", order: 5 },
};
const SUB_STEP = 0.34;
const INK = categoryColor("support");

/**
 * Levels are placed by kind, not by energy: the fine-structure doublet of an
 * alkali is a few hundred wavenumbers apart and would overlap on any readable
 * scale. Each level stacks above the one below it in order of energy, with a
 * wider gap between kinds, and the Rydberg level sits at the top on a broken
 * axis.
 */
function layout(sp: AtomSpecies) {
  const ordinary = sp.levels.filter((l) => l.column !== "rydberg" && l.column !== "virtual");
  const sorted = [...ordinary].sort((p, q) => COLUMNS[p.column].order - COLUMNS[q.column].order || p.energyCm - q.energyCm);
  const ys = new Map<string, number>();
  let y = 0;
  let prev: Level | null = null;
  for (const level of sorted) {
    if (prev) {
      const prevTop = (ys.get(prev.id) ?? 0) + (Math.max(prev.sublevels?.length ?? 1, 1) - 1) * SUB_STEP;
      y = prevTop + (prev.column === level.column ? 1.5 : 2.3);
    }
    ys.set(level.id, y);
    prev = level;
  }
  const top = Math.max(...[...ys.entries()].map(([id, v]) => v + ((sp.levels.find((l) => l.id === id)?.sublevels?.length ?? 1) - 1) * SUB_STEP));
  const rydbergY = top + 2.8;
  const anchor = [...ordinary].filter((l) => l.column === "P").sort((a, b) => b.energyCm - a.energyCm)[0] ?? ordinary[0]!;
  const levelY = (level: Level): number => {
    if (level.column === "rydberg") return rydbergY;
    if (level.column === "virtual") return (ys.get(anchor.id) ?? 0) - 0.75;
    return ys.get(level.id) ?? 0;
  };
  return { y: levelY, rydbergY };
}

type Spot = { x: number; y: number };

export function buildAtom(): THREE.Group {
  const sp = SPECIES[sim.get().atom];
  const root = new THREE.Group();
  tagPart(root, "atom-model", true);
  const { y: levelY, rydbergY } = layout(sp);

  // ----------------------------------------------------------------- levels
  const groups: Record<string, THREE.Group> = {
    "qubit-states": new THREE.Group(),
    "excited-states": new THREE.Group(),
    "rydberg-state": new THREE.Group(),
  };
  for (const [id, g] of Object.entries(groups)) tagPart(g, id, true);
  const spots = new Map<string, Spot>();

  for (const level of sp.levels) {
    const x = COLUMNS[level.column].x;
    const y = levelY(level);
    const group = groups[COLUMNS[level.column].part]!;
    const subs = level.sublevels ?? [];
    const width = 2.6;
    const bars = Math.max(subs.length, 1);
    for (let k = 0; k < bars; k += 1) {
      const by = y + k * SUB_STEP;
      let bar: THREE.Object3D;
      if (level.virtual) {
        bar = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x - width / 2, by, 0), new THREE.Vector3(x + width / 2, by, 0)]),
          new THREE.LineDashedMaterial({ color: INK, dashSize: 0.18, gapSize: 0.14, toneMapped: false }),
        );
        (bar as THREE.Line).computeLineDistances();
      } else {
        const mesh = slab({ width, height: 0.07, depth: 0.5, material: level.column === "rydberg" ? "gold" : "darkSteel" });
        mesh.position.set(x, by, 0);
        bar = mesh;
      }
      group.add(bar);
      const sub = subs[k];
      if (sub) {
        spots.set(sub.id, { x, y: by });
        const text = labelSprite(sub.label, { height: 0.34, color: INK, align: "right" });
        text.position.set(x - width / 2 - 0.12, by, 0);
        group.add(text);
      }
    }
    spots.set(level.id, { x, y: y + ((bars - 1) * SUB_STEP) / 2 });
    const name = labelSprite(level.label + (level.lifetime ? `  ${level.lifetime}` : ""), { height: 0.42, align: "left" });
    name.position.set(x + width / 2 + 0.12, y + ((bars - 1) * SUB_STEP) / 2, 0);
    group.add(name);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, bars * SUB_STEP + 0.5, 0.8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(x, y + ((bars - 1) * SUB_STEP) / 2, 0);
    group.add(hit);
  }
  // Axis break marks under the Rydberg level.
  for (const dy of [-0.55, -0.7]) {
    const brk = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(COLUMNS.rydberg.x - 0.5, rydbergY + dy - 0.1, 0), new THREE.Vector3(COLUMNS.rydberg.x - 0.2, rydbergY + dy + 0.1, 0)]),
      new THREE.LineBasicMaterial({ color: INK, toneMapped: false }),
    );
    groups["rydberg-state"]!.add(brk);
  }
  root.add(groups["qubit-states"]!, groups["excited-states"]!, groups["rydberg-state"]!);

  // ------------------------------------------------------------ transitions
  const IDS = ["cooling-transition", "repump-transition", "d1-transition", "pumping-transition", "qubit-transition", "raman-transition", "rydberg-transition"];
  const comps = new Map<string, THREE.Group>();
  for (const id of IDS) {
    const g = new THREE.Group();
    tagPart(g, id, true);
    comps.set(id, g);
    root.add(g);
  }
  const offsetByLevel = new Map<string, number>();
  const drawn = new Set<string>();
  sp.transitions.forEach((t, index) => {
    // Imaging and push-out use the cooling line, so they share its arrow.
    const sig = `${t.from}|${t.fromSub}|${t.to}|${t.toSub}`;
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
    // The arrow is untagged: its group carries the transition's id, once.
    group.add(makeBeam({ id: `tr:${t.id}`, laser: t.laser, points: [p0, p1], radius: rad }));
    const dir = p1.clone().sub(p0).normalize();
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.4, 12), new THREE.MeshBasicMaterial({ color: l.color, toneMapped: false }));
    head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    head.position.copy(p1).addScaledVector(dir, -0.2);
    head.userData.beam = undefined;
    group.add(head);
    const text = labelSprite(spectrumLabel(l), { height: 0.36, color: l.color });
    text.position.copy(p0.clone().lerp(p1, 0.78)).add(new THREE.Vector3(0.75 + (index % 3) * 0.5, (index % 2) * 0.35 - 0.1, 0.1));
    group.add(text);
  });
  // Roles this species does not use still need something to select.
  let unused = 0;
  for (const id of IDS) {
    const g = comps.get(id)!;
    if (g.children.length === 0) {
      const marker = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.6, toneMapped: false }));
      const slot = unused;
      unused += 1;
      marker.position.set(COLUMNS.S.x, -1.3 - slot * 0.55, 0);
      const label = labelSprite("Not used in this species", { height: 0.36, color: INK, align: "left" });
      label.position.set(COLUMNS.S.x + 0.4, -1.3 - slot * 0.55, 0);
      g.add(marker, label);
    }
  }

  const note = labelSprite("Hyperfine sublevels are spaced for readability. The Rydberg level is on a broken axis.", { height: 0.36, color: INK });
  note.position.set(3.8, -1.3 - Math.max(unused, 1) * 0.55 - 0.5, 0);
  root.add(note);

  // ---------------------------------------------------------- electron cloud
  const cloud = buildCloud(sp);
  root.add(cloud.group);
  root.userData.live = new AtomView(cloud, sp);
  return root;
}

// -------------------------------------------------------------------- cloud

type Shape = "S" | "P" | "R";
type Cloud = { group: THREE.Group; points: THREE.Points; targets: Record<Shape, Float32Array>; count: number; halo: THREE.Sprite; ratio: THREE.Group };

function sampleOrbital(kind: Shape, count: number): Float32Array {
  const out = new Float32Array(count * 3);
  let s = kind === "S" ? 11 : kind === "P" ? 23 : 37;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < count; i += 1) {
    if (kind === "R") {
      // A large, thin shell: the Rydberg electron far from the core.
      const u = rnd() * 2 - 1;
      const phi = rnd() * Math.PI * 2;
      const q = Math.sqrt(1 - u * u);
      const r = 3.1 + (rnd() - 0.5) * 0.35;
      out[i * 3] = q * Math.cos(phi) * r;
      out[i * 3 + 1] = q * Math.sin(phi) * r;
      out[i * 3 + 2] = u * r;
      continue;
    }
    const r = (kind === "S" ? 0.8 : 1.1) * (-Math.log(1 - rnd() * 0.97) * (kind === "S" ? 1.0 : 0.85) + 0.2);
    let x: number, y: number, z: number;
    for (;;) {
      const u = rnd() * 2 - 1;
      const phi = rnd() * Math.PI * 2;
      const q = Math.sqrt(1 - u * u);
      x = q * Math.cos(phi);
      y = q * Math.sin(phi);
      z = u;
      const w = kind === "S" ? 1 : y * y;
      if (rnd() < w) break;
    }
    out[i * 3] = x * r;
    out[i * 3 + 1] = y * r;
    out[i * 3 + 2] = z * r;
  }
  return out;
}

function buildCloud(sp: AtomSpecies): Cloud {
  const group = new THREE.Group();
  group.position.set(-7.0, 4.4, 0);
  const count = Math.round(1500 * quality().particleScale + 300);
  const targets = { S: sampleOrbital("S", count), P: sampleOrbital("P", count), R: sampleOrbital("R", count) };
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(targets.S), 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ size: 0.09, color: categoryColor("atom"), transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false }));
  group.add(points);
  // The nucleus and inner electrons, as shells, drawn far too large for the cloud around them.
  const nucleus = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), material("gold"));
  group.add(nucleus);
  for (const [r, o] of [[0.55, 0.16], [0.95, 0.1]] as const) {
    const shell = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color: laser("ryd-420").color, transparent: true, opacity: o, depthWrite: false, toneMapped: false }));
    group.add(shell);
  }
  const halo = makeHalo(categoryColor("atom"), 5.2, 0.16);
  group.add(halo);
  const name = labelSprite(`valence electron of ${sp.symbol}`, { height: 0.36, color: INK });
  name.position.set(0, -4.4, 0);
  group.add(name);

  // Size comparison on a log scale: ground-state orbit against the Rydberg orbit.
  const ratio = new THREE.Group();
  const a = groundOrbitRadius(sp.id);
  const b = orbitRadius(sp.id, sp.rydberg.n);
  const logR = (r: number) => 0.6 + (Math.log10(r / a) / Math.log10(b / a)) * 1.6;
  for (const [r, label, color] of [
    [a, `ground orbit ${(a * 1e9).toFixed(2)} nm`, categoryColor("atom")],
    [b, `${sp.rydberg.state.replace("1/2", "")} orbit ${(b * 1e6).toFixed(2)} µm, ${Math.round(b / a)} times larger`, laser("ryd-480").color],
  ] as const) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(logR(r), 0.025, 6, 64), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
    ring.userData.shared = false;
    ring.position.y = -7.3;
    ratio.add(ring);
    const text = labelSprite(label, { height: 0.34, color: INK, align: "left" });
    text.position.set(2.6, -6.4 - (r === a ? 0 : 0.7), 0);
    ratio.add(text);
  }
  const ratioTitle = labelSprite("sizes on a log scale", { height: 0.34, color: INK });
  ratioTitle.position.set(0, -9.4, 0);
  ratio.add(ratioTitle);
  group.add(ratio);
  return { group, points, targets, count, halo, ratio };
}

class AtomView implements LiveView {
  private shape: Shape = "S";
  private mix: Record<Shape, number> = { S: 1, P: 0, R: 0 };
  private time = 0;

  constructor(
    private cloud: Cloud,
    private sp: AtomSpecies,
  ) {}

  apply(input: LiveInput) {
    // The cloud takes the shape of the level the user is looking at: selected
    // states, or the level a hovered transition ends on.
    const selected = exploration.get().selected;
    let shape: Shape = "S";
    if (selected === "excited-states") shape = "P";
    else if (selected === "rydberg-state") shape = "R";
    const hovered = input.hoveredTransition ? this.sp.transitions.find((t) => t.id === input.hoveredTransition) : undefined;
    if (hovered) {
      const to = this.sp.levels.find((l) => l.id === hovered.to);
      if (to?.column === "P" || to?.column === "metastable" || to?.column === "intermediate") shape = "P";
      else if (to?.column === "rydberg") shape = "R";
    }
    this.shape = shape;
  }

  update(delta: number): boolean {
    this.time += delta;
    const reduce = !ambientMotionAllowed();
    const rate = reduce ? 40 : 3.2;
    let moving = false;
    for (const k of ["S", "P", "R"] as const) {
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
      for (let c = 0; c < 3; c += 1) {
        pos.array[k + c] = (this.mix.S * t.S[k + c]! + this.mix.P * t.P[k + c]! + this.mix.R * t.R[k + c]!) * (1 + jitter);
      }
    }
    pos.needsUpdate = true;
    return reduce && !moving;
  }

  dispose() {
    this.cloud.points.geometry.dispose();
    (this.cloud.points.material as THREE.Material).dispose();
  }
}
