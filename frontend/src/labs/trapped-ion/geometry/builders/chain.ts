import * as THREE from "three";
import { tagPart } from "@lab-ti/engine/PartRegistry";
import type { LiveInput, LiveView } from "@lab-ti/engine/LiveView";
import { CHAIN, ROD_TRAP, SURFACE_TRAP, surfaceGeometry } from "@lab-ti/config/defaults";
import { SPECIES } from "@lab-ti/data/species";
import { laser, type LaserId } from "@lab-ti/data/lasers";
import { quality } from "@lab-ti/systems/quality";
import { exploration } from "@lab-ti/systems/ExplorationStore";
import { sim } from "@lab-ti/systems/SimulationStore";
import type { Rect } from "@lab-ti/physics/potentials";
import { material } from "../materials";
import { rod, slab, labelSprite } from "../primitives";
import { makeBeam, beamGeometry } from "../beams";
import { ionMaterial, ionQuad } from "../shaders/ion";
import { PORTS, portDirection } from "../specs/lab.spec";
import { ION_IDS } from "@lab-ti/data/components/ion";
import { ambientMotionAllowed } from "@lab-ti/systems/motion";

/**
 * The ion chain where it really is: over the trap, at one scene unit to six
 * micrometres, and at that scale everywhere on the stage.
 *
 * Ion positions come straight from the equilibrium solver, so changing the
 * axial frequency or the number of ions moves the ions to where the force
 * balance puts them. Nothing is zoomed to fit: the scale readout is true for
 * the ions, the electrodes under them and the beams alike, and the camera
 * home backs off for a longer chain instead.
 *
 * Surface form: the chain floats at the RF null, `surfaceGeometry().height`
 * (51 µm) above the chip, over the middle DC segment and between the two RF
 * rails, all drawn from the same rectangles the potential model evaluates (as
 * `trap.ts` does). Only a slice of the die around the chain is shown, cut
 * where the frame ends. Rod form: the four rods of `ROD_TRAP` stand 250 µm
 * from the axis, far outside the chain; they are drawn where they are, so in
 * the home view they are only the edges of the picture.
 *
 * Beams lie in the horizontal plane through the ions, parallel to the chip,
 * and arrive along the directions of the chamber windows they come through
 * (`lab.spec.ts` PORTS): cooling on the front-left window at 45 degrees to
 * the axis, the Raman pair crossing at 90 degrees from the two front
 * diagonal windows so their difference wavevector lies along the axis, and
 * the focused addressing arm on the Raman arm's window. The collection
 * objective is the vacuum stage's objective, drawn smaller than life and
 * nearer than life over the chain, with its light cone at the real
 * collection angle.
 *
 * Ions are drawn much larger than life: a real ion is a few angstroms across.
 */

/** Metres per scene unit on this stage. Matches `stages.ts`. */
export const CHAIN_UNIT = 6e-6;
const U = 1 / CHAIN_UNIT;
const MAX = CHAIN.maxCount;

