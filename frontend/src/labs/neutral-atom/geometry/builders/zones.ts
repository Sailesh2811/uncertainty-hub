import * as THREE from "three";
import { tagPart } from "@lab-na/engine/PartRegistry";
import { glowMaterial } from "@lab-na/geometry/materials";
import { labelSprite } from "@lab-na/geometry/primitives";
import { makeBeam } from "@lab-na/geometry/beams";
import { ambientMotionAllowed } from "@lab-na/systems/motion";
import { entanglingZone, type ZonedEvent } from "@lab-na/physics/schedule";
import { blockadeRadius, c6OverHbar } from "@lab-na/physics/rydberg";
import { TWO_PI } from "@lab-na/physics/constants";
import { DEFAULT_ATOM, RYDBERG } from "@lab-na/config/defaults";
import { laser } from "@lab-na/data/lasers";
import { categoryColor } from "@lab-na/data/categories";
import { ZONES, ZONES_UNIT } from "../specs/inner.spec";
import type { LiveInput, LiveView } from "../../engine/LiveView";
import { atomMaterial, atomQuad } from "../shaders/atom";
import { shellMaterial } from "../shaders/rydberg";

/**
 * The zoned machine, a layout diagram at the array's scale, four
 * micrometres per unit (`ZONES_UNIT`).
 *
 * The picture and the compiler share their numbers. The storage pitch and the
 * gap between zones are `CIRCUIT.zones`; the entangling zone's slot pitch is
 * `entanglingZone()` from `physics/schedule`, the same call the circuit run
 * makes, fed by the blockade radius and pair spacing the simulation derives
 * (`physics/rydberg`), so moving the Rabi frequency or the pair spacing moves
 * the slots and the blockade spheres here. The zone holds tens of slots across
 * its width; the first few are drawn and the label gives the count.
 *
 * Storage atoms rest on a grid on the left. For a gate the atoms of a pair are
 * carried into a slot, where a global Rydberg beam crosses every slot at once.
 * The readout zone on the right is lit by imaging light. The circuit panel
 * plays a compiled schedule here and the atoms follow it.
 */

export function ZONES_HOME() {
  return { position: new THREE.Vector3(-2.5, 25, 26), target: new THREE.Vector3(-3.5, 0, -2.5) };
}

const MAX_ATOMS = 40;
const SLOTS = ZONES.slotsShown;
const STORAGE_W = (ZONES.storageCols - 1) * ZONES.storageSpacing;
const READOUT_W = (ZONES.readoutCols - 1) * ZONES.storageSpacing;
/** Margin round each zone's sites. */
const PAD = 1.0;

/** The blockade radius and pair spacing at the default settings, for the first build. */
function defaultGeometry() {
  const rb = blockadeRadius(c6OverHbar(DEFAULT_ATOM, RYDBERG.n), TWO_PI * RYDBERG.rabiHz);
  return { blockadeM: rb, pairM: RYDBERG.gatePairSpacingM };
}

/** Everything that moves when the blockade radius or the pair spacing changes, in scene units. */
type Layout = {
  pitch: number;
  pair: number;
  blockade: number;
  slots: number;
  /** Half width of the entangling zone along x. */
  half: number;
  storageX0: number;
  readoutX0: number;
};

function layoutFor(blockadeM: number, pairM: number): Layout {
  const ez = entanglingZone({ blockadeRadius: blockadeM, pairSpacing: pairM });
  const pair = pairM / ZONES_UNIT;
  const blockade = blockadeM / ZONES_UNIT;
  const half = pair / 2 + PAD;
  return {
    pitch: ez.slotPitch / ZONES_UNIT,
    pair,
    blockade,
    slots: ez.slots,
    half,
    storageX0: -half - ZONES.gap - PAD - STORAGE_W,
    readoutX0: half + ZONES.gap + PAD,
  };
}

const slotZ = (L: Layout, k: number) => (k - (SLOTS - 1) / 2) * L.pitch;

function storageSite(L: Layout, i: number) {
  const c = i % ZONES.storageCols;
  const r = Math.floor(i / ZONES.storageCols);
  return new THREE.Vector3(L.storageX0 + c * ZONES.storageSpacing, 0, (r - (ZONES.storageRows - 1) / 2) * ZONES.storageSpacing);
}

