import * as THREE from "three";
import { tagPart } from "@lab-na/engine/PartRegistry";
import { material } from "@lab-na/geometry/materials";
import { labelSprite } from "@lab-na/geometry/primitives";
import { makeBeam } from "@lab-na/geometry/beams";
import { quality } from "@lab-na/systems/quality";
import { ambientMotionAllowed } from "@lab-na/systems/motion";
import { ARRAY } from "@lab-na/config/defaults";
import { rayleighRange } from "@lab-na/physics/gaussian";
import { orbitRadius } from "@lab-na/physics/rydberg";
import { centralTarget } from "@lab-na/physics/rearrange";
import { gerchbergSaxton, rectangularSpots } from "@lab-na/physics/gs";
import { createRng } from "@lab-na/physics/rng";
import type { Lattice } from "@lab-na/physics/lattice";
import type { LiveInput, LiveView } from "../../engine/LiveView";
import { ArrayMover, type MovePlan } from "../../engine/ArrayMover";
import { atomMaterial, atomQuad } from "../shaders/atom";
import { shellMaterial } from "../shaders/rydberg";
import { heightTexture, surfaceMaterial } from "../shaders/tweezerSurface";
import { laser } from "@lab-na/data/lasers";
import { categoryColor } from "@lab-na/data/categories";
import { glowMaterial } from "@lab-na/geometry/materials";
import { DICHROIC, SPLITTER, tweezerPath } from "../specs/lab.spec";

/**
 * The tweezer array, one scene unit equal to four micrometers (the default
 * spacing), so a 5 by 5 block with 4 micrometer spacing is 4 units across.
 *
 * The array lies in the horizontal plane with the beam axis vertical, the
 * objective above it. Each site has a tweezer focus drawn as a Gaussian
 * envelope of the real waist and Rayleigh range, a dot for the empty trap and
 * a camera-facing fluorescent atom when occupied. Atoms are one instanced
 * mesh and the shells and spheres are instanced too, so thousands of atoms are
 * a few draw calls. A height field under the array shows the trap potential.
 * Rydberg shells are drawn at the real orbit size against the waist, and
 * blockade spheres at the real blockade radius.
 *
 * The array itself is not to scale in one respect: the atom's glow is drawn
 * far larger than the atom, which is about a nanometer across.
 *
 * Above the objective the tweezer light arrives the way the lab stage routes
 * it (`tweezerPath()` in the lab spec): along +z from the periscope to the top
 * mirror, down through the dichroic, which sends the atoms' fluorescence off
 * along -x to the cameras, and into the objective. Distances up there are
 * compressed to fit the stage; the directions are the lab's. The SLM and the
 * crossed AODs sit far upstream on the table, so they are drawn as two
 * labelled schematic insets on the arriving beam, in the order the light
 * meets them.
 */

export const ARRAY_UNIT = 4e-6;

export function ARRAY_HOME() {
  return { position: new THREE.Vector3(25, 15, 25), target: new THREE.Vector3(-1, 6, -4) };
}

const CAP = () => Math.min(quality().maxAtoms, ARRAY.maxSites);
const U = ARRAY_UNIT;
const OBJECTIVE_Y = 7.5;
const OBJECTIVE_TOP_Y = OBJECTIVE_Y + 3.6;
/** The compressed heights of the dichroic and the top mirror over the objective. */
const DICHROIC_Y = OBJECTIVE_TOP_Y + 1.6;
const TOP_MIRROR_Y = DICHROIC_Y + 2.2;
const INSET = 3.6;

/**
 * The last legs of the lab's tweezer path, as directions: the arrival at the
 * top mirror, the drop through the dichroic, and the way the fluorescence
 * leaves the dichroic for the cameras.
 */
function pathDirections() {
  const p = tweezerPath();
  const n = p.length;
  const arrive = p[n - 4]!.clone().sub(p[n - 5]!).normalize();
  const down = p[n - 3]!.clone().sub(p[n - 4]!).normalize();
  const toCameras = SPLITTER.clone().sub(DICHROIC).normalize();
  return { arrive, down, toCameras };
}

type SiteBuffers = { bright: THREE.InstancedBufferAttribute; ryd: THREE.InstancedBufferAttribute; flag: THREE.InstancedBufferAttribute; seed: THREE.InstancedBufferAttribute };