/** Every placement on the stage, in chain units unless a name says otherwise. */
const LAYOUT = {
  /** Half-extent of the die slice along the axis: the middle DC segment and three each side. */
  sliceHalfX: 3.5 * SURFACE_TRAP.segmentPitch * U,
  /** Half-extent across the axis: rails, the ground-plane gap and enough ground plane to reach the horizon. */
  sliceHalfZ: (SURFACE_TRAP.centreWidth / 2 + SURFACE_TRAP.railWidth + 12e-6) * U + 40,
  /** Silicon shown under the metal, cut where the slice ends. */
  dieDepth: 4,
  /** Gold electrode thickness, about 2 µm. */
  metal: 0.32,
  /**
   * The potential model treats the rails and the DC strip as touching. A
   * drawn gap of about 2 µm keeps them apart on screen; segment gaps are the
   * model's own (segment pitch minus segment length).
   */
  drawnGap: 0.35,
  /** Gap between each RF rail and the outer ground plane, as `trap.ts` draws it. */
  groundGap: 12e-6 * U,
  /** Rod radius, as `trap.ts` draws it (0.95 trap units of 200 µm). */
  rodRadius: 190e-6 * U,
  rodHalfLength: 140,
  /** How far upstream of its target a beam starts, and how far past it it runs. */
  beamReach: 14,
  beamExit: 4,
  /** Where along each beam its marker sits, upstream of the target. */
  markerUpstream: 6.5,
  /**
   * Beams are drawn at a third of their real width (`beamDrawn`), or the light
   * would hide the ions: the addressing waist alone is nearly the ion spacing.
   * The cooling beam is really tens of micrometres across and would fill the
   * frame, so it is drawn narrow and faint through the middle of the chain.
   */
  beamDrawn: 0.35,
  coolingRadius: 0.14,
  coolingLevel: 0.45,
  ramanRadius: 0.08,
  ramanGlobalLevel: 0.6,
  /**
   * The collection objective. Real numerical apertures are 0.4 to 0.6; 0.5
   * here. The lens is set much closer than life (the real working distance is
   * millimetres) and scaled to subtend the right angle from that distance.
   */
  na: 0.5,
  objectiveFrontY: 7,
};

/** Light enters through a window and travels towards the centre. */
const BEAM_WINDOWS = {
  cooling: PORTS.cooling,
  /** The wide Raman arm, shared with the cooling window. */
  ramanGlobal: PORTS.cooling,
  /** The focused Raman arms, 90 degrees from the global one, from the addressing objective. */
  ramanFocused: PORTS.addressing,
  addressing: PORTS.addressing,
} as const;

const travel = (port: number) => portDirection(port).negate();

/** The chip's top surface (under the metal), in chain units: the ions are at y = 0. */
const CHIP_TOP = -surfaceGeometry().height * U;

/** The vacuum stage's objective (barrel radii, length and lens radius), as proportions of its lens. */
const OBJECTIVE_SHAPE = { lens: 0.8, barrelBottom: 1.15, barrelTop: 1.0, barrelLength: 2.2, lensThickness: 0.06 };

const inkOf = (key: Parameters<typeof material>[0]) => `#${material(key).color.getHexString()}`;

export function CHAIN_HOME() {
  const c = sim.derived().chain;
  let half = 0.5;
  for (let i = 0; i < c.n; i += 1) half = Math.max(half, Math.abs(c.zM[i]!) * U);
  const rodForm = exploration.get().trapForm === "rod";
  // The rail and the inspector cover about half the width of a laptop screen,
  // so the chain is fitted to the middle half of the frame, not the whole of it.
  const distance = Math.max(10, half * 3.8 + 4);
  // From the front and above, so the chip and its rails run away behind the
  // chain and the beams from the two front windows cross it as an open X.
  const dir = new THREE.Vector3(0.15, 0.62, 1).normalize();
  const target = new THREE.Vector3(0, rodForm ? 0 : -1.0, 0);
  return { position: target.clone().addScaledVector(dir, distance), target };
}