function readoutSite(L: Layout, i: number) {
  const c = i % ZONES.readoutCols;
  const r = Math.floor(i / ZONES.readoutCols);
  return new THREE.Vector3(L.readoutX0 + c * ZONES.storageSpacing, 0, (r - (ZONES.readoutRows - 1) / 2) * ZONES.storageSpacing);
}

/** A flat zone with its outline, sized later by scale. */
function zonePlate(color: string, opacity: number) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMaterial(color, opacity));
  (m.material as THREE.MeshBasicMaterial).side = THREE.DoubleSide;
  m.rotation.x = -Math.PI / 2;
  const edgeMat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.8, toneMapped: false });
  edgeMat.userData.shared = false;
  const edge = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, 0, -0.5), new THREE.Vector3(0.5, 0, 0.5), new THREE.Vector3(-0.5, 0, 0.5)]),
    edgeMat,
  );
  return { plate: m, edge };
}

function placeZone(z: { plate: THREE.Mesh; edge: THREE.LineLoop }, x0: number, x1: number, z0: number, z1: number) {
  z.plate.scale.set(x1 - x0, z1 - z0, 1);
  z.plate.position.set((x0 + x1) / 2, -0.05, (z0 + z1) / 2);
  z.edge.scale.set(x1 - x0, 1, z1 - z0);
  z.edge.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
}