export function buildArray(): THREE.Group {
  const root = new THREE.Group();
  tagPart(root, "tweezer-array", true);
  const cap = CAP();

  // ---- atoms: billboards, plus invisible spheres for picking
  const atoms = new THREE.Group();
  tagPart(atoms, "trapped-atoms", true);
  const quad = atomQuad();
  const bright = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1);
  const ryd = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1);
  const flag = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1);
  const seed = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1);
  for (let i = 0; i < cap; i += 1) seed.array[i] = ((i * 2654435761) >>> 0) / 4294967296;
  quad.setAttribute("aBright", bright);
  quad.setAttribute("aRyd", ryd);
  quad.setAttribute("aFlag", flag);
  quad.setAttribute("aSeed", seed);
  const aMat = atomMaterial();
  const atomMesh = new THREE.InstancedMesh(quad, aMat, cap);
  atomMesh.frustumCulled = false;
  atomMesh.renderOrder = 6;
  atomMesh.count = 0;
  atomMesh.userData.noPick = true;
  const hit = new THREE.InstancedMesh(new THREE.SphereGeometry(0.34, 6, 4), new THREE.MeshBasicMaterial({ visible: false }), cap);
  hit.frustumCulled = false;
  hit.count = 0;
  atoms.add(atomMesh, hit);
  root.add(atoms);

  // ---- empty traps: small grey dots
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 6, 4), new THREE.MeshBasicMaterial({ color: 0x8a8174, toneMapped: false }), cap);
  dots.userData.shared = false;
  (dots.material as THREE.Material).userData.shared = false;
  dots.frustumCulled = false;
  dots.count = 0;
  root.add(dots);

  // ---- tweezer foci: Gaussian envelopes
  const foci = new THREE.Group();
  tagPart(foci, "tweezer-foci", true);
  const fociMat = new THREE.MeshBasicMaterial({ color: 0xd9480f, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  fociMat.userData.shared = false;
  const fociMesh = new THREE.InstancedMesh(new THREE.BufferGeometry(), fociMat, cap);
  fociMesh.frustumCulled = false;
  fociMesh.count = 0;
  const cones = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xd9480f, transparent: true, opacity: 0.22, toneMapped: false, depthWrite: false }));
  cones.frustumCulled = false;
  (cones.material as THREE.Material).userData.shared = false;
  foci.add(fociMesh, cones);
  root.add(foci);

  // ---- the objective above the array
  const objective = new THREE.Group();
  tagPart(objective, "array-objective", true);
  const barrel = new THREE.Mesh(
    new THREE.LatheGeometry(
      [new THREE.Vector2(0.01, OBJECTIVE_Y), new THREE.Vector2(1.3, OBJECTIVE_Y), new THREE.Vector2(1.5, OBJECTIVE_Y + 0.7), new THREE.Vector2(2.4, OBJECTIVE_Y + 1.95), new THREE.Vector2(2.4, OBJECTIVE_TOP_Y), new THREE.Vector2(0.01, OBJECTIVE_TOP_Y)],
      32,
    ),
    material("anodised"),
  );
  const front = new THREE.Mesh(new THREE.CircleGeometry(1.2, 28), new THREE.MeshStandardMaterial({ color: 0xcde4ef, metalness: 0.05, roughness: 0.04, transparent: true, opacity: 0.6 }));
  front.userData.shared = false;
  (front.material as THREE.Material).userData.shared = false;
  front.rotation.x = Math.PI / 2;
  front.position.y = OBJECTIVE_Y - 0.02;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.08, 8, 40), material("gold"));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = OBJECTIVE_Y + 2.9;
  objective.add(barrel, front, ring);
  root.add(objective);

  // ---- the tweezer light from above: top mirror, dichroic, objective
  const { arrive, down, toCameras } = pathDirections();
  const topMirror = down.clone().multiplyScalar(-(TOP_MIRROR_Y - OBJECTIVE_TOP_Y)).add(new THREE.Vector3(0, OBJECTIVE_TOP_Y, 0));
  const dichroicAt = new THREE.Vector3(0, DICHROIC_Y, 0);
  const slmAt = topMirror.clone().addScaledVector(arrive, -15);
  const aodAt = topMirror.clone().addScaledVector(arrive, -8);
  const source = topMirror.clone().addScaledVector(arrive, -19);
  // The insets are turned half way toward the viewer so their faces read; the beam passes through their centres.
  const facing = arrive.clone().add(new THREE.Vector3(1, 0, 0)).normalize();
  root.add(buildRelay(topMirror, dichroicAt, arrive, down, toCameras));
  // One beam, untagged, from upstream of the insets to the objective's back aperture.
  root.add(makeBeam({ id: "tweezer-path", laser: "tweezer-850", points: [source, topMirror, new THREE.Vector3(0, OBJECTIVE_TOP_Y, 0)], radius: 0.16 }));

  // ---- the SLM and AOD, as schematic insets on the arriving beam
  const { group: slm, texture: slmTexture, canvas: slmCanvas } = buildSlmPanel();
  slm.position.copy(slmAt);
  slm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), facing);
  root.add(slm);
  const aod = buildAodPanel();
  aod.group.position.copy(aodAt);
  aod.group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), facing);
  root.add(aod.group);

  // ---- moving tweezers during rearrangement
  const transport = new THREE.Group();
  tagPart(transport, "transport-tweezer", true);
  const movers = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.05, 0.05, 6, 6, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xd9480f, transparent: true, opacity: 0.55, toneMapped: false, depthWrite: false }),
    256,
  );
  movers.userData.shared = false;
  (movers.material as THREE.Material).userData.shared = false;
  movers.frustumCulled = false;
  movers.count = 0;
  transport.add(movers);
  root.add(transport);

  // ---- target region
  const target = new THREE.Group();
  tagPart(target, "target-region", true);
  const targetPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ color: 0x0f766e, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
  );
  targetPlane.userData.shared = false;
  (targetPlane.material as THREE.Material).userData.shared = false;
  targetPlane.rotation.x = -Math.PI / 2;
  const targetEdge = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, 0, -0.5), new THREE.Vector3(0.5, 0, 0.5), new THREE.Vector3(-0.5, 0, 0.5)]),
    new THREE.LineDashedMaterial({ color: 0x0f766e, dashSize: 0.3, gapSize: 0.2, toneMapped: false }),
  );
  (targetEdge.material as THREE.Material).userData.shared = false;
  targetEdge.computeLineDistances();
  target.add(targetPlane, targetEdge);
  const targetLabel = labelSprite("target block", { height: 0.55, color: "#0f766e" });
  target.add(targetLabel);
  root.add(target);

  // ---- trap potential
  const surfaceGroup = new THREE.Group();
  tagPart(surfaceGroup, "potential-surface", true);
  const heightTex = heightTexture(160);
  const surfMat = surfaceMaterial(heightTex);
  const surfaceMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 96, 96), surfMat);
  surfaceMesh.rotation.x = -Math.PI / 2;
  surfaceMesh.position.y = -0.6;
  surfaceMesh.renderOrder = 1;
  surfaceGroup.add(surfaceMesh);
  root.add(surfaceGroup);

  // ---- Rydberg shells and blockade spheres
  const shells = new THREE.Group();
  tagPart(shells, "rydberg-shell", true);
  const sphereGeo = new THREE.SphereGeometry(1, 20, 14);
  const shellProb = new THREE.InstancedBufferAttribute(new Float32Array(quality().maxShells), 1);
  const shellSeed = new THREE.InstancedBufferAttribute(new Float32Array(quality().maxShells), 1);
  const shellGeo = sphereGeo.clone();
  shellGeo.setAttribute("aProb", shellProb);
  shellGeo.setAttribute("aSeed", shellSeed);
  const sMat = shellMaterial(0x1565d8, 0.06, 0.7);
  const shellMesh = new THREE.InstancedMesh(shellGeo, sMat, quality().maxShells);
  shellMesh.frustumCulled = false;
  shellMesh.count = 0;
  shellMesh.renderOrder = 7;
  shells.add(shellMesh);
  root.add(shells);

  const blockade = new THREE.Group();
  tagPart(blockade, "blockade-sphere", true);
  const bProb = new THREE.InstancedBufferAttribute(new Float32Array(6), 1);
  const bSeed = new THREE.InstancedBufferAttribute(new Float32Array(6), 1);
  const bGeo = sphereGeo.clone();
  bGeo.setAttribute("aProb", bProb);
  bGeo.setAttribute("aSeed", bSeed);
  const bMat = shellMaterial(0x3b82f6, 0.05, 0.45);
  const blockadeMesh = new THREE.InstancedMesh(bGeo, bMat, 6);
  blockadeMesh.frustumCulled = false;
  blockadeMesh.count = 0;
  blockadeMesh.renderOrder = 4;
  blockade.add(blockadeMesh);
  root.add(blockade);

  // ---- fluorescence collection
  const fluor = new THREE.Group();
  tagPart(fluor, "fluorescence-light", true);
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(1.3, OBJECTIVE_Y, 28, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xd1242a, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
  );
  cone.userData.shared = false;
  (cone.material as THREE.Material).userData.shared = false;
  cone.position.y = OBJECTIVE_Y / 2;
  cone.rotation.x = Math.PI;
  fluor.add(cone);
  // The imaging light across the array, and the fluorescence up the objective
  // to the dichroic, which turns it toward the cameras. Beams untagged: the
  // group carries the id.
  fluor.add(makeBeam({ id: "image-a", laser: "image-780", points: [new THREE.Vector3(-14, 0.4, 5), new THREE.Vector3(14, 0.4, -5)], radius: 0.12, level: 0.3 }));
  fluor.add(makeBeam({ id: "image-b", laser: "image-780", points: [new THREE.Vector3(14, 0.4, 5), new THREE.Vector3(-14, 0.4, -5)], radius: 0.12, level: 0.3 }));
  fluor.add(makeBeam({ id: "fluorescence-up", laser: "image-780", points: [new THREE.Vector3(0.6, OBJECTIVE_TOP_Y, 0), new THREE.Vector3(0.6, DICHROIC_Y + 0.6, 0), new THREE.Vector3(0.6, DICHROIC_Y + 0.6, 0).addScaledVector(toCameras, 7)], radius: 0.18, level: 0.3 }));
  const toCam = labelSprite("fluorescence to the cameras", { height: 0.55, color: categoryColor("detection"), align: "right" });
  toCam.position.copy(new THREE.Vector3(0.6, DICHROIC_Y + 1.3, 0).addScaledVector(toCameras, 7));
  fluor.add(toCam);
  root.add(fluor);

  const view = new ArrayView({
    atomMesh,
    hit,
    dots,
    fociMesh,
    fociMat,
    cones,
    movers,
    targetPlane,
    targetEdge,
    targetLabel,
    surfaceMesh,
    surfMat,
    heightTex,
    shellMesh,
    shellProb,
    shellSeed,
    sMat,
    blockadeMesh,
    bProb,
    bSeed,
    bMat,
    aMat,
    buffers: { bright, ryd, flag, seed },
    slm: { group: slm, texture: slmTexture, canvas: slmCanvas },
    aod,
    cone,
  });
  root.userData.live = view;
  return root;
}