export function buildChain(): THREE.Group {
  const species = SPECIES[sim.get().species];
  const root = new THREE.Group();
  root.name = "chain-stage";

  // ----------------------------------------------------------- trap context
  const surface = buildSurfaceSlice();
  // Where each ion would touch down on the chip: a faint mark straight below it.
  const footprints: THREE.Mesh[] = [];
  const footMaterial = new THREE.MeshBasicMaterial({ color: material("anodised").color, transparent: true, opacity: 0.35, depthWrite: false });
  const footGeometry = new THREE.CircleGeometry(0.22, 20);
  for (let i = 0; i < MAX; i += 1) {
    const f = new THREE.Mesh(footGeometry, footMaterial);
    f.rotation.x = -Math.PI / 2;
    f.visible = false;
    surface.add(f);
    footprints.push(f);
  }
  const rods = buildRods();
  const form = exploration.get().trapForm;
  surface.visible = form === "surface";
  rods.visible = form === "rod";
  root.add(surface, rods);

  // ------------------------------------------------------------------ chain
  const chain = new THREE.Group();
  tagPart(chain, "ion-chain", true);
  root.add(chain);

  const quad = ionQuad();
  const coolingColour = laser(species.cooling.laser).color;
  const ions: IonRef[] = [];
  for (let i = 0; i < MAX; i += 1) {
    const g = new THREE.Group();
    tagPart(g, ION_IDS[i]!, true);
    const mat = ionMaterial(coolingColour, i / MAX);
    const halo = new THREE.Mesh(quad, mat);
    halo.renderOrder = 5;
    halo.frustumCulled = false;
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
    // A small solid core so the ion has a surface for lighting and picking.
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, quality().sphereSegments, Math.max(8, quality().sphereSegments / 2)),
      new THREE.MeshBasicMaterial({ color: material("ceramic").color, toneMapped: false }),
    );
    g.add(halo, core, hit);
    g.visible = false;
    chain.add(g);
    ions.push({ group: g, mat, core, hit });
  }

  // Mode arrows above the ions, part of the crystal.
  const modes = new THREE.Group();
  tagPart(modes, "normal-modes", true);
  const arrows: THREE.Group[] = [];
  for (let i = 0; i < MAX; i += 1) {
    const a = new THREE.Group();
    const shaft = rod({ radius: 0.03, length: 1, material: "darkSteel" });
    shaft.rotation.z = Math.PI / 2;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 10), material("darkSteel"));
    head.rotation.z = -Math.PI / 2;
    head.position.x = 0.5;
    a.add(shaft, head);
    a.visible = false;
    modes.add(a);
    arrows.push(a);
  }
  chain.add(modes);

  // ------------------------------------------------------------------ beams
  // Each beam set is one tagged group whose origin sits on its beam, a little
  // upstream of the ions, so its marker lands on the light. The beams inside
  // are untagged and drawn in the group's own frame.
  // A microwave gate has no beam to draw; the pair is then shown in Raman light.
  const gateLaser: LaserId = species.gate.laser && laser(species.gate.laser).style !== "ribbon" ? species.gate.laser : "raman-355";
  const beamSet = (id: string) => {
    const g = new THREE.Group();
    tagPart(g, id, true);
    root.add(g);
    return g;
  };
  const coolingGroup = beamSet("cooling-beam");
  const cooling = makeBeam({ id: "cooling", laser: species.cooling.laser, points: [new THREE.Vector3(), new THREE.Vector3(1, 0, 0)], radius: LAYOUT.coolingRadius, level: LAYOUT.coolingLevel });
  coolingGroup.add(cooling);

  const ramanGroup = beamSet("raman-beams");
  const ramanGlobal = makeBeam({ id: "raman-global", laser: gateLaser, points: [new THREE.Vector3(), new THREE.Vector3(1, 0, 0)], radius: LAYOUT.ramanRadius, level: LAYOUT.ramanGlobalLevel });
  const ramanA = makeBeam({ id: "raman-a", laser: gateLaser, points: [new THREE.Vector3(), new THREE.Vector3(1, 0, 0)], radius: LAYOUT.ramanRadius });
  const ramanB = makeBeam({ id: "raman-b", laser: gateLaser, points: [new THREE.Vector3(), new THREE.Vector3(1, 0, 0)], radius: LAYOUT.ramanRadius });
  ramanGroup.add(ramanGlobal, ramanA, ramanB);

  const addressGroup = beamSet("addressing-beam");
  const address = makeBeam({ id: "address", laser: gateLaser, points: [new THREE.Vector3(), new THREE.Vector3(1, 0, 0)], radius: 0.1 });
  addressGroup.add(address);

  // ------------------------------------------------------- collection optics
  root.add(buildObjective(coolingColour));

  root.userData.live = new ChainView(
    { surface, rods, footprints },
    ions,
    arrows,
    {
      cooling: { group: coolingGroup, mesh: cooling },
      ramanGlobal: { group: ramanGroup, mesh: ramanGlobal },
      ramanA: { group: ramanGroup, mesh: ramanA },
      ramanB: { group: ramanGroup, mesh: ramanB },
      address: { group: addressGroup, mesh: address },
    },
  );
  return root;
}

