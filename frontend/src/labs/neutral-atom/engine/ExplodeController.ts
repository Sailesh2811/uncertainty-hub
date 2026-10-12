import * as THREE from "three";
import type { RenderScheduler } from "./RenderScheduler";
import type { PartRegistry } from "./PartRegistry";

export type ExplodeRule = {
  partId: string;
  /** Direction of travel, in the part's parent space. Normalised on use. */
  axis: [number, number, number];
  /** Full travel distance at amount = 1. */
  distance: number;
  /** Parts with a lower order start moving first. */
  order: number;
};

type Tracked = {
  object: THREE.Object3D;
  rest: THREE.Vector3;
  offset: THREE.Vector3;
};

/**
 * Exploded views.
 *
 * Stripping the machine down is the brief's first major interaction, and it
 * has a hard requirement attached: the model must not be swapped for another
 * one. So nothing is added or removed here — every part keeps its identity and
 * simply travels along an authored vector, which means the user can watch a
 * shield leave its plate and knows exactly where it came from.
 *
 * Ordering is staggered by `order` so the assembly peels apart from the
 * outside in, rather than everything sliding at once.
 */
export class ExplodeController {
  private tracked = new Map<string, Tracked>();
  private rules: ExplodeRule[] = [];
  private amount = 0;
  private timeline: gsap.core.Timeline | null = null;

  constructor(
    private registry: PartRegistry,
    private scheduler: RenderScheduler,
  ) {}

  /** Installs the rule set for the current stage. */
  setRules(rules: ExplodeRule[]) {
    this.collapseImmediately();
    this.tracked.clear();
    this.rules = [...rules].sort((a, b) => a.order - b.order);

    for (const rule of this.rules) {
      const object = this.registry.object(rule.partId);
      if (!object) continue;
      this.tracked.set(rule.partId, {
        object,
        rest: object.position.clone(),
        offset: new THREE.Vector3(...rule.axis).normalize().multiplyScalar(rule.distance),
      });
    }
  }

  get value() {
    return this.amount;
  }

  get isExploded() {
    return this.amount > 0.01;
  }

  /**
   * Animates toward `amount` (0 assembled, 1 fully apart).
   *
   * The stagger is expressed as a per-part delay rather than separate tweens
   * so a mid-flight change of direction cannot leave parts stranded.
   */
  setAmount(amount: number, options: { duration?: number; stagger?: number } = {}) {
    const target = THREE.MathUtils.clamp(amount, 0, 1);
    const duration = options.duration ?? 0.9;
    const stagger = options.stagger ?? 0.045;

    this.timeline?.kill();
    const timeline = this.scheduler.timeline({
      onComplete: () => {
        this.amount = target;
        this.registry.invalidateBounds();
        this.timeline = null;
      },
    });

    // Expanding peels outside-in; collapsing reverses, so the innermost part
    // is home before the shell closes over it.
    const expanding = target > this.amount;
    const ordered = expanding ? this.rules : [...this.rules].reverse();

    ordered.forEach((rule, index) => {
      const entry = this.tracked.get(rule.partId);
      if (!entry) return;
      const destination = entry.rest.clone().addScaledVector(entry.offset, target);
      timeline.to(
        entry.object.position,
        {
          x: destination.x,
          y: destination.y,
          z: destination.z,
          duration,
          ease: expanding ? "power2.out" : "power2.inOut",
        },
        index * stagger,
      );
    });

    if (ordered.length === 0) {
      this.amount = target;
      this.scheduler.invalidate();
    }
    this.timeline = timeline;
    this.amount = target;
  }

  toggle(options?: { duration?: number; stagger?: number }) {
    this.setAmount(this.isExploded ? 0 : 1, options);
    return this.isExploded;
  }

  /** Snaps everything home with no animation — used when swapping stages. */
  collapseImmediately() {
    this.timeline?.kill();
    this.timeline = null;
    for (const entry of this.tracked.values()) entry.object.position.copy(entry.rest);
    this.amount = 0;
    this.registry.invalidateBounds();
    this.scheduler.invalidate();
  }

  dispose() {
    this.collapseImmediately();
    this.tracked.clear();
    this.rules = [];
  }
}