// ------------------------------------------------------------ the relay above

/**
 * The top mirror and the dichroic over the objective, drawn as context: they
 * are the lab stage's parts. The dichroic passes the tweezer light down and
 * reflects the fluorescence coming up toward the cameras.
 */
function buildRelay(topMirror: THREE.Vector3, dichroic: THREE.Vector3, arrive: THREE.Vector3, down: THREE.Vector3, toCameras: THREE.Vector3): THREE.Object3D {
  const g = new THREE.Group();
  g.name = "relay-context";
  const mirrorNormal = arrive.clone().negate().add(down).normalize().negate();
  const mirror = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.2, 32), material("aluminium"));
  mirror.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), mirrorNormal);
  mirror.position.copy(topMirror);
  const plateNormal = toCameras.clone().sub(down.clone().negate()).normalize();
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(2, 0.08, 2),
    new THREE.MeshStandardMaterial({ color: laser("image-780").color, transparent: true, opacity: 0.35, metalness: 0.1, roughness: 0.1, depthWrite: false }),
  );
  plate.userData.shared = false;
  (plate.material as THREE.Material).userData.shared = false;
  plate.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), plateNormal);
  plate.position.copy(dichroic);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, DICHROIC_Y - OBJECTIVE_TOP_Y - 0.8, 28, 1, true), material("anodised"));
  tube.position.set(0, (DICHROIC_Y - 0.8 + OBJECTIVE_TOP_Y) / 2, 0);
  g.add(mirror, plate, tube);
  const mLabel = labelSprite("top mirror", { height: 0.5, color: categoryColor("support"), align: "left" });
  mLabel.position.copy(topMirror).add(new THREE.Vector3(2, 0.6, 0));
  const dLabel = labelSprite("dichroic", { height: 0.5, color: categoryColor("support"), align: "left" });
  dLabel.position.copy(dichroic).add(new THREE.Vector3(2.2, 0, 0));
  const note = labelSprite("heights above the objective compressed", { height: 0.42, color: categoryColor("support"), align: "left" });
  note.position.copy(dichroic).add(new THREE.Vector3(2.2, -0.8, 0));
  g.add(mLabel, dLabel, note);
  return g;
}

