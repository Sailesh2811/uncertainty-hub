import * as THREE from "three";
import { tagPart } from "@lab-na/engine/PartRegistry";
import { labelSprite } from "@lab-na/geometry/primitives";
import { makeBeam } from "@lab-na/geometry/beams";
import { ambientMotionAllowed } from "@lab-na/systems/motion";
import type { ZonedEvent } from "@lab-na/physics/schedule";
import type { LiveInput, LiveView } from "../../engine/LiveView";
import { atomMaterial, atomQuad } from "../shaders/atom";
import { shellMaterial } from "../shaders/rydberg";

/**
 * The zoned machine, drawn as a schematic. One scene unit is about three
 * micrometers in the entangling zone, but the zones themselves are not drawn
 * to scale: in a real machine they are tens to hundreds of micrometers
 * apart, and they are pulled together here so all three fit on screen.
 *
 * Storage atoms rest on a wide grid on the left. For a gate, atoms of a pair
 * are carried into a slot of the entangling zone in the middle, where a
 * global Rydberg beam crosses all the slots at once; slots are spaced by the
 * blockade radius plus the pair spacing so neighbouring pairs do not interact.
 * The readout zone on the right is lit by imaging light. The circuit panel
 * plays a compiled schedule here and the atoms follow it.
 */

export function ZONES_HOME() {
  return { position: new THREE.Vector3(0, 19, 37), target: new THREE.Vector3(0, 1.5, -1) };
}

const STORAGE = { x0: -17, x1: -6, z0: -7, z1: 7, cols: 5, rows: 4, pitch: 2.4 };
const ENTANGLE = { x: 0.5, slots: 6, pitch: 3.45, pair: 0.9 };
const READOUT = { x0: 9, x1: 17, z0: -5.5, z1: 5.5 };
const SLOTS_Z = (k: number) => (k - (ENTANGLE.slots - 1) / 2) * ENTANGLE.pitch;
const BLOCKADE_R = 2.3;
const MAX_ATOMS = 40;

const storageSite = (i: number) => {
  const c = i % STORAGE.cols;
  const r = Math.floor(i / STORAGE.cols);
  return new THREE.Vector3(STORAGE.x0 + 1.4 + c * STORAGE.pitch, 0, STORAGE.z0 + 1.4 + r * STORAGE.pitch * 1.28);
};

const readoutSite = (i: number) => {
  const c = i % 3;
  const r = Math.floor(i / 3);
  return new THREE.Vector3(READOUT.x0 + 1.8 + c * 2.4, 0, READOUT.z0 + 1.3 + r * 2.1);
};

