import * as THREE from "three";
import { ambientMotionAllowed } from "@lab-na/systems/motion";
import { minimumJerk } from "@lab-na/physics/transport";

/**
 * Moves many atoms at once along straight paths with a minimum-jerk profile,
 * one batch at a time, the way an AOD pair rearranges an array.
 *
 * Within a batch every move has the same displacement, so they run together.
 * The motion is shown slowed down: a real move of one lattice spacing takes
 * about 100 microseconds, which would be invisible. `slowdown` reports by how
 * much, so the interface can say so instead of implying the atoms crawl.
 */
export type MovePlan = {
  /** Source and destination positions, scene units, per move. */
  from: THREE.Vector3[];
  to: THREE.Vector3[];
  /** Index of the lattice site each moving atom starts at (for the live view to place it). */
  atom: number[];
  /** Index of the lattice site each moving atom ends at. */
  toSite: number[];
  /** Groups of indices into the move arrays that run together. */
  batches: number[][];
  /** Real duration of each batch, seconds. */
  realSeconds: number[];
};

export class ArrayMover {
  private plan: MovePlan | null = null;
  private batch = 0;
  private t = 0;
  private pause = 0;
  private secondsPerBatch = 1.1;
  /** Fires at the start of a batch with the atoms that begin moving. */
  onBatch: ((batch: number, atoms: number[]) => void) | null = null;
  /** Fires when the whole plan has been played. */
  onDone: (() => void) | null = null;
  /** Current position of each moving atom, by atom index. */
  readonly positions = new Map<number, THREE.Vector3>();
  /** Atoms that have arrived. */
  readonly arrived = new Set<number>();
  /** Atoms that have been picked up and are in flight. */
  readonly moving = new Set<number>();

  start(plan: MovePlan) {
    this.plan = plan;
    this.batch = 0;
    this.t = 0;
    this.pause = 0.35;
    this.positions.clear();
    this.arrived.clear();
    this.moving.clear();
    this.begin();
  }

  stop() {
    this.plan = null;
    this.positions.clear();
    this.arrived.clear();
    this.moving.clear();
  }

  get active() {
    return this.plan !== null;
  }

  /** Ratio between the time shown and the real time of the current plan. */
  get slowdown(): number {
    if (!this.plan) return 1;
    const real = this.plan.realSeconds.reduce((s, v) => s + v, 0);
    return real > 0 ? (this.plan.batches.length * this.secondsPerBatch) / real : 1;
  }

  private begin() {
    if (!this.plan) return;
    const atoms = (this.plan.batches[this.batch] ?? []).map((k) => this.plan!.atom[k]!);
    for (const a of atoms) this.moving.add(a);
    this.onBatch?.(this.batch, atoms);
  }

  update(delta: number): boolean {
    const plan = this.plan;
    if (!plan) return true;
    if (!ambientMotionAllowed()) {
      // Jump to the final arrangement.
      plan.atom.forEach((a, k) => {
        this.positions.set(a, plan.to[k]!.clone());
        this.arrived.add(a);
      });
      this.moving.clear();
      this.plan = null;
      this.onDone?.();
      return true;
    }
    if (this.pause > 0) {
      this.pause -= delta;
      return false;
    }
    this.t += delta / this.secondsPerBatch;
    const s = minimumJerk(Math.min(this.t, 1));
    for (const k of plan.batches[this.batch] ?? []) {
      const p = this.positions.get(plan.atom[k]!) ?? new THREE.Vector3();
      p.lerpVectors(plan.from[k]!, plan.to[k]!, s);
      this.positions.set(plan.atom[k]!, p);
    }
    if (this.t >= 1) {
      for (const k of plan.batches[this.batch] ?? []) {
        this.arrived.add(plan.atom[k]!);
        this.moving.delete(plan.atom[k]!);
      }
      this.batch += 1;
      this.t = 0;
      if (this.batch >= plan.batches.length) {
        this.plan = null;
        this.onDone?.();
        return true;
      }
      this.pause = 0.15;
      this.begin();
    }
    return false;
  }
}