// ------------------------------------------------------------ SLM and AOD panels

function buildSlmPanel() {
  const group = new THREE.Group();
  tagPart(group, "slm-pattern", true);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(INSET, INSET), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  plate.userData.shared = false;
  (plate.material as THREE.Material).userData.shared = false;
  plate.position.z = 0.22;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(INSET + 0.5, INSET + 0.5, 0.4), material("anodised"));
  const label = labelSprite("SLM hologram, schematic inset", { height: 0.45, color: categoryColor("support") });
  label.position.set(0, -INSET / 2 - 0.7, 0.3);
  group.add(frame, plate, label);
  return { group, texture, canvas };
}

function buildAodPanel() {
  const group = new THREE.Group();
  tagPart(group, "aod-tones", true);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(INSET + 0.5, INSET + 0.5, 0.4), material("anodised"));
  group.add(frame);
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(INSET, INSET), material("ceramic"));
  bg.position.z = 0.21;
  group.add(bg);
  // The bars are drawn on a 9-unit face and scaled to the inset.
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.1), glowMaterial(laser("rf-aod").color), 128);
  bars.userData.shared = false;
  bars.count = 0;
  bars.scale.setScalar(INSET / 9);
  bars.position.z = 0.26;
  group.add(bars);
  const label = labelSprite("crossed AODs, schematic inset", { height: 0.45, color: categoryColor("support") });
  label.position.set(0, -INSET / 2 - 0.7, 0.3);
  group.add(label);
  return { group, bars };
}

// ------------------------------------------------------------------- live view

type Parts = {
  atomMesh: THREE.InstancedMesh;
  hit: THREE.InstancedMesh;
  dots: THREE.InstancedMesh;
  fociMesh: THREE.InstancedMesh;
  fociMat: THREE.MeshBasicMaterial;
  cones: THREE.LineSegments;
  movers: THREE.InstancedMesh;
  targetPlane: THREE.Mesh;
  targetEdge: THREE.LineLoop;
  targetLabel: THREE.Sprite;
  surfaceMesh: THREE.Mesh;
  surfMat: THREE.ShaderMaterial;
  heightTex: THREE.DataTexture;
  shellMesh: THREE.InstancedMesh;
  shellProb: THREE.InstancedBufferAttribute;
  shellSeed: THREE.InstancedBufferAttribute;
  sMat: THREE.ShaderMaterial;
  blockadeMesh: THREE.InstancedMesh;
  bProb: THREE.InstancedBufferAttribute;
  bSeed: THREE.InstancedBufferAttribute;
  bMat: THREE.ShaderMaterial;
  aMat: THREE.ShaderMaterial;
  buffers: SiteBuffers;
  slm: { group: THREE.Group; texture: THREE.CanvasTexture; canvas: HTMLCanvasElement };
  aod: { group: THREE.Group; bars: THREE.InstancedMesh };
  cone: THREE.Mesh;
};