export function buildZones(): THREE.Group {
  const root = new THREE.Group();
  tagPart(root, "zoned-array", true);

  const plane = (x0: number, x1: number, z0: number, z1: number, color: number, opacity: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    m.userData.shared = false;
    (m.material as THREE.Material).userData.shared = false;
    m.rotation.x = -Math.PI / 2;
    m.position.set((x0 + x1) / 2, -0.05, (z0 + z1) / 2);
    const edge = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x0, 0, z0), new THREE.Vector3(x1, 0, z0), new THREE.Vector3(x1, 0, z1), new THREE.Vector3(x0, 0, z1)]),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.8, toneMapped: false }),
    );
    (edge.material as THREE.Material).userData.shared = false;
    return [m, edge] as const;
  };

  const storage = new THREE.Group();
  tagPart(storage, "storage-zone", true);
  storage.add(...plane(STORAGE.x0, STORAGE.x1, STORAGE.z0 - 1, STORAGE.z1 + 1, 0x1f5fb8, 0.07));
  const sLabel = labelSprite("Storage zone", { height: 0.8, color: "#1f5fb8" });
  sLabel.position.set((STORAGE.x0 + STORAGE.x1) / 2, 0.2, STORAGE.z1 + 2.2);
  storage.add(sLabel);
  // Tweezer sites of the storage grid.
  const dotGeo = new THREE.SphereGeometry(0.07, 6, 4);
  const dotMat = new THREE.MeshBasicMaterial({ color: 0x8a7e6c, toneMapped: false });
  dotMat.userData.shared = false;
  const dots = new THREE.InstancedMesh(dotGeo, dotMat, STORAGE.cols * STORAGE.rows);
  for (let i = 0; i < STORAGE.cols * STORAGE.rows; i += 1) dots.setMatrixAt(i, new THREE.Matrix4().makeTranslation(storageSite(i).x, -0.02, storageSite(i).z));
  storage.add(dots);
  root.add(storage);

  const entangling = new THREE.Group();
  tagPart(entangling, "entangling-zone", true);
  entangling.add(...plane(-3.5, 4.5, SLOTS_Z(0) - 2.2, SLOTS_Z(ENTANGLE.slots - 1) + 2.2, 0xc2410c, 0.08));
  const eLabel = labelSprite("Entangling zone", { height: 0.8, color: "#c2410c" });
  eLabel.position.set(0.5, 0.2, SLOTS_Z(ENTANGLE.slots - 1) + 3.4);
  entangling.add(eLabel);
  const slotMat = new THREE.MeshBasicMaterial({ color: 0xc2410c, toneMapped: false, transparent: true, opacity: 0.6 });
  slotMat.userData.shared = false;
  const slotDots = new THREE.InstancedMesh(dotGeo, slotMat, ENTANGLE.slots * 2);
  for (let k = 0; k < ENTANGLE.slots; k += 1) {
    for (const s of [-1, 1]) slotDots.setMatrixAt(k * 2 + (s > 0 ? 1 : 0), new THREE.Matrix4().makeTranslation(ENTANGLE.x + (s * ENTANGLE.pair) / 2, -0.02, SLOTS_Z(k)));
  }
  entangling.add(slotDots);
  root.add(entangling);

  const readout = new THREE.Group();
  tagPart(readout, "readout-zone", true);
  readout.add(...plane(READOUT.x0, READOUT.x1, READOUT.z0, READOUT.z1, 0x1a8163, 0.08));
  const rLabel = labelSprite("Readout zone", { height: 0.8, color: "#1a8163" });
  rLabel.position.set((READOUT.x0 + READOUT.x1) / 2, 0.2, READOUT.z1 + 1.4);
  readout.add(rLabel);
  root.add(readout);

  // Transport lanes between the zones.
  const lanes = new THREE.Group();
  tagPart(lanes, "transport-lanes", true);
  const laneMat = new THREE.LineDashedMaterial({ color: 0x475569, dashSize: 0.35, gapSize: 0.25, toneMapped: false, transparent: true, opacity: 0.7 });
  laneMat.userData.shared = false;
  for (const z of [-5, -2, 1, 4]) {
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(STORAGE.x1 + 0.2, 0.01, z), new THREE.Vector3(READOUT.x0 - 0.2, 0.01, z)]), laneMat);
    line.computeLineDistances();
    lanes.add(line);
  }
  const aodBar = labelSprite("AOD tweezers carry atoms along these lanes", { height: 0.6, color: "#475569" });
  aodBar.position.set((STORAGE.x1 + READOUT.x0) / 2, 0.2, -7.4);
  lanes.add(aodBar);
  root.add(lanes);

  // The global Rydberg beams: two thick tubes along z through every slot.
  const rydberg = new THREE.Group();
  tagPart(rydberg, "global-rydberg-beam", true);
  const zlo = SLOTS_Z(0) - 4;
  const zhi = SLOTS_Z(ENTANGLE.slots - 1) + 4;
  rydberg.add(makeBeam({ id: "ryd-lower", laser: "ryd-780", points: [new THREE.Vector3(ENTANGLE.x - 0.12, 0.3, zlo), new THREE.Vector3(ENTANGLE.x - 0.12, 0.3, zhi)], radius: 0.34, part: "global-rydberg-beam", level: 0.55 }));
  rydberg.add(makeBeam({ id: "ryd-upper", laser: "ryd-480", points: [new THREE.Vector3(ENTANGLE.x + 0.12, 0.5, zhi), new THREE.Vector3(ENTANGLE.x + 0.12, 0.5, zlo)], radius: 0.34, part: "global-rydberg-beam", level: 0.55 }));
  root.add(rydberg);

  // Imaging light on the readout zone.
  const imaging = new THREE.Group();
  tagPart(imaging, "readout-light", true);
  imaging.add(makeBeam({ id: "image-a", laser: "image-780", points: [new THREE.Vector3(READOUT.x0 - 3, 0.3, -8), new THREE.Vector3(READOUT.x1 + 1, 0.3, 8)], radius: 0.22, part: "readout-light", level: 0.4 }));
  imaging.add(makeBeam({ id: "image-b", laser: "image-780", points: [new THREE.Vector3(READOUT.x0 - 3, 0.3, 8), new THREE.Vector3(READOUT.x1 + 1, 0.3, -8)], radius: 0.22, part: "readout-light", level: 0.4 }));
  root.add(imaging);

  // The timeline panel.
  const timeline = new THREE.Group();
  tagPart(timeline, "circuit-timeline", true);
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 128;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(26, 3.25), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, transparent: true }));
  panel.userData.shared = false;
  (panel.material as THREE.Material).userData.shared = false;
  panel.position.set(0, 9.5, -2);
  timeline.add(panel);
  root.add(timeline);

  // Atoms: one instanced mesh, plus shells and blockade spheres for the pairs.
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
  const aMat = atomMaterial({ scale: 0.9 });
  const atoms = new THREE.InstancedMesh(quad, aMat, MAX_ATOMS);
  atoms.frustumCulled = false;
  atoms.renderOrder = 6;
  atoms.count = 0;
  root.add(atoms);

  const prob = new THREE.InstancedBufferAttribute(new Float32Array(ENTANGLE.slots), 1);
  const bseed = new THREE.InstancedBufferAttribute(new Float32Array(ENTANGLE.slots), 1);
  const geo = new THREE.SphereGeometry(1, 20, 14);
  geo.setAttribute("aProb", prob);
  geo.setAttribute("aSeed", bseed);
  const bMat = shellMaterial(0x3b82f6, 0.05, 0.5);
  const blockades = new THREE.InstancedMesh(geo, bMat, ENTANGLE.slots);
  blockades.frustumCulled = false;
  blockades.count = 0;
  blockades.renderOrder = 4;
  root.add(blockades);

  root.userData.live = new ZonesView({ atoms, aMat, bright, ryd, flag, blockades, prob, bseed, bMat, texture, canvas, slotMat, dotMat });
  return root;
}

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
};

