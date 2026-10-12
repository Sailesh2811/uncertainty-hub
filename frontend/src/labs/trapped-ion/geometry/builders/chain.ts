import * as THREE from "three";
import { tagPart } from "@lab-ti/engine/PartRegistry";
import type { LiveInput, LiveView } from "@lab-ti/engine/LiveView";
import { CHAIN } from "@lab-ti/config/defaults";
import { SPECIES } from "@lab-ti/data/species";
import { laser } from "@lab-ti/data/lasers";
import { quality } from "@lab-ti/systems/quality";
import { material } from "../materials";
import { rod, labelSprite } from "../primitives";
import { makeBeam, beamGeometry } from "../beams";
import { ionMaterial, ionQuad } from "../shaders/ion";
import { ION_IDS } from "@lab-ti/data/components/ion";
import { ambientMotionAllowed } from "@lab-ti/systems/motion";

/**
 * The ion chain, one scene unit about six micrometres.
 *
 * Positions come straight from the equilibrium solver, so changing the axial
 * frequency or the number of ions moves the ions to where the force balance
 * puts them, and the group is scaled to keep the whole chain in frame. Each
 * ion is its own mesh sharing one geometry, which is what lets the existing
 * picking, highlighting and marker code work on it unchanged. Ions are drawn
 * much larger than life: a real ion is a few angstroms across.
 */

export const CHAIN_UNIT = 6e-6;

export function CHAIN_HOME() {
  return { position: new THREE.Vector3(0, 5.5, 30), target: new THREE.Vector3(0, 0.6, 0) };
}

const MAX = CHAIN.maxCount;

export function buildChain(): THREE.Group {
  const root = new THREE.Group();
  tagPart(root, "ion-chain", true);

  const scaler = new THREE.Group();
  scaler.name = "chain-scaler";
  root.add(scaler);

  // The trap axis behind the chain.
  const axis = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-40, 0, 0), new THREE.Vector3(40, 0, 0)]),
    new THREE.LineDashedMaterial({ color: 0x8a7e6c, dashSize: 0.3, gapSize: 0.25, toneMapped: false, transparent: true, opacity: 0.5 }),
  );
  axis.computeLineDistances();
  root.add(axis);

  const quad = ionQuad();
  const ions: { group: THREE.Group; mat: THREE.ShaderMaterial; core: THREE.Mesh; hit: THREE.Mesh }[] = [];
  for (let i = 0; i < MAX; i += 1) {
    const g = new THREE.Group();
    tagPart(g, ION_IDS[i]!, true);
    const mat = ionMaterial(0x6d28d9, i / MAX);
    const halo = new THREE.Mesh(quad, mat);
    halo.renderOrder = 5;
    halo.frustumCulled = false;
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
    // A small solid core so the ion has a surface for lighting and picking.
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.12, quality().sphereSegments, Math.max(8, quality().sphereSegments / 2)), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
    g.add(halo, core, hit);
    g.visible = false;
    scaler.add(g);
    ions.push({ group: g, mat, core, hit });
  }

  // Beams. Their geometry is rebuilt for the current chain by the live view.
  const beams = new THREE.Group();
  const cooling = makeBeam({ id: "cooling", laser: "cool-369", points: [new THREE.Vector3(-6, 0, 6), new THREE.Vector3(6, 0, -6)], radius: 0.07, part: "cooling-beam" });
  const ramanA = makeBeam({ id: "raman-a", laser: "raman-355", points: [new THREE.Vector3(-4, 0, 6), new THREE.Vector3(0, 0, 0)], radius: 0.06, part: "raman-beams" });
  const ramanB = makeBeam({ id: "raman-b", laser: "raman-355", points: [new THREE.Vector3(4, 0, 6), new THREE.Vector3(0, 0, 0)], radius: 0.06, part: "raman-beams" });
  const address = makeBeam({ id: "address", laser: "raman-355", points: [new THREE.Vector3(0, 7, 0), new THREE.Vector3(0, 0, 0)], radius: 0.05, part: "addressing-beam" });
  beams.add(cooling, ramanA, ramanB, address);
  root.add(beams);

  // Collection optics above the chain: a cone of fluorescence into a lens.
  const optics = new THREE.Group();
  tagPart(optics, "collection-optics", true);
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(1.6, 6.4, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x6d28d9, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
  );
  cone.position.set(0, 3.5, -3.0);
  cone.rotation.x = 0.0;
  const lens = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.18, 10, 40), material("anodised"));
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, 6.8, -3.0);
  optics.add(cone, lens);
  const tagLabel = labelSprite("to the detectors", { height: 0.5, color: "#4a4338" });
  tagLabel.position.set(0, 7.8, -3.0);
  optics.add(tagLabel);
  root.add(optics);

  // Mode arrows above the ions.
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
  root.add(modes);

  root.userData.live = new ChainView(scaler, ions, arrows, { cooling, ramanA, ramanB, address });
  return root;
}

type IonRef = { group: THREE.Group; mat: THREE.ShaderMaterial; core: THREE.Mesh; hit: THREE.Mesh };

class ChainView implements LiveView {
  private time = 0;
  private phase = 0;
  private lastShape = "";
  private base: Float64Array = new Float64Array(0);
  private baseY: Float64Array = new Float64Array(0);
  private amp: Float64Array = new Float64Array(0);
  private direction: "axial" | "radial" = "axial";
  private n = 0;
  private scale = 1;
  private modeFreq = 1;
  private selected: number | null = null;
  private bright: number[] = [];
  private activeIons: number[] = [];