export type PlayMoves = { from: number[]; to: number[]; batches: number[][]; realSeconds: number[] };

const tmp = new THREE.Matrix4();
const pos = new THREE.Vector3();
const quat = new THREE.Quaternion();
const one = new THREE.Vector3(1, 1, 1);

export class ArrayView implements LiveView {
  readonly mover = new ArrayMover();
  private time = 0;
  private lattice: Lattice | null = null;
  private sites = new Float32Array(0);
  private n = 0;
  private occ: Uint8Array = new Uint8Array(0);
  private animOcc: Uint8Array | null = null;
  private fociKey = "";
  private surfaceKey = "";
  private selected: number | null = null;
  private atomP: number[] = [];
  private active: number[] = [];
  private density: number[] | null = null;
  private arrayMode: "slm" | "aod" = "slm";
  private holoKey = "";
  private levels: Record<string, number> | null = null;
  private onDone: (() => void) | null = null;
  private plan: MovePlan | null = null;
  private applied = new Set<number>();

  constructor(private parts: Parts) {
    this.mover.onDone = () => {
      // The animation is over: the final arrangement is the occupancy now.
      this.animOcc = null;
      this.plan = null;
      this.refresh();
      this.onDone?.();
    };
    this.mover.onBatch = () => this.refresh();
  }

  /** Plays a set of moves in the scene. `onDone` fires when the last batch has landed. */
  playMoves(plan: PlayMoves, onDone?: () => void) {
    if (!this.lattice) return;
    const L = this.lattice;
    const site = (i: number) => new THREE.Vector3(L.x[i]! / U, L.z[i]! / U, L.y[i]! / U);
    const move: MovePlan = {
      from: plan.from.map(site),
      to: plan.to.map(site),
      atom: plan.from.slice(),
      toSite: plan.to.slice(),
      batches: plan.batches,
      realSeconds: plan.realSeconds,
    };
    this.animOcc = Uint8Array.from(this.occ);
    this.plan = move;
    this.applied.clear();
    this.onDone = onDone ?? null;
    this.mover.start(move);
    this.refresh();
  }

  stopMoves() {
    this.mover.stop();
    this.animOcc = null;
    this.refresh();
  }

  get slowdown() {
    return this.mover.slowdown;
  }

  apply(input: LiveInput) {
    const { state, derived } = input;
    const lat = derived.lattice;
    this.arrayMode = input.arrayMode;
    this.selected = state.selectedAtom;
    this.atomP = state.atomP;
    this.active = state.active ? state.active.qubits : [];
    this.density = state.density;
    const cap = Math.min(lat.n, this.parts.atomMesh.instanceMatrix.count);
    if (lat !== this.lattice || this.n !== cap) {
      this.lattice = lat;
      this.n = cap;
      this.sites = new Float32Array(cap * 3);
      for (let i = 0; i < cap; i += 1) {
        this.sites[i * 3] = lat.x[i]! / U;
        this.sites[i * 3 + 1] = lat.z[i]! / U;
        this.sites[i * 3 + 2] = lat.y[i]! / U;
      }
      this.fociKey = "";
      this.surfaceKey = "";
    }
    if (!this.mover.active) {
      this.occ = derived.occupancy.length === lat.n ? derived.occupancy : new Uint8Array(lat.n);
    }

    const { tweezer } = state;
    const waistU = tweezer.waistM / U;
    const key = `${lat.n}|${tweezer.waistM}|${tweezer.wavelengthNm}|${quality().tier}`;
    if (key !== this.fociKey) {
      this.fociKey = key;
      this.buildFoci(waistU, tweezer.wavelengthNm * 1e-9);
    }
    const skey = `${lat.n}|${tweezer.waistM}|${state.array.spacingM}|${state.array.kind}|${state.array.rows}|${state.array.cols}`;
    if (skey !== this.surfaceKey) {
      this.surfaceKey = skey;
      this.buildSurface(waistU);
    }
    const su = this.parts.surfMat.uniforms;
    su.uDepth!.value = Math.min(7, Math.max(0.3, 2.4 * (tweezer.depthK / 1e-3)));

    this.updateTarget(state.target, state.array, lat);
    this.updateShells(derived, state.atom, state.rydberg.n);
    this.updatePanels(state, lat);
    this.refresh();
  }