const EVENT_COLORS: Record<string, string> = {
  init: "#8a8174",
  global: "#0f766e",
  local: "#0b5c56",
  "virtual-z": "#bbb4a5",
  "move-in": "#d9780f",
  "move-out": "#d9780f",
  cz: "#1565d8",
  ccz: "#5b3fc9",
  measure: "#1a8163",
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
  private slotFor = new Map<number, number>();
  private atomP: number[] = [];

  constructor(private parts: Parts) {
    this.drawTimeline(null, 0, -1);
  }

  /** Draws a compiled schedule on the timeline panel, with the running event highlighted. */
  setTimeline(events: ZonedEvent[] | null, running = -1) {
    const total = events && events.length ? Math.max(...events.map((e) => e.start + e.duration)) : 0;
    this.drawTimeline(events, total, running);
  }

  private drawTimeline(events: ZonedEvent[] | null, total: number, running: number) {
    const c = this.parts.canvas;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = "rgba(253,250,244,0.92)";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = "#cfc6b4";
    ctx.strokeRect(1, 1, c.width - 2, c.height - 2);
    ctx.fillStyle = "#4a4338";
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
        ctx.fillStyle = EVENT_COLORS[e.kind] ?? "#888";
        ctx.globalAlpha = running === -1 || running === i ? 1 : 0.4;
        ctx.fillRect(x, 48, w - 1, 52);
        ctx.globalAlpha = 1;
        if (running === i) {
          ctx.strokeStyle = "#111";
          ctx.lineWidth = 3;
          ctx.strokeRect(x, 46, w - 1, 56);
          ctx.lineWidth = 1;
        }
        x += w;
      });
      ctx.fillStyle = "#4a4338";
      ctx.font = "500 18px ui-sans-serif, system-ui, sans-serif";
      ctx.fillText(`total ${total >= 1e-3 ? `${(total * 1e3).toFixed(2)} ms` : `${(total * 1e6).toFixed(0)} µs`}. Widths are compressed so short gates stay visible.`, 14, 122);
    }
    this.parts.texture.needsUpdate = true;
  }

  apply(input: LiveInput) {
    const { state } = input;
    const nq = Math.min(state.circuit.qubits, 10);
    if (nq !== this.qubits || this.cur.length === 0) {
      this.qubits = nq;
      this.cur = Array.from({ length: Math.min(MAX_ATOMS, 20) }, (_, i) => storageSite(i));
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
    const kind = this.active?.kind ?? null;
    const groups = this.active?.groups ?? [];
    this.pairs = [];
    this.rydberg = this.cur.map(() => 0);
    this.slotFor.clear();
    for (let i = 0; i < this.goal.length; i += 1) this.goal[i]!.copy(storageSite(i));
    if (kind === "move-in" || kind === "cz" || kind === "ccz") {
      groups.forEach((group, k) => {
        const z = SLOTS_Z(k % ENTANGLE.slots);
        group.forEach((q, j) => {
          const offset = group.length === 3 ? (j - 1) * 1.1 : (j === 0 ? -1 : 1) * (ENTANGLE.pair / 2);
          this.goal[q]?.set(ENTANGLE.x + offset, 0, z);
          this.slotFor.set(q, k);
          if (kind !== "move-in") this.rydberg[q] = 0.9;
        });
        if (kind !== "move-in") this.pairs.push([k]);
      });
    } else if (kind === "measure") {
      (this.active?.qubits ?? []).forEach((q, j) => this.goal[q]?.copy(readoutSite(j)));
    }
  }

  private write() {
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
    // Blockade spheres around each pair that is being excited.
    const slots = this.pairs.map((p) => p[0]!);
    slots.forEach((k, j) => {
      m.compose(new THREE.Vector3(ENTANGLE.x, 0, SLOTS_Z(k)), new THREE.Quaternion(), new THREE.Vector3(BLOCKADE_R, BLOCKADE_R, BLOCKADE_R));
      blockades.setMatrixAt(j, m);
      prob.array[j] = 0.8;
      bseed.array[j] = j / 6;
    });
    blockades.count = slots.length;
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
    this.parts.atoms.geometry.dispose();
    this.parts.aMat.dispose();
    this.parts.blockades.geometry.dispose();
    this.parts.bMat.dispose();
    this.parts.texture.dispose();
    this.parts.slotMat.dispose();
    this.parts.dotMat.dispose();
  }
}
