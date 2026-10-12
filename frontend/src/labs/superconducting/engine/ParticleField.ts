import * as THREE from "three";
import type { RenderScheduler } from "./RenderScheduler";
import { dotSprite } from "./route";
import { ambientMotionAllowed } from "@lab-sc/systems/motion";

/**
 * Two populations of particles either side of a movable interface, with a
 * trickle crossing from one to the other.
 *
 * Kept subject-agnostic on purpose — the engine is not supposed to know what
 * helium is. What it knows is: a cylinder, a horizontal plane inside it, a
 * dense population above and a sparse one below, and a migration rate. The
 * controller supplies the physics and the colours.
 *
 * The thing this exists to show cannot be drawn as a static picture. A phase
 * boundary looks like a line until you watch particles cross it and notice that
 * the population above never empties and the one below never fills — the
 * crossing is a steady state, not a drain. That is why it animates, and it is
 * also why `mixed` exists: raise the temperature past the point where the two
 * phases are distinct and the interface has to actually dissolve, or the
 * picture would keep asserting a boundary that is no longer there.
 */
export type ParticleFieldSpec = {
  /** Inner radius of the vessel the particles live in. */
  radius: number;
  /** Floor and roof of the fluid column, in the stage's space. */
  floor: number;
  roof: number;
  upper: { colour: string; count: number; size: number };
  lower: { colour: string; count: number; size: number };
  /** Particles crossing the interface per second. */
  crossingRate?: number;
};

export type ParticleFieldState = {
  /** Interface height as a fraction of the column, 0 floor → 1 roof. */
  interfaceFraction: number;
  /** False dissolves the interface and lets the populations interpenetrate. */
  separated: boolean;
  /** Scales the crossing rate, e.g. with circulation. */
  activity: number;
};

type Population = {
  points: THREE.Points;
  positions: Float32Array;
  /** Per-particle drift, so the fluid is never a frozen lattice. */
  drift: Float32Array;
  count: number;
};

/** How far a particle wanders before it is folded back into its own phase. */
const DRIFT_SPEED = 0.055;

export class ParticleField {
  private group = new THREE.Group();
  private upper: Population | null = null;
  private lower: Population | null = null;
  private interfaceMesh: THREE.Mesh | null = null;
  private spec: ParticleFieldSpec | null = null;
  private state: ParticleFieldState = {
    interfaceFraction: 0.55,
    separated: true,
    activity: 1,
  };
  /** Eased so a slider drag moves the boundary rather than teleporting it. */
  private shownFraction = 0.55;
  private shownMix = 0;

  constructor(
    private scene: THREE.Scene,
    private scheduler: RenderScheduler,
  ) {
    this.group.name = "particle-field";
    scene.add(this.group);
  }