  private updatePanels(state: LiveInput["state"], lat: Lattice) {
    const slmOn = this.arrayMode === "slm";
    const holoKey = state.hologram ? `h|${state.hologram.size}|${state.hologram.phase.length}|${state.hologram.phase[7] ?? 0}` : `p|${lat.n}`;
    if (holoKey !== this.holoKey) {
      this.holoKey = holoKey;
      this.drawHologram(state.hologram, lat);
    }
    // The inset that makes the pattern in this mode is drawn full size; the
    // other passes the light through unchanged and is drawn smaller.
    this.parts.slm.group.scale.setScalar(slmOn ? 1 : 0.75);
    this.parts.aod.group.scale.setScalar(slmOn ? 0.75 : 1);
    // AOD tones: columns as vertical bars along the top, rows as bars along the left.
    const cols = Math.min(state.array.cols, 24);
    const rows = Math.min(state.array.rows, 24);
    const m = new THREE.Matrix4();
    let k = 0;
    const spanX = 7.4;
    for (let c = 0; c < cols; c += 1) {
      const x = cols === 1 ? 0 : -spanX / 2 + (spanX * c) / (cols - 1);
      m.compose(new THREE.Vector3(x, 2.3, 0), new THREE.Quaternion(), new THREE.Vector3(Math.max(0.12, spanX / (cols * 3)), 3.2, 1));
      this.parts.aod.bars.setMatrixAt(k, m);
      k += 1;
    }
    for (let r = 0; r < rows; r += 1) {
      const y = rows === 1 ? 0 : -spanX / 2 + (spanX * r) / (rows - 1);
      m.compose(new THREE.Vector3(-2.3, y - 0.2, 0), new THREE.Quaternion(), new THREE.Vector3(3.2, Math.max(0.12, spanX / (rows * 3)), 1));
      this.parts.aod.bars.setMatrixAt(k, m);
      k += 1;
    }
    this.parts.aod.bars.count = Math.min(k, 128);
    this.parts.aod.bars.instanceMatrix.needsUpdate = true;
  }

