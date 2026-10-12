import * as THREE from "three";
import type { RenderScheduler } from "./RenderScheduler";
import type { PartRegistry } from "./PartRegistry";
import { resolveWaypoints, dotSprite, type SignalWaypoint } from "./route";
import { ambientMotionAllowed } from "@lab-sc/systems/motion";

/**
 * One leg of the circuit, and what the fluid is while it is on that leg.
 *
 * Colour is a property of the leg rather than of the carrier because the point
 * being made is that the *same* atoms change state as they go round: liquid
 * ³He arriving at the boundary, dissolved ³He climbing the dilute line, ³He
 * vapour leaving the still. A single-coloured loop would read as a conveyor
 * belt, which is precisely the wrong picture.
 */
export type CirculationLeg = {
  id: string;
  colour: string;
  waypoints: SignalWaypoint[];
  /** A label for the leg, shown by the sequence rather than in the scene. */
  label: string;
};

export type CirculationSpec = {
  id: string;
  legs: CirculationLeg[];
  /** Carriers on the loop at once. */
  carriers?: number;
  /** Tube radius for the drawn circuit. */
  radius?: number;
};

type Leg = {
  spec: CirculationLeg;
  curve: THREE.CatmullRomCurve3;
  /** Start and end of this leg as a fraction of the whole loop. */
  from: number;
  to: number;
  colour: THREE.Color;
};

/**
 * Continuous circulation around a closed circuit.
 *
 * `SignalRunner` animates one carrier along one open route, and when Cooper
 * pairs needed showing it was right to teach it a paired carrier rather than
 * build a second system — a pair is still one thing travelling one path. That
 * argument does not reach this far. The helium circuit is closed, has no start
 * or finish, carries many atoms at once, and changes the fluid's state at
 * specific points along the way. None of that fits "a pulse, from here to
 * there", so it gets its own object — one that borrows `SignalRunner`'s actual
 * good idea, which is resolving the route from live part positions.
 *
 * Speed is driven by the modelled circulation rate, so turning the still heater
 * down visibly slows the loop. Under reduced motion the circuit is drawn and
 * the carriers are parked.
 */
export class CirculationRunner {
  private group = new THREE.Group();
  private legs: Leg[] = [];
  private carriers: THREE.Points | null = null;
  private positions: Float32Array | null = null;
  private colours: Float32Array | null = null;
  private phases: number[] = [];
  private tubes: THREE.Mesh[] = [];
  private radius = 0.02;
  /** Loops per second. */
  private speed = 0.09;
  private active = false;

  constructor(
    private scene: THREE.Scene,
    private registry: PartRegistry,
    private scheduler: RenderScheduler,
  ) {
    this.group.name = "circulation-layer";
    this.group.renderOrder = 14;
    scene.add(this.group);
  }

  /** Builds the circuit from the parts currently mounted. */
  show(spec: CirculationSpec): boolean {
    this.clear();
    this.radius = spec.radius ?? 0.02;

    const built: { spec: CirculationLeg; curve: THREE.CatmullRomCurve3; length: number }[] = [];
    for (const leg of spec.legs) {
      const points = resolveWaypoints(this.registry, leg.waypoints);
      if (points.length < 2) continue;
      const curve = new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.35);
      built.push({ spec: leg, curve, length: curve.getLength() });
    }
    if (built.length === 0) return false;