// ---------------------------------------------------------- trap context

/** A box for one electrode rectangle from the model, in chain units, inset by `inset` on its long sides. */
function electrodeBox(r: Rect, inset: { x: number; z: number }, y: number): THREE.Mesh {
  const x1 = Math.max(r.x1 * U, -LAYOUT.sliceHalfX) + inset.x;
  const x2 = Math.min(r.x2 * U, LAYOUT.sliceHalfX) - inset.x;
  const z1 = r.y1 * U + inset.z;
  const z2 = r.y2 * U - inset.z;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1, LAYOUT.metal, z2 - z1), material("electrode"));
  mesh.position.set((x1 + x2) / 2, y + LAYOUT.metal / 2, (z1 + z2) / 2);
  return mesh;
}

/**
 * A slice of the surface chip under the chain: silicon, the DC strip cut into
 * its segments, the two RF rails and the ground planes beyond them. Context,
 * not a part: it carries no tag, and selecting the trap is a stage up.
 */
function buildSurfaceSlice(): THREE.Group {
  const geo = surfaceGeometry();
  const g = new THREE.Group();
  g.name = "surface-slice";
  const top = CHIP_TOP;

  const die = slab({ width: 2 * LAYOUT.sliceHalfX, height: LAYOUT.dieDepth, depth: 2 * LAYOUT.sliceHalfZ, material: "silicon" });
  die.position.set(0, top - LAYOUT.dieDepth / 2, 0);
  g.add(die);

  // DC segments within the slice. The middle one is under the chain.
  for (const r of geo.dc) {
    if (r.x2 * U < -LAYOUT.sliceHalfX || r.x1 * U > LAYOUT.sliceHalfX) continue;
    g.add(electrodeBox(r, { x: 0, z: LAYOUT.drawnGap / 2 }, top));
  }
  // The RF rails, one each side of the DC strip.
  for (const r of geo.rf) g.add(electrodeBox(r, { x: 0, z: LAYOUT.drawnGap / 2 }, top));
  // Ground planes outside the rails.
  const railOuter = (SURFACE_TRAP.centreWidth / 2 + SURFACE_TRAP.railWidth) * U;
  for (const side of [-1, 1]) {
    const z1 = railOuter + LAYOUT.groundGap;
    const depth = LAYOUT.sliceHalfZ - z1;
    const plane = slab({ width: 2 * LAYOUT.sliceHalfX, height: LAYOUT.metal, depth, material: "electrode" });
    plane.position.set(0, top + LAYOUT.metal / 2, side * (z1 + depth / 2));
    g.add(plane);
  }

  const ink = inkOf("darkSteel");
  const railZ = (SURFACE_TRAP.centreWidth / 2 + SURFACE_TRAP.railWidth / 2) * U;
  const rfLabel = labelSprite("RF rail", { height: 0.45, color: ink });
  rfLabel.position.set(-9, top + 0.6, -railZ);
  const dcLabel = labelSprite("DC segment", { height: 0.45, color: ink });
  dcLabel.position.set(-4.5, top + 0.6, -2.4);
  const height = labelSprite(`${Math.round(geo.height * 1e6)} µm to the chip`, { height: 0.3, color: ink, align: "left" });
  height.position.set(0.2, top * 0.3, 0);
  g.add(rfLabel, dcLabel, height);
  // A plumb line from the chain to the chip, so the height reads.
  const plumb = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -0.6, 0), new THREE.Vector3(0, top + LAYOUT.metal, 0)]),
    new THREE.LineDashedMaterial({ color: material("darkSteel").color, dashSize: 0.4, gapSize: 0.3, transparent: true, opacity: 0.7 }),
  );
  plumb.computeLineDistances();
  g.add(plumb);
  return g;
}