export function buildZones(): THREE.Group {
  const root = new THREE.Group();
  tagPart(root, "zoned-array", true);
  const d = defaultGeometry();
  const L = layoutFor(d.blockadeM, d.pairM);

  const storageColor = categoryColor("atom");
  const entangleColor = categoryColor("rf");
  const readoutColor = categoryColor("detection");
  const dotGeo = new THREE.SphereGeometry(0.06, 6, 4);

  // ---- storage
  const storage = new THREE.Group();
  tagPart(storage, "storage-zone", true);
  const storageZone = zonePlate(storageColor, 0.07);
  storage.add(storageZone.plate, storageZone.edge);
  const sLabel = labelSprite(`Storage zone, ${fmt(ZONES.storageSpacing * ZONES_UNIT)} pitch`, { height: 0.55, color: storageColor, align: "right" });
  storage.add(sLabel);
  const dotMat = glowMaterial(categoryColor("support"));
  const storageCount = ZONES.storageCols * ZONES.storageRows;
  const dots = new THREE.InstancedMesh(dotGeo, dotMat, storageCount);
  storage.add(dots);
  root.add(storage);

  // ---- entangling
  const entangling = new THREE.Group();
  tagPart(entangling, "entangling-zone", true);
  const entZone = zonePlate(entangleColor, 0.08);
  entangling.add(entZone.plate, entZone.edge);
  const slotMat = glowMaterial(entangleColor, 0.6);
  const slotDots = new THREE.InstancedMesh(dotGeo, slotMat, SLOTS * 2);
  entangling.add(slotDots);
  const eLabel = new THREE.Group();
  entangling.add(eLabel);
  root.add(entangling);

  // ---- readout
  const readout = new THREE.Group();
  tagPart(readout, "readout-zone", true);
  const readZone = zonePlate(readoutColor, 0.08);
  readout.add(readZone.plate, readZone.edge);
  const rLabel = labelSprite("Readout zone", { height: 0.55, color: readoutColor });
  readout.add(rLabel);
  root.add(readout);

  // ---- transport lanes between the zones, one per storage row
  const lanes = new THREE.Group();
  tagPart(lanes, "transport-lanes", true);
  const laneMat = new THREE.LineDashedMaterial({ color: laser("rf-aod").color, dashSize: 0.3, gapSize: 0.22, toneMapped: false, transparent: true, opacity: 0.7 });
  laneMat.userData.shared = false;
  const laneLines: THREE.Line[] = [];
  for (let r = 0; r < ZONES.storageRows; r += 1) {
    const line = new THREE.Line(new THREE.BufferGeometry(), laneMat);
    laneLines.push(line);
    lanes.add(line);
  }
  const aodNote = labelSprite(`AOD moves across ${fmt(ZONES.gap * ZONES_UNIT)} gaps`, { height: 0.42, color: laser("rf-aod").color });
  lanes.add(aodNote);
  root.add(lanes);

  // ---- the global Rydberg beams: two counter-propagating beams along z through every slot.
  // Untagged; the group carries the id. Built over the default span and stretched along z.
  const rydberg = new THREE.Group();
  tagPart(rydberg, "global-rydberg-beam", true);
  const span0 = (SLOTS - 1) * L.pitch / 2 + L.pitch;
  const lower = makeBeam({ id: "ryd-lower", laser: "ryd-780", points: [new THREE.Vector3(-0.1, 0.3, -span0), new THREE.Vector3(-0.1, 0.3, span0)], radius: 0.3, level: 0.55 });
  const upper = makeBeam({ id: "ryd-upper", laser: "ryd-480", points: [new THREE.Vector3(0.1, 0.45, span0), new THREE.Vector3(0.1, 0.45, -span0)], radius: 0.3, level: 0.55 });
  rydberg.add(lower, upper);
  root.add(rydberg);

  // ---- imaging light on the readout zone, untagged inside its group
  const imaging = new THREE.Group();
  tagPart(imaging, "readout-light", true);
  const imageA = makeBeam({ id: "image-a", laser: "image-780", points: [new THREE.Vector3(-4, 0.3, -6), new THREE.Vector3(4, 0.3, 6)], radius: 0.2, level: 0.4 });
  const imageB = makeBeam({ id: "image-b", laser: "image-780", points: [new THREE.Vector3(-4, 0.3, 6), new THREE.Vector3(4, 0.3, -6)], radius: 0.2, level: 0.4 });
  imaging.add(imageA, imageB);
  root.add(imaging);

  // ---- the timeline panel, standing behind the zones
  const timeline = new THREE.Group();
  tagPart(timeline, "circuit-timeline", true);
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 128;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const panelMat = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, transparent: true });
  panelMat.userData.shared = false;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(24, 3), panelMat);
  timeline.add(panel);
  root.add(timeline);

  // ---- atoms: one instanced mesh, plus blockade spheres for the pairs
  const quad = atomQuad();
  const bright = new THREE.InstancedBufferAttribute(new Float32Array(MAX_ATOMS), 1);
  const ryd = new THREE.InstancedBufferAttribute(new Float32Array(MAX_ATOMS), 1);
  const flag = new THREE.InstancedBufferAttribute(new Float32Array(MAX_ATOMS), 1);
  const seed = new THREE.InstancedBufferAttribute(new Float32Array(MAX_ATOMS), 1);
  for (let i = 0; i < MAX_ATOMS; i += 1) seed.array[i] = ((i * 2654435761) >>> 0) / 4294967296;
  quad.setAttribute("aBright", bright);
  quad.setAttribute("aRyd", ryd);
  quad.setAttribute("aFlag", flag);
  quad.setAttribute("aSeed", seed);
  const aMat = atomMaterial({ scale: 0.7 });
  const atoms = new THREE.InstancedMesh(quad, aMat, MAX_ATOMS);
  atoms.frustumCulled = false;
  atoms.renderOrder = 6;
  atoms.count = 0;
  root.add(atoms);

  const prob = new THREE.InstancedBufferAttribute(new Float32Array(SLOTS), 1);
  const bseed = new THREE.InstancedBufferAttribute(new Float32Array(SLOTS), 1);
  const geo = new THREE.SphereGeometry(1, 20, 14);
  geo.setAttribute("aProb", prob);
  geo.setAttribute("aSeed", bseed);
  const bMat = shellMaterial(laser("ryd-480").color, 0.05, 0.5);
  const blockades = new THREE.InstancedMesh(geo, bMat, SLOTS);
  blockades.frustumCulled = false;
  blockades.count = 0;
  blockades.renderOrder = 4;
  root.add(blockades);

  const view = new ZonesView({
    atoms, aMat, bright, ryd, flag, blockades, prob, bseed, bMat, texture, canvas, slotMat, dotMat, dotGeo,
    storageZone, entZone, readZone, sLabel, eLabel, rLabel, dots, slotDots, laneLines, aodNote, rydberg: [lower, upper], span0, imaging: [imageA, imageB], panel,
  });
  view.relayout(L);
  root.userData.live = view;
  return root;
}

/** Micrometres, for labels. */
function fmt(m: number) {
  const um = m * 1e6;
  return `${um >= 10 ? um.toFixed(0) : um.toFixed(1)} µm`;
}

