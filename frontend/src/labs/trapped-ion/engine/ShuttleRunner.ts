import * as THREE from "three";
import { ambientMotionAllowed } from "@lab-ti/systems/motion";
import { minimumJerk } from "@lab-ti/physics/shuttling";

/**
 * Moves a marker along a route of points with a minimum-jerk profile and a
 * pause at each stop, the way a crystal is shuttled between zones.
 *
 * The motion is shown slowed down: real transport takes tens of microseconds,
 * which would be invisible. `slowdown` reports by how much, so the interface
 * can say so instead of implying the ions crawl.
 */
export class ShuttleRunner {
  private stops: THREE.Vector3[] = [];
  private legs: THREE.Curve<THREE.Vector3>[] = [];
  private leg = 0;
  private t = 0;
  private pause = 0;
  private legSeconds = 2.4;
  /** Real duration of one leg in seconds, for the slowdown readout. */
  realLegSeconds = 60e-6;
  /** Fires when a stop is reached, with its index in the route. */
  onArrive: ((index: number) => void) | null = null;
  readonly position = new THREE.Vector3();

  setRoute(stops: THREE.Vector3[], bends: (THREE.Vector3 | null)[] = []) {
    this.stops = stops;
    this.legs = [];
    for (let i = 0; i < stops.length - 1; i += 1) {
      const bend = bends[i];
      this.legs.push(
        bend
          ? new THREE.QuadraticBezierCurve3(stops[i]!.clone(), bend.clone(), stops[i + 1]!.clone())
          : new THREE.LineCurve3(stops[i]!.clone(), stops[i + 1]!.clone()),
      );
    }
    this.leg = 0;
    this.t = 0;
    this.pause = 0.5;
    if (stops[0]) this.position.copy(stops[0]);
  }

  get slowdown() {
    return this.legSeconds / this.realLegSeconds;
  }

  get stopIndex() {
    return this.leg;
  }

  update(delta: number): boolean {
    if (this.legs.length === 0) return true;
    if (!ambientMotionAllowed()) {
      this.position.copy(this.stops[0]!);
      return true;
    }
    if (this.pause > 0) {
      this.pause -= delta;
      return false;
    }
    this.t += delta / this.legSeconds;
    if (this.t >= 1) {
      this.position.copy(this.stops[this.leg + 1]!);
      this.onArrive?.(this.leg + 1);
      this.leg += 1;
      this.t = 0;
      this.pause = 0.7;
      if (this.leg >= this.legs.length) {
        this.leg = 0;
        this.pause = 1.4;
        this.position.copy(this.stops[0]!);
        this.onArrive?.(0);
      }
      return false;
    }
    this.legs[this.leg]!.getPoint(minimumJerk(this.t), this.position);
    return false;
  }
}