  constructor(
    private scaler: THREE.Group,
    private ions: IonRef[],
    private arrows: THREE.Group[],
    private beams: Record<"cooling" | "ramanA" | "ramanB" | "address", THREE.Mesh>,
  ) {}

  apply(input: LiveInput) {
    const { state, derived } = input;
    const c = derived.chain;
    const n = c.n;
    this.n = n;
    this.selected = state.selectedIon;
    this.bright = state.ionP;
    this.activeIons = state.active && state.active.kind !== "init" && state.active.kind !== "detect" ? state.active.qubits : [];

    // Positions in scene units, then scaled to fit.
    const toUnits = 1 / CHAIN_UNIT;
    let extent = 1;
    for (let i = 0; i < n; i += 1) extent = Math.max(extent, Math.abs(c.zM[i]!) * toUnits, Math.abs(c.xM[i]!) * toUnits);
    this.scale = n < 2 ? 1.2 : Math.min(2.6, 8.2 / extent);
    this.scaler.scale.setScalar(this.scale);
    this.base = Float64Array.from(c.zM, (v) => v * toUnits);
    this.baseY = Float64Array.from(c.xM, (v) => v * toUnits);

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

    // Species colours and visibility.
    for (let i = 0; i < this.ions.length; i += 1) {
      const ion = this.ions[i]!;
      ion.group.visible = i < n;
      if (i >= n) continue;
      const sp = SPECIES[c.speciesPerIon[i]!];
      ion.mat.uniforms.uColor!.value.set(laser(sp.cooling.laser).color);
      ion.mat.uniforms.uScale!.value = 1.25;
    }

    // Beams aimed at the chain: cooling across all, Raman on the gate pair, addressing on the selected ion.
    const pos = (i: number) => new THREE.Vector3(this.base[i]!, this.baseY[i]!, 0);
    const lo = pos(0).x * this.scale - 2;
    const hi = pos(n - 1).x * this.scale + 2;
    this.setBeam(this.beams.cooling, [new THREE.Vector3(lo, -0.4, 7.5), new THREE.Vector3(hi, 0.4, -7.5)], 0.07);
    // While a schedule plays, the beams follow the event: the Raman pair on the
    // gate's two ions, the addressing beam on the pulsed ion.
    const act = state.active;
    const [a, b] = act && act.kind === "ms" && act.qubits.length === 2 ? [act.qubits[0]!, act.qubits[1]!] : state.gate.pair;
    const pa = pos(a!).multiplyScalar(this.scale);
    const pb = pos(b!).multiplyScalar(this.scale);
    const mid = pa.clone().add(pb).multiplyScalar(0.5);
    this.setBeam(this.beams.ramanA, [new THREE.Vector3(mid.x - 5, mid.y, 7), mid], 0.06);
    this.setBeam(this.beams.ramanB, [new THREE.Vector3(mid.x + 5, mid.y, 7), mid], 0.06);
    const sel = act && act.kind === "pulse" ? act.qubits[0]! : (state.selectedIon ?? a!);
    const ps = pos(sel).multiplyScalar(this.scale);
    this.setBeam(this.beams.address, [new THREE.Vector3(ps.x, ps.y + 7.5, 0), ps], 0.05);
    const key = `${n}|${state.species}|${state.axialHz}|${state.mode.index}|${dir}|${state.gate.pair.join()}|${state.selectedIon}`;
    if (key !== this.lastShape) this.lastShape = key;
    this.place(0);
  }

  private setBeam(mesh: THREE.Mesh, points: THREE.Vector3[], radius: number) {
    mesh.geometry.dispose();
    mesh.geometry = beamGeometry(points, radius, quality().beamSegments);
  }

  /** Puts ions and arrows where the current mode phase says. */
  private place(t: number) {
    const swing = Math.sin(t);
    const disp = 0.55 / this.scale;
    for (let i = 0; i < this.n; i += 1) {
      const ion = this.ions[i]!;
      let x = this.base[i]!;
      let y = this.baseY[i]!;
      if (this.direction === "axial") x += this.amp[i]! * disp * swing;
      else y += this.amp[i]! * disp * swing;
      ion.group.position.set(x, y, 0);
      const u = ion.mat.uniforms;
      u.uBright!.value = this.bright[i] ?? 1;
      u.uTime!.value = this.time;
      u.uSelected!.value = this.selected === i || this.activeIons.includes(i) ? 1 : 0;
      const arrow = this.arrows[i]!;
      arrow.visible = true;
      arrow.position.set(x * this.scale, y * this.scale + 1.7, 0);
      const len = Math.abs(this.amp[i]!) * 0.7 + 0.02;
      if (this.direction === "axial") {
        arrow.rotation.set(0, 0, this.amp[i]! >= 0 ? 0 : Math.PI);
        arrow.scale.set(len, 1, 1);
      } else {
        arrow.rotation.set(0, 0, this.amp[i]! >= 0 ? Math.PI / 2 : -Math.PI / 2);
        arrow.scale.set(len, 1, 1);
      }
    }
    for (let i = this.n; i < this.arrows.length; i += 1) this.arrows[i]!.visible = false;
  }

  update(delta: number): boolean {
    this.time += delta;
    if (!ambientMotionAllowed()) {
      this.place(Math.PI / 2);
      return true;
    }
    // The mode swings at its own relative frequency, slowed so it can be followed.
    this.phase += delta * 1.6 * Math.sqrt(this.modeFreq);
    this.place(this.phase);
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