type Zone = { plate: THREE.Mesh; edge: THREE.LineLoop };
type Parts = {
  atoms: THREE.InstancedMesh;
  aMat: THREE.ShaderMaterial;
  bright: THREE.InstancedBufferAttribute;
  ryd: THREE.InstancedBufferAttribute;
  flag: THREE.InstancedBufferAttribute;
  blockades: THREE.InstancedMesh;
  prob: THREE.InstancedBufferAttribute;
  bseed: THREE.InstancedBufferAttribute;
  bMat: THREE.ShaderMaterial;
  texture: THREE.CanvasTexture;
  canvas: HTMLCanvasElement;
  slotMat: THREE.MeshBasicMaterial;
  dotMat: THREE.MeshBasicMaterial;
  dotGeo: THREE.BufferGeometry;
  storageZone: Zone;
  entZone: Zone;
  readZone: Zone;
  sLabel: THREE.Sprite;
  eLabel: THREE.Group;
  rLabel: THREE.Sprite;
  dots: THREE.InstancedMesh;
  slotDots: THREE.InstancedMesh;
  laneLines: THREE.Line[];
  aodNote: THREE.Sprite;
  rydberg: THREE.Mesh[];
  span0: number;
  imaging: THREE.Mesh[];
  panel: THREE.Mesh;
};

const EVENT_COLORS: Record<string, string> = {
  init: categoryColor("support"),
  global: laser("microwave").color,
  local: laser("raman-795").color,
  "virtual-z": categoryColor("classical"),
  "move-in": laser("tweezer-850").color,
  "move-out": laser("tweezer-850").color,
  cz: laser("ryd-480").color,
  ccz: laser("ryd-420").color,
  measure: categoryColor("detection"),
};

export class ZonesView implements LiveView {
  private time = 0;
  private qubits = 3;
  private cur: THREE.Vector3[] = [];
  private goal: THREE.Vector3[] = [];
  private rydberg: number[] = [];
  private pairs: number[][] = [];
  private active: LiveInput["state"]["active"] = null;
  private levels: Record<string, number> | null = null;
  private atomP: number[] = [];
  private layout!: Layout;
  private layoutKey = "";

  constructor(private parts: Parts) {
    this.drawTimeline(null, 0, -1);
  }