/** The four rods of the rod trap, at their real distance from the axis. */
function buildRods(): THREE.Group {
  const g = new THREE.Group();
  g.name = "rod-context";
  const r0 = ROD_TRAP.r0 * U;
  const c = (r0 + LAYOUT.rodRadius) / Math.SQRT2;
  // Same arrangement as trap.ts: RF on one diagonal, DC on the other.
  for (const [dy, dz] of [[c, c], [-c, -c], [c, -c], [-c, c]] as const) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(LAYOUT.rodRadius, LAYOUT.rodRadius, 2 * LAYOUT.rodHalfLength, 48), material("electrode"));
    r.rotation.z = Math.PI / 2;
    r.position.set(0, dy, dz);
    g.add(r);
  }
  const ink = inkOf("darkSteel");
  // The rods are out of the home view; the note sits by the chain and says so.
  const label = labelSprite(`rods ${Math.round(ROD_TRAP.r0 * 1e6)} µm away, out of view`, { height: 0.28, color: ink, align: "left" });
  label.position.set(-3.2, 1.3, 0);
  g.add(label);
  const axis = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-LAYOUT.rodHalfLength, 0, 0), new THREE.Vector3(LAYOUT.rodHalfLength, 0, 0)]),
    new THREE.LineDashedMaterial({ color: material("darkSteel").color, dashSize: 0.5, gapSize: 0.4, transparent: true, opacity: 0.5 }),
  );
  axis.computeLineDistances();
  g.add(axis);
  return g;
}

// ------------------------------------------------------- collection optics

/**
 * The vacuum stage's objective, scaled so its front lens subtends the
 * collection angle (asin NA) from the chain, with the cone of light it takes.
 */
function buildObjective(colour: THREE.ColorRepresentation): THREE.Group {
  const g = new THREE.Group();
  tagPart(g, "collection-optics", true);
  const half = Math.asin(LAYOUT.na);
  const front = LAYOUT.objectiveFrontY;
  const lensR = front * Math.tan(half);
  const k = lensR / OBJECTIVE_SHAPE.lens;
  const length = OBJECTIVE_SHAPE.barrelLength * k;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(OBJECTIVE_SHAPE.barrelTop * k, OBJECTIVE_SHAPE.barrelBottom * k, length, 48, 1, true), material("anodised"));
  barrel.position.set(0, front + length / 2, 0);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(lensR, lensR, OBJECTIVE_SHAPE.lensThickness * k, 48), material("glass"));
  lens.position.set(0, front, 0);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(OBJECTIVE_SHAPE.barrelBottom * k, 0.12, 8, 48), material("gold"));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, front, 0);
  g.add(barrel, lens, ring);

  // The collected light: a cone from the chain to the lens rim.
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(lensR, front, 48, 1, true),
    new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
  );
  // A cone's apex is up; flip it so the apex sits on the chain.
  cone.rotation.x = Math.PI;
  cone.position.set(0, front / 2, 0);
  g.add(cone);

  const label = labelSprite(`objective, NA ${LAYOUT.na}, drawn near and small`, { height: 0.75, color: inkOf("darkSteel"), align: "left" });
  label.position.set(OBJECTIVE_SHAPE.barrelBottom * k + 0.8, front + 1.2, 0);
  g.add(label);
  return g;
}

// ----------------------------------------------------------------- live view

type IonRef = { group: THREE.Group; mat: THREE.ShaderMaterial; core: THREE.Mesh; hit: THREE.Mesh };
type BeamRef = { group: THREE.Group; mesh: THREE.Mesh };

class ChainView implements LiveView {
  private time = 0;
  private phase = 0;
  private base: Float64Array = new Float64Array(0);
  private baseY: Float64Array = new Float64Array(0);
  private amp: Float64Array = new Float64Array(0);
  private direction: "axial" | "radial" = "axial";
  private n = 0;
  /** Typical spacing, which sizes the drawn ions and arrows. */
  private size = 1;
  private modeFreq = 1;
  private selected: number | null = null;
  private bright: number[] = [];
  private activeIons: number[] = [];