  private drawHologram(h: { size: number; phase: number[] } | null, lat: Lattice) {
    const canvas = this.parts.slm.canvas;
    const ctx = canvas.getContext("2d")!;
    let size = 64;
    let phase: ArrayLike<number>;
    if (h) {
      size = h.size;
      phase = h.phase;
    } else {
      // An illustrative hologram of a small block, computed once.
      const rows = Math.min(4, Math.max(1, Math.round(Math.sqrt(lat.n))));
      const res = gerchbergSaxton({ size: 64, spots: rectangularSpots(rows, rows, 9), iterations: 24, weighted: true, rng: createRng(5) });
      phase = res.phase;
    }
    const img = ctx.createImageData(canvas.width, canvas.height);
    for (let y = 0; y < canvas.height; y += 1) {
      for (let x = 0; x < canvas.width; x += 1) {
        const sx = Math.floor((x / canvas.width) * size);
        const sy = Math.floor((y / canvas.height) * size);
        const p = phase[sy * size + sx] ?? 0;
        const v = Math.round(((p + Math.PI) / (2 * Math.PI)) * 255);
        const o = (y * canvas.width + x) * 4;
        img.data[o] = v;
        img.data[o + 1] = v;
        img.data[o + 2] = v;
        img.data[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    this.parts.slm.texture.needsUpdate = true;
  }

  private buildFoci(waistU: number, wavelength: number) {
    const q = quality();
    const w0m = waistU * U;
    const zr = rayleighRange(w0m, wavelength) / w0m; // in units of w0
    const half = 3.4 * zr;
    const [radial, rings] = this.n > q.impostorSites ? [4, 3] : q.fociDetail;
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= rings; i += 1) {
      const z = -half + (2 * half * i) / rings;
      pts.push(new THREE.Vector2(Math.sqrt(1 + (z / zr) ** 2), z));
    }
    const geo = new THREE.LatheGeometry(pts, radial);
    this.parts.fociMesh.geometry.dispose();
    this.parts.fociMesh.geometry = geo;
    const count = this.n;
    const m = new THREE.Matrix4();
    for (let i = 0; i < count; i += 1) {
      m.compose(pos.set(this.sites[i * 3]!, this.sites[i * 3 + 1]!, this.sites[i * 3 + 2]!), quat, one.clone().setScalar(waistU));
      this.parts.fociMesh.setMatrixAt(i, m);
    }
    this.parts.fociMesh.count = count;
    this.parts.fociMesh.instanceMatrix.needsUpdate = true;
    // Cones from the objective pupil to the foci, only for small arrays.
    if (this.n <= q.impostorSites) {
      const verts = new Float32Array(count * 6);
      for (let i = 0; i < count; i += 1) {
        const x = this.sites[i * 3]!;
        const y = this.sites[i * 3 + 1]!;
        const z = this.sites[i * 3 + 2]!;
        verts.set([x * 0.45, y + OBJECTIVE_Y, z * 0.45, x, y + half * waistU, z], i * 6);
      }
      this.parts.cones.geometry.dispose();
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(verts, 3));
      this.parts.cones.geometry = g;
      this.parts.cones.visible = true;
    } else {
      this.parts.cones.visible = false;
    }
  }

  private buildSurface(waistU: number) {
    const L = this.lattice;
    if (!L || this.n === 0) return;
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (let i = 0; i < this.n; i += 1) {
      minX = Math.min(minX, this.sites[i * 3]!);
      maxX = Math.max(maxX, this.sites[i * 3]!);
      minZ = Math.min(minZ, this.sites[i * 3 + 2]!);
      maxZ = Math.max(maxZ, this.sites[i * 3 + 2]!);
    }
    const margin = 1.6;
    const w = Math.max(maxX - minX + 2 * margin, 3);
    const d = Math.max(maxZ - minZ + 2 * margin, 3);
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    this.parts.surfaceMesh.scale.set(w, d, 1);
    this.parts.surfaceMesh.position.set(cx, -0.6, cz);
    const size = 160;
    const data = this.parts.heightTex.image.data as Uint8Array;
    const field = new Float32Array(size * size);
    const sx = (waistU / w) * size;
    const sz = (waistU / d) * size;
    const wx = Math.ceil(sx * 1.6);
    const wz = Math.ceil(sz * 1.6);
    for (let i = 0; i < this.n; i += 1) {
      const px = ((this.sites[i * 3]! - cx) / w + 0.5) * size;
      const pz = (0.5 - (this.sites[i * 3 + 2]! - cz) / d) * size;
      for (let dz = -wz; dz <= wz; dz += 1) {
        const iz = Math.round(pz) + dz;
        if (iz < 0 || iz >= size) continue;
        for (let dx = -wx; dx <= wx; dx += 1) {
          const ix = Math.round(px) + dx;
          if (ix < 0 || ix >= size) continue;
          const v = Math.exp(-2 * (((ix - px) / sx) ** 2 + ((iz - pz) / sz) ** 2));
          if (v > field[iz * size + ix]!) field[iz * size + ix] = v;
        }
      }
    }
    for (let i = 0; i < size * size; i += 1) data[i] = Math.min(255, Math.round(field[i]! * 255));
    this.parts.heightTex.needsUpdate = true;
  }

  private updateTarget(target: number[] | null, a: LiveInput["state"]["array"], lat: Lattice) {
    let idx = target;
    if (!idx || idx.length === 0) {
      if (a.kind === "square" && lat.n === a.rows * a.cols) {
        const r0 = Math.floor((a.rows - a.targetRows) / 2);
        const c0 = Math.floor((a.cols - a.targetCols) / 2);
        idx = [];
        for (let r = 0; r < a.targetRows; r += 1) for (let c = 0; c < a.targetCols; c += 1) idx.push((r0 + r) * a.cols + c0 + c);
      } else idx = centralTarget(lat, Math.min(lat.n, a.targetRows * a.targetCols));
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const i of idx) {
      if (i >= this.n) continue;
      minX = Math.min(minX, this.sites[i * 3]!);
      maxX = Math.max(maxX, this.sites[i * 3]!);
      minZ = Math.min(minZ, this.sites[i * 3 + 2]!);
      maxZ = Math.max(maxZ, this.sites[i * 3 + 2]!);
    }
    if (!Number.isFinite(minX)) {
      this.parts.targetPlane.visible = false;
      this.parts.targetEdge.visible = false;
      this.parts.targetLabel.visible = false;
      return;
    }
    const pad = 0.7;
    const w = maxX - minX + 2 * pad;
    const d = maxZ - minZ + 2 * pad;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    this.parts.targetPlane.visible = true;
    this.parts.targetEdge.visible = true;
    this.parts.targetLabel.visible = true;
    this.parts.targetPlane.scale.set(w, d, 1);
    this.parts.targetPlane.position.set(cx, 0.02, cz);
    this.parts.targetEdge.scale.set(w, 1, d);
    this.parts.targetEdge.position.set(cx, 0.03, cz);
    this.parts.targetLabel.position.set(cx, 0.1, maxZ + pad + 0.5);
  }

  private updateShells(derived: LiveInput["derived"], atomId: LiveInput["state"]["atom"], principal: number) {
    const density = this.density;
    const maxShells = this.parts.shellProb.array.length;
    const order: number[] = [];
    if (density) {
      for (let i = 0; i < Math.min(density.length, this.n); i += 1) if (density[i]! > 0.04 && this.occ[i]) order.push(i);
      order.sort((a, b) => density[b]! - density[a]!);
    }
    const shown = order.slice(0, maxShells);
    // The shell is the real orbit of the Rydberg electron, against the real waist.
    const r = orbitRadius(atomId, principal) / U;
    const m = new THREE.Matrix4();
    shown.forEach((i, k) => {
      m.compose(pos.set(this.sites[i * 3]!, this.sites[i * 3 + 1]!, this.sites[i * 3 + 2]!), quat, one.clone().setScalar(r));
      this.parts.shellMesh.setMatrixAt(k, m);
      this.parts.shellProb.array[k] = density![i]!;
      this.parts.shellSeed.array[k] = (i % 17) / 17;
    });
    this.parts.shellMesh.count = shown.length;
    this.parts.shellMesh.instanceMatrix.needsUpdate = true;
    this.parts.shellProb.needsUpdate = true;
    this.parts.shellSeed.needsUpdate = true;
    // Blockade spheres: around the selected atom, and around the most excited atoms.
    const picks: number[] = [];
    if (this.selected !== null && this.selected < this.n) picks.push(this.selected);
    for (const i of shown) {
      if (picks.length >= 3) break;
      if (!picks.includes(i)) picks.push(i);
    }
    const rb = derived.rydberg.blockadeRadiusM / U;
    picks.forEach((i, k) => {
      m.compose(pos.set(this.sites[i * 3]!, this.sites[i * 3 + 1]!, this.sites[i * 3 + 2]!), quat, one.clone().setScalar(rb));
      this.parts.blockadeMesh.setMatrixAt(k, m);
      this.parts.bProb.array[k] = i === this.selected && !(density && density[i]! > 0.04) ? 0.55 : Math.min(1, 0.4 + (density?.[i] ?? 0));
      this.parts.bSeed.array[k] = k / 3;
    });
    this.parts.blockadeMesh.count = picks.length;
    this.parts.blockadeMesh.instanceMatrix.needsUpdate = true;
    this.parts.bProb.needsUpdate = true;
    this.parts.bSeed.needsUpdate = true;
  }

  /** Writes the atom buffers from the current occupancy, brightness, density and animation. */
  private refresh() {
    const { atomMesh, hit, dots, movers, buffers } = this.parts;
    const occ = this.animOcc ?? this.occ;
    const n = this.n;
    const m = tmp;
    let movingCount = 0;
    const inFlight = this.mover.moving;
    for (let i = 0; i < n; i += 1) {
      let x = this.sites[i * 3]!;
      let y = this.sites[i * 3 + 1]!;
      let z = this.sites[i * 3 + 2]!;
      const flying = inFlight.has(i);
      let present = occ[i] === 1;
      if (this.mover.active) {
        const p = this.mover.positions.get(i);
        if (flying && p) {
          x = p.x;
          y = p.y + 0.12;
          z = p.z;
          present = true;
        }
        }
      m.makeTranslation(x, y, z);
      atomMesh.setMatrixAt(i, m);
      hit.setMatrixAt(i, m);
      dots.setMatrixAt(i, tmp.makeTranslation(this.sites[i * 3]!, this.sites[i * 3 + 1]! - 0.02, this.sites[i * 3 + 2]!));
      const p = this.atomP[i] ?? 1;
      buffers.bright.array[i] = present ? p : 0;
      buffers.ryd.array[i] = this.density?.[i] ?? 0;
      let f = 0;
      if (flying) f += 1;
      if (this.selected === i || this.active.includes(i)) f += 2;
      buffers.flag.array[i] = f;
      if (flying && movingCount < 256) {
        movers.setMatrixAt(movingCount, m.makeTranslation(x, y + 3, z));
        movingCount += 1;
      }
    }
    atomMesh.count = n;
    hit.count = n;
    dots.count = n;
    movers.count = movingCount;
    atomMesh.instanceMatrix.needsUpdate = true;
    hit.instanceMatrix.needsUpdate = true;
    dots.instanceMatrix.needsUpdate = true;
    movers.instanceMatrix.needsUpdate = true;
    buffers.bright.needsUpdate = true;
    buffers.ryd.needsUpdate = true;
    buffers.flag.needsUpdate = true;
  }

  beamLevels() {
    return this.levels;
  }

  update(delta: number): boolean {
    this.time += delta;
    this.parts.aMat.uniforms.uTime!.value = this.time;
    this.parts.sMat.uniforms.uTime!.value = this.time;
    this.parts.bMat.uniforms.uTime!.value = this.time;
    let rest = true;
    if (this.mover.active) {
      this.mover.update(delta);
      // Keep the occupancy in step with the atoms that have landed.
      const plan = this.plan;
      if (plan && this.animOcc) {
        plan.atom.forEach((from, k) => {
          if (this.mover.arrived.has(from) && !this.applied.has(k)) {
            this.applied.add(k);
            this.animOcc![from] = 0;
            this.animOcc![plan.toSite[k]!] = 1;
          }
        });
      }
      this.refresh();
      rest = false;
    }
    if (this.density && this.density.some((v) => v > 0.04)) rest = rest && !ambientMotionAllowed();
    return rest && !ambientMotionAllowed();
  }

  dispose() {
    const p = this.parts;
    p.atomMesh.geometry.dispose();
    p.aMat.dispose();
    p.hit.geometry.dispose();
    (p.hit.material as THREE.Material).dispose();
    p.dots.geometry.dispose();
    (p.dots.material as THREE.Material).dispose();
    p.fociMesh.geometry.dispose();
    p.fociMat.dispose();
    p.cones.geometry.dispose();
    (p.cones.material as THREE.Material).dispose();
    p.movers.geometry.dispose();
    (p.movers.material as THREE.Material).dispose();
    p.surfMat.dispose();
    p.heightTex.dispose();
    p.surfaceMesh.geometry.dispose();
    p.shellMesh.geometry.dispose();
    p.sMat.dispose();
    p.blockadeMesh.geometry.dispose();
    p.bMat.dispose();
    p.slm.texture.dispose();
  }
}