  build(spec: ParticleFieldSpec) {
    this.clear();
    this.spec = spec;

    this.upper = this.population(spec.upper.colour, spec.upper.count, spec.upper.size);
    this.lower = this.population(spec.lower.colour, spec.lower.count, spec.lower.size);
    this.group.add(this.upper.points, this.lower.points);

    // The interface itself: a disc, drawn faintly and from both sides. It is a
    // real surface with real surface tension, not a construction line.
    const interfaceMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color(spec.upper.colour).lerp(new THREE.Color(spec.lower.colour), 0.5),
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      toneMapped: false,
      depthWrite: false,
    });
    this.interfaceMesh = new THREE.Mesh(
      new THREE.CircleGeometry(spec.radius * 0.985, 48),
      interfaceMaterial,
    );
    this.interfaceMesh.rotation.x = -Math.PI / 2;
    this.interfaceMesh.renderOrder = 12;
    this.interfaceMesh.name = "phase-boundary-surface";
    this.group.add(this.interfaceMesh);

    this.shownFraction = this.state.interfaceFraction;
    this.shownMix = this.state.separated ? 0 : 1;
    this.redistribute(true);
    this.scheduler.invalidate();
  }

  setState(state: Partial<ParticleFieldState>) {
    this.state = { ...this.state, ...state };
    this.scheduler.invalidate();
  }

  /** The world height of the interface, for anchoring an annotation to it. */
  interfaceY(): number {
    if (!this.spec) return 0;
    return this.spec.floor + (this.spec.roof - this.spec.floor) * this.shownFraction;
  }

  update(delta: number): boolean {
    if (!this.spec || !this.upper || !this.lower) return true;

    // Chase the target so a slider drag reads as the liquid finding its level.
    const targetMix = this.state.separated ? 0 : 1;
    const easedFraction = approach(this.shownFraction, this.state.interfaceFraction, delta, 1.8);
    const easedMix = approach(this.shownMix, targetMix, delta, 1.1);
    const settling =
      Math.abs(easedFraction - this.shownFraction) > 1e-5 ||
      Math.abs(easedMix - this.shownMix) > 1e-5;
    this.shownFraction = easedFraction;
    this.shownMix = easedMix;

    if (!ambientMotionAllowed()) {
      if (settling) this.redistribute(true);
      return !settling;
    }

    this.drift(delta);
    this.redistribute(false);
    return false;
  }

  private drift(delta: number) {
    if (!this.spec) return;
    for (const population of [this.upper, this.lower]) {
      if (!population) continue;
      const { positions, drift, count } = population;
      for (let i = 0; i < count; i += 1) {
        const o = i * 3;
        positions[o] = positions[o]! + drift[o]! * delta * DRIFT_SPEED;
        positions[o + 1] = positions[o + 1]! + drift[o + 1]! * delta * DRIFT_SPEED;
        positions[o + 2] = positions[o + 2]! + drift[o + 2]! * delta * DRIFT_SPEED;
      }
    }
  }

  /**
   * Folds every particle back into the band its phase occupies.
   *
   * Doing this each frame rather than clamping at build time is what makes the
   * boundary move: raise the interface and the upper population is squeezed
   * into a thinner band while the lower one expands into the space it left,
   * which is exactly what happens in the pot.
   */
  private redistribute(reseed: boolean) {
    const spec = this.spec;
    if (!spec || !this.upper || !this.lower) return;

    const column = spec.roof - spec.floor;
    const interfaceY = spec.floor + column * this.shownFraction;
    const mix = this.shownMix;

    // When mixed, both populations occupy the whole column — there is one
    // fluid and nowhere for a boundary to be.
    const upperFloor = THREE.MathUtils.lerp(interfaceY, spec.floor, mix);
    const lowerRoof = THREE.MathUtils.lerp(interfaceY, spec.roof, mix);

    this.fold(this.upper, spec.radius, upperFloor, spec.roof, reseed);
    this.fold(this.lower, spec.radius, spec.floor, lowerRoof, reseed);

    if (this.interfaceMesh) {
      this.interfaceMesh.position.y = interfaceY;
      const material = this.interfaceMesh.material as THREE.MeshBasicMaterial;
      material.opacity = 0.34 * (1 - mix);
      this.interfaceMesh.visible = material.opacity > 0.01;
    }

    for (const population of [this.upper, this.lower]) {
      population.points.geometry.attributes.position!.needsUpdate = true;
    }
  }

  private fold(
    population: Population,
    radius: number,
    floor: number,
    roof: number,
    reseed: boolean,
  ) {
    const { positions, drift, count } = population;
    const span = Math.max(roof - floor, 1e-4);
    for (let i = 0; i < count; i += 1) {
      const o = i * 3;
      let x = positions[o]!;
      let y = positions[o + 1]!;
      let z = positions[o + 2]!;

      if (reseed || !Number.isFinite(y)) {
        const angle = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * radius * 0.94;
        x = Math.cos(angle) * r;
        z = Math.sin(angle) * r;
        y = floor + Math.random() * span;
      } else {
        // Wrap vertically: a particle leaving the top of its band re-enters at
        // the bottom, so the population is conserved. In the fluid it is
        // conserved too — this is a closed loop, and an emptying phase would
        // be a lie about the mechanism.
        if (y > roof) y = floor + ((y - floor) % span);
        if (y < floor) y = roof - ((roof - y) % span);
        // Reflect off the vessel wall.
        const rr = Math.hypot(x, z);
        if (rr > radius * 0.94) {
          const scale = (radius * 0.94) / Math.max(rr, 1e-6);
          x *= scale;
          z *= scale;
          drift[o] = -drift[o]!;
          drift[o + 2] = -drift[o + 2]!;
        }
      }

      positions[o] = x;
      positions[o + 1] = y;
      positions[o + 2] = z;
    }
  }

  private population(colour: string, count: number, size: number): Population {
    const positions = new Float32Array(count * 3);
    const drift = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i += 1) drift[i] = Math.random() * 2 - 1;
    // Bias the vertical drift so the fluid reads as circulating rather than
    // jittering in place.
    for (let i = 0; i < count; i += 1) drift[i * 3 + 1] = (Math.random() * 2 - 1) * 1.6;

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const points = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        color: new THREE.Color(colour),
        size,
        map: dotSprite(),
        alphaTest: 0.2,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    points.renderOrder = 11;
    return { points, positions, drift, count };
  }

  clear() {
    for (const population of [this.upper, this.lower]) {
      if (!population) continue;
      population.points.geometry.dispose();
      (population.points.material as THREE.Material).dispose();
    }
    if (this.interfaceMesh) {
      this.interfaceMesh.geometry.dispose();
      (this.interfaceMesh.material as THREE.Material).dispose();
      this.interfaceMesh = null;
    }
    this.upper = null;
    this.lower = null;
    this.spec = null;
    this.group.clear();
    this.scheduler.invalidate();
  }

  dispose() {
    this.clear();
    this.group.removeFromParent();
    this.scene.remove(this.group);
  }
}

/** Frame-rate-independent exponential approach. */
function approach(current: number, target: number, delta: number, rate: number): number {
  return target + (current - target) * Math.exp(-rate * delta);
}