  constructor(
    private context: { surface: THREE.Group; rods: THREE.Group; footprints: THREE.Mesh[] },
    private ions: IonRef[],
    private arrows: THREE.Group[],
    private beams: Record<"cooling" | "ramanGlobal" | "ramanA" | "ramanB" | "address", BeamRef>,
  ) {}

  apply(input: LiveInput) {
    const { state, derived } = input;
    this.context.surface.visible = input.form === "surface";
    this.context.rods.visible = input.form === "rod";
    const c = derived.chain;
    const n = c.n;
    this.n = n;
    this.selected = state.selectedIon;
    this.bright = state.ionP;
    this.activeIons = state.active && state.active.kind !== "init" && state.active.kind !== "detect" ? state.active.qubits : [];

    // Positions in chain units, unscaled. The zigzag, when there is one, is drawn vertically.
    this.base = Float64Array.from(c.zM, (v) => v * U);
    this.baseY = Float64Array.from(c.xM, (v) => v * U);
    const spacing = c.minSpacingM > 0 ? c.minSpacingM * U : 1.2;
    this.size = THREE.MathUtils.clamp(spacing, 0.35, 1.6);

    // Mode shape: mass-weighted eigenvector converted to displacements, peak normalised to 1.
    const dir = state.mode.direction;
    this.direction = dir;
    const modes = dir === "axial" ? c.axial : c.radial;
    const m = Math.min(state.mode.index, n - 1);
    this.modeFreq = Math.max(modes.freqs[m]!, 0.05);
    const amp = new Float64Array(n);
    let peak = 1e-9;
    for (let i = 0; i < n; i += 1) {
      amp[i] = modes.vectors[i * n + m]! / Math.sqrt(c.massesRel[i]!);
      peak = Math.max(peak, Math.abs(amp[i]!));
    }
    for (let i = 0; i < n; i += 1) amp[i] = amp[i]! / peak;
    this.amp = amp;

    // Species colours, sizes and visibility.
    for (let i = 0; i < this.ions.length; i += 1) {
      const ion = this.ions[i]!;
      ion.group.visible = i < n;
      if (i >= n) continue;
      const sp = SPECIES[c.speciesPerIon[i]!];
      ion.mat.uniforms.uColor!.value.set(laser(sp.cooling.laser).color);
      ion.mat.uniforms.uScale!.value = this.size * 0.95;
      ion.group.scale.setScalar(this.size * 0.75);
    }

    // Beams. Cooling washes over the whole chain; while a schedule plays the
    // Raman pair follows the gate's two ions and the addressing arm the pulsed one.
    const pos = (i: number) => new THREE.Vector3(this.base[i] ?? 0, this.baseY[i] ?? 0, 0);
    const centre = pos(0).add(pos(Math.max(n - 1, 0))).multiplyScalar(0.5);
    this.setBeam(this.beams.cooling, BEAM_WINDOWS.cooling, centre, LAYOUT.coolingRadius);

    const act = state.active;
    const pair = act && act.kind === "ms" && act.qubits.length === 2 ? [act.qubits[0]!, act.qubits[1]!] : state.gate.pair;
    const a = Math.min(pair[0]!, n - 1);
    const b = Math.min(pair[1]!, n - 1);
    const pa = pos(a);
    const pb = pos(b);
    const mid = pa.clone().add(pb).multiplyScalar(0.5);
    // The wide arm covers both gate ions; the focused arms land one on each.
    // The pair's marker sits upstream on the focused arms' side.
    const globalRadius = (pa.distanceTo(pb) / 2) * LAYOUT.beamDrawn + LAYOUT.ramanRadius;
    this.anchor(this.beams.ramanGlobal.group, BEAM_WINDOWS.ramanFocused, mid);
    this.place(this.beams.ramanGlobal, BEAM_WINDOWS.ramanGlobal, mid, globalRadius);
    this.place(this.beams.ramanA, BEAM_WINDOWS.ramanFocused, pa, LAYOUT.ramanRadius);
    this.place(this.beams.ramanB, BEAM_WINDOWS.ramanFocused, pb, LAYOUT.ramanRadius);

    const sel = Math.min(act && act.kind === "pulse" ? act.qubits[0]! : (state.selectedIon ?? a), n - 1);
    const waist = Math.max(state.noise.beamWaist * U * LAYOUT.beamDrawn, 0.04);
    this.setBeam(this.beams.address, BEAM_WINDOWS.addressing, pos(sel), waist);
    this.placeIons(0);
  }