    // Carriers move at a constant speed through the machine rather than a
    // constant fraction per leg, so a long cable run does not race past while
    // a short one crawls. Legs therefore own a slice of the cycle proportional
    // to their real length.
    const total = built.reduce((sum, leg) => sum + leg.length, 0);
    let cursor = 0;
    for (const leg of built) {
      const share = leg.length / total;
      const colour = new THREE.Color(leg.spec.colour);
      this.legs.push({
        spec: leg.spec,
        curve: leg.curve,
        from: cursor,
        to: cursor + share,
        colour,
      });
      cursor += share;

      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(leg.curve, 120, this.radius, 8, false),
        new THREE.MeshBasicMaterial({
          color: colour,
          transparent: true,
          opacity: 0.22,
          toneMapped: false,
          depthWrite: false,
        }),
      );
      tube.renderOrder = 14;
      this.tubes.push(tube);
      this.group.add(tube);
    }

    const count = spec.carriers ?? 42;
    this.positions = new Float32Array(count * 3);
    this.colours = new Float32Array(count * 3);
    this.phases = Array.from({ length: count }, (_, i) => i / count);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(this.positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(this.colours, 3));
    this.carriers = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        size: this.radius * 5,
        map: dotSprite(),
        alphaTest: 0.2,
        vertexColors: true,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.carriers.renderOrder = 16;
    this.group.add(this.carriers);

    this.active = true;
    this.place();
    this.scheduler.invalidate();
    return true;
  }

  /**
   * Sets the loop rate from the modelled ³He circulation.
   *
   * Deliberately compressed: the usable range spans a factor of about eighty,
   * and mapping that linearly onto animation speed would give a loop that is
   * either invisible or a blur at the ends. The cube root keeps the change
   * legible in both directions while preserving the ordering, and the readout
   * beside it states the real number.
   */
  setRate(molPerSecond: number) {
    const nominal = 1e-4;
    const ratio = Math.max(molPerSecond, 0) / nominal;
    this.speed = 0.09 * Math.cbrt(Math.max(ratio, 1e-3));
    if (this.active) this.scheduler.invalidate();
  }

  /** Called once per frame by the viewer. True when nothing is moving. */
  update(delta: number): boolean {
    if (!this.active) return true;
    if (!ambientMotionAllowed()) return true;
    const step = delta * this.speed;
    for (let i = 0; i < this.phases.length; i += 1) {
      this.phases[i] = (this.phases[i]! + step) % 1;
    }
    this.place();
    return false;
  }

  private place() {
    if (!this.carriers || !this.positions || !this.colours) return;
    const point = new THREE.Vector3();
    for (let i = 0; i < this.phases.length; i += 1) {
      const t = this.phases[i]!;
      const leg = this.legFor(t);
      if (!leg) continue;
      const local = (t - leg.from) / Math.max(leg.to - leg.from, 1e-6);
      leg.curve.getPointAt(THREE.MathUtils.clamp(local, 0, 1), point);
      this.positions.set([point.x, point.y, point.z], i * 3);
      this.colours.set([leg.colour.r, leg.colour.g, leg.colour.b], i * 3);
    }
    this.carriers.geometry.attributes.position!.needsUpdate = true;
    this.carriers.geometry.attributes.color!.needsUpdate = true;
  }

  private legFor(t: number): Leg | undefined {
    for (const leg of this.legs) if (t >= leg.from && t < leg.to) return leg;
    return this.legs[this.legs.length - 1];
  }

  /** World-space bounds of the whole circuit, so the camera can frame it. */
  bounds(): THREE.Sphere | null {
    if (this.legs.length === 0) return null;
    const points: THREE.Vector3[] = [];
    for (const leg of this.legs) points.push(...leg.curve.getPoints(24));
    const box = new THREE.Box3().setFromPoints(points);
    if (box.isEmpty()) return null;
    return box.getBoundingSphere(new THREE.Sphere());
  }

  get isRunning() {
    return this.active;
  }

  clear() {
    if (!this.active && this.legs.length === 0) return;
    for (const tube of this.tubes) {
      tube.geometry.dispose();
      (tube.material as THREE.Material).dispose();
    }
    this.tubes = [];
    if (this.carriers) {
      this.carriers.geometry.dispose();
      (this.carriers.material as THREE.Material).dispose();
      this.carriers = null;
    }
    this.group.clear();
    this.legs = [];
    this.positions = null;
    this.colours = null;
    this.phases = [];
    this.active = false;
    this.scheduler.invalidate();
  }

  dispose() {
    this.clear();
    this.group.removeFromParent();
    this.scene.remove(this.group);
  }
}