  /** Lays out every zone from the blockade radius and pair spacing. */
  relayout(L: Layout) {
    this.layout = L;
    const p = this.parts;
    const m = new THREE.Matrix4();
    const zMin = slotZ(L, 0) - L.pitch / 2;
    const zMax = slotZ(L, SLOTS - 1) + L.pitch / 2;
    const storageHalfZ = ((ZONES.storageRows - 1) * ZONES.storageSpacing) / 2 + PAD;
    const readHalfZ = ((ZONES.readoutRows - 1) * ZONES.storageSpacing) / 2 + PAD;

    placeZone(p.storageZone, L.storageX0 - PAD, L.storageX0 + STORAGE_W + PAD, -storageHalfZ, storageHalfZ);
    p.sLabel.position.set(L.storageX0 + STORAGE_W + PAD, 0.2, storageHalfZ + 0.9);
    for (let i = 0; i < ZONES.storageCols * ZONES.storageRows; i += 1) {
      const s = storageSite(L, i);
      p.dots.setMatrixAt(i, m.makeTranslation(s.x, -0.02, s.z));
    }
    p.dots.instanceMatrix.needsUpdate = true;

    placeZone(p.entZone, -L.half, L.half, zMin, zMax);
    for (let k = 0; k < SLOTS; k += 1) {
      for (const s of [-1, 1]) p.slotDots.setMatrixAt(k * 2 + (s > 0 ? 1 : 0), m.makeTranslation((s * L.pair) / 2, -0.02, slotZ(L, k)));
    }
    p.slotDots.instanceMatrix.needsUpdate = true;
    // The label carries numbers, so it is redrawn with them.
    for (const child of [...p.eLabel.children]) {
      p.eLabel.remove(child);
      const sprite = child as THREE.Sprite;
      sprite.material.map?.dispose();
      sprite.material.dispose();
    }
    const color = categoryColor("rf");
    const title = labelSprite("Entangling zone", { height: 0.55, color });
    title.position.set(0, 0.2, zMin - 1.6);
    const detail = labelSprite(`${L.slots} slots, ${fmt(L.pitch * ZONES_UNIT)} pitch, ${SLOTS} drawn; blockade radius ${fmt(L.blockade * ZONES_UNIT)}`, { height: 0.42, color });
    detail.position.set(0, 0.2, zMin - 0.9);
    p.eLabel.add(title, detail);

    placeZone(p.readZone, L.readoutX0 - PAD, L.readoutX0 + READOUT_W + PAD, -readHalfZ, readHalfZ);
    p.rLabel.position.set(L.readoutX0 + READOUT_W / 2, 0.2, readHalfZ + 0.9);
    for (const beam of p.imaging) beam.position.set(L.readoutX0 + READOUT_W / 2, 0, 0);

    p.laneLines.forEach((line, r) => {
      const z = (r - (ZONES.storageRows - 1) / 2) * ZONES.storageSpacing;
      line.geometry.dispose();
      line.geometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(L.storageX0 + STORAGE_W + PAD + 0.2, 0.01, z), new THREE.Vector3(L.readoutX0 - PAD - 0.2, 0.01, z)]);
      line.computeLineDistances();
    });
    p.aodNote.position.set(-(L.half + ZONES.gap / 2), 0.2, -storageHalfZ - 0.9);

    // The beams were built over the default span; stretch them along z to this one.
    const span = Math.max(-zMin, zMax) + L.pitch / 2;
    for (const beam of p.rydberg) beam.scale.z = span / p.span0;

    p.panel.position.set(0, 3.5, zMin - 3.5);
    for (let i = 0; i < this.cur.length; i += 1) this.goal[i]?.copy(storageSite(L, i));
  }

  /** Draws a compiled schedule on the timeline panel, with the running event highlighted. */
  setTimeline(events: ZonedEvent[] | null, running = -1) {
    const total = events && events.length ? Math.max(...events.map((e) => e.start + e.duration)) : 0;
    this.drawTimeline(events, total, running);
  }

  private drawTimeline(events: ZonedEvent[] | null, total: number, running: number) {
    const c = this.parts.canvas;
    const ctx = c.getContext("2d")!;
    const ink = categoryColor("support");
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = "rgba(253,250,244,0.92)";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = ink;
    ctx.strokeRect(1, 1, c.width - 2, c.height - 2);
    ctx.fillStyle = ink;
    ctx.font = "600 22px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText(events ? "Schedule: moves and gates share one timeline" : "Run a circuit in the Circuit tab to fill this timeline", 14, 30);
    if (events && total > 0) {
      // Event widths use a compressed scale so that 0.3 microsecond gates stay visible.
      const widths = events.map((e) => Math.max(0.5, Math.sqrt(Math.max(e.duration, 0) * 1e6)));
      const sum = widths.reduce((s, w) => s + w, 0);
      let x = 14;
      const span = c.width - 28;
      events.forEach((e, i) => {
        const w = Math.max(3, (widths[i]! / sum) * span);
        ctx.fillStyle = EVENT_COLORS[e.kind] ?? ink;
        ctx.globalAlpha = running === -1 || running === i ? 1 : 0.4;
        ctx.fillRect(x, 48, w - 1, 52);
        ctx.globalAlpha = 1;
        if (running === i) {
          ctx.strokeStyle = categoryColor("control");
          ctx.lineWidth = 3;
          ctx.strokeRect(x, 46, w - 1, 56);
          ctx.lineWidth = 1;
        }
        x += w;
      });
      ctx.fillStyle = ink;
      ctx.font = "500 18px ui-sans-serif, system-ui, sans-serif";
      ctx.fillText(`total ${total >= 1e-3 ? `${(total * 1e3).toFixed(2)} ms` : `${(total * 1e6).toFixed(0)} µs`}. Widths are compressed so short gates stay visible.`, 14, 122);
    }
    this.parts.texture.needsUpdate = true;
  }

  apply(input: LiveInput) {
    const { state, derived } = input;
    // The same zone geometry the circuit run compiles against.
    const key = `${derived.rydberg.blockadeRadiusM}|${state.rydberg.pairSpacingM}`;
    if (key !== this.layoutKey) {
      this.layoutKey = key;
      this.relayout(layoutFor(derived.rydberg.blockadeRadiusM, state.rydberg.pairSpacingM));
    }
    const nq = Math.min(state.circuit.qubits, 10);
    if (nq !== this.qubits || this.cur.length === 0) {
      this.qubits = nq;
      this.cur = Array.from({ length: Math.min(MAX_ATOMS, ZONES.storageCols * ZONES.storageRows) }, (_, i) => storageSite(this.layout, i));
      this.goal = this.cur.map((v) => v.clone());
    }
    this.active = state.active;
    this.atomP = state.atomP;
    this.assign();
    this.levels = this.beamsFor(state.active?.kind ?? null);
    this.write();
  }

  private beamsFor(kind: string | null): Record<string, number> | null {
    if (!kind) return null;
    const cz = kind === "cz" || kind === "ccz";
    return {
      "ryd-lower": cz ? 1.3 : 0.2,
      "ryd-upper": cz ? 1.3 : 0.2,
      "image-a": kind === "measure" ? 1.3 : 0.2,
      "image-b": kind === "measure" ? 1.3 : 0.2,
    };
  }

  /** Decides where each atom should be, from the running event. */
  private assign() {
    const L = this.layout;
    const kind = this.active?.kind ?? null;
    const groups = this.active?.groups ?? [];
    this.pairs = [];
    this.rydberg = this.cur.map(() => 0);
    for (let i = 0; i < this.goal.length; i += 1) this.goal[i]!.copy(storageSite(L, i));
    if (kind === "move-in" || kind === "cz" || kind === "ccz") {
      groups.forEach((group, k) => {
        const z = slotZ(L, k % SLOTS);
        group.forEach((q, j) => {
          // A pair sits one pair spacing apart; a triple on a line at the same spacing.
          const offset = group.length === 3 ? (j - 1) * L.pair : (j === 0 ? -1 : 1) * (L.pair / 2);
          this.goal[q]?.set(offset, 0, z);
          if (kind !== "move-in") this.rydberg[q] = 0.9;
        });
        if (kind !== "move-in") this.pairs.push([k]);
      });
    } else if (kind === "measure") {
      (this.active?.qubits ?? []).forEach((q, j) => this.goal[q]?.copy(readoutSite(L, j)));
    }
  }

  private write() {
    const L = this.layout;
    const { atoms, bright, ryd, flag, blockades, prob, bseed } = this.parts;
    const n = Math.min(this.cur.length, MAX_ATOMS);
    const m = new THREE.Matrix4();
    for (let i = 0; i < n; i += 1) {
      m.makeTranslation(this.cur[i]!.x, this.cur[i]!.y, this.cur[i]!.z);
      atoms.setMatrixAt(i, m);
      const isQubit = i < this.qubits;
      bright.array[i] = isQubit ? (this.atomP[i] ?? 1) : 0.45;
      ryd.array[i] = this.rydberg[i] ?? 0;
      flag.array[i] = this.active?.qubits.includes(i) ? 2 : 0;
    }
    atoms.count = n;
    atoms.instanceMatrix.needsUpdate = true;
    bright.needsUpdate = true;
    ryd.needsUpdate = true;
    flag.needsUpdate = true;
    // A sphere of the blockade radius round each slot being excited: the other
    // atom of the pair is inside it, the atoms of the next slot are not.
    const slots = this.pairs.map((p) => p[0]!);
    const r = L.blockade;
    slots.forEach((k, j) => {
      m.compose(new THREE.Vector3(0, 0, slotZ(L, k % SLOTS)), new THREE.Quaternion(), new THREE.Vector3(r, r, r));
      blockades.setMatrixAt(j, m);
      prob.array[j] = 0.8;
      bseed.array[j] = j / SLOTS;
    });
    blockades.count = Math.min(slots.length, SLOTS);
    blockades.instanceMatrix.needsUpdate = true;
    prob.needsUpdate = true;
    bseed.needsUpdate = true;
  }

  beamLevels() {
    return this.levels;
  }

  update(delta: number): boolean {
    this.time += delta;
    this.parts.aMat.uniforms.uTime!.value = this.time;
    this.parts.bMat.uniforms.uTime!.value = this.time;
    let moving = false;
    const k = ambientMotionAllowed() ? 1 - Math.exp(-delta * 4.5) : 1;
    for (let i = 0; i < this.cur.length; i += 1) {
      const d = this.goal[i]!.distanceTo(this.cur[i]!);
      if (d > 0.002) {
        this.cur[i]!.lerp(this.goal[i]!, k);
        moving = true;
      }
    }
    if (moving) this.write();
    return !moving && !ambientMotionAllowed();
  }

  dispose() {
    const p = this.parts;
    p.atoms.geometry.dispose();
    p.aMat.dispose();
    p.blockades.geometry.dispose();
    p.bMat.dispose();
    p.texture.dispose();
    p.slotMat.dispose();
    p.dotMat.dispose();
    p.dotGeo.dispose();
    for (const line of p.laneLines) line.geometry.dispose();
  }
}