  /** Sets a beam through `target` along its window's direction, its group (and marker) upstream on it. */
  private setBeam(ref: BeamRef, port: number, target: THREE.Vector3, radius: number) {
    this.anchor(ref.group, port, target);
    this.place(ref, port, target, radius);
  }

  private anchor(group: THREE.Group, port: number, target: THREE.Vector3) {
    group.position.copy(target).addScaledVector(travel(port), -LAYOUT.markerUpstream);
  }

  /** Rebuilds the beam's tube in its group's frame. */
  private place(ref: BeamRef, port: number, target: THREE.Vector3, radius: number) {
    const t = travel(port);
    const start = target.clone().addScaledVector(t, -LAYOUT.beamReach).sub(ref.group.position);
    const end = target.clone().addScaledVector(t, LAYOUT.beamExit).sub(ref.group.position);
    ref.mesh.geometry.dispose();
    ref.mesh.geometry = beamGeometry([start, end], radius, quality().beamSegments);
  }

  /** Puts ions and arrows where the current mode phase says. */
  private placeIons(t: number) {
    const swing = Math.sin(t);
    const disp = 0.22 * this.size;
    for (let i = 0; i < this.n; i += 1) {
      const ion = this.ions[i]!;
      let x = this.base[i]!;
      let y = this.baseY[i]!;
      if (this.direction === "axial") x += this.amp[i]! * disp * swing;
      else y += this.amp[i]! * disp * swing;
      ion.group.position.set(x, y, 0);
      const foot = this.context.footprints[i]!;
      foot.visible = true;
      foot.position.set(this.base[i]!, CHIP_TOP + LAYOUT.metal + 0.02, 0);
      foot.scale.setScalar(this.size);
      const u = ion.mat.uniforms;
      u.uBright!.value = this.bright[i] ?? 1;
      u.uTime!.value = this.time;
      u.uSelected!.value = this.selected === i || this.activeIons.includes(i) ? 1 : 0;
      const arrow = this.arrows[i]!;
      arrow.visible = true;
      arrow.position.set(x, y + this.size * 0.95, 0);
      const len = (Math.abs(this.amp[i]!) * 0.7 + 0.02) * this.size;
      const thick = this.size * 0.8;
      if (this.direction === "axial") arrow.rotation.set(0, 0, this.amp[i]! >= 0 ? 0 : Math.PI);
      else arrow.rotation.set(0, 0, this.amp[i]! >= 0 ? Math.PI / 2 : -Math.PI / 2);
      arrow.scale.set(len, thick, thick);
    }
    for (let i = this.n; i < this.arrows.length; i += 1) {
      this.arrows[i]!.visible = false;
      this.context.footprints[i]!.visible = false;
    }
  }

  update(delta: number): boolean {
    this.time += delta;
    if (!ambientMotionAllowed()) {
      this.placeIons(Math.PI / 2);
      return true;
    }
    // The mode swings at its own relative frequency, slowed so it can be followed.
    this.phase += delta * 1.6 * Math.sqrt(this.modeFreq);
    this.placeIons(this.phase);
    return false;
  }

  dispose() {
    for (const ion of this.ions) {
      ion.mat.dispose();
      ion.core.geometry.dispose();
      (ion.core.material as THREE.Material).dispose();
      ion.hit.geometry.dispose();
      (ion.hit.material as THREE.Material).dispose();
    }
  }
}
