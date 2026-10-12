import * as THREE from "three";
import { ambientMotionAllowed } from "@lab-ti/systems/motion";
import { quality } from "@lab-ti/systems/quality";

/**
 * Neutral atoms streaming from the oven through the loading region.
 *
 * A particle field, not a simulation: atoms leave the nozzle with a spread of
 * speeds and a small angular divergence (an oven makes a broad beam,
 * roughly cosine distributed), drift as grey points, and where they cross the
 * photoionization beams a fraction are ionized and turn violet. Atoms are
 * mostly not ionized: a trap is loaded by a tiny fraction of the flux, which
 * is why loading takes seconds and why the oven runs hot. The one that is
 * caught stays as a bright point at the crossing.
 *
 * Speeds are drawn to read well at scene scale, not scaled to the real
 * 300 m/s thermal speed.
 */
export class AtomicBeamField {
  readonly points: THREE.Points;
  private positions: Float32Array;
  private colors: Float32Array;
  private velocities: Float32Array;
  private age: Float32Array;
  private ionised: Uint8Array;
  private count: number;
  private origin: THREE.Vector3;
  private direction: THREE.Vector3;
  private crossing: THREE.Vector3;
  private crossingRadius: number;
  private ionisingOn = true;
  private rate = 1;

  constructor(options: { origin: THREE.Vector3; target: THREE.Vector3; crossingRadius: number }) {
    this.count = Math.round(260 * quality().particleScale);
    this.origin = options.origin.clone();
    this.crossing = options.target.clone();
    this.direction = options.target.clone().sub(options.origin).normalize();
    this.crossingRadius = options.crossingRadius;
    this.positions = new Float32Array(this.count * 3);
    this.colors = new Float32Array(this.count * 3);
    this.velocities = new Float32Array(this.count * 3);
    this.age = new Float32Array(this.count);
    this.ionised = new Uint8Array(this.count);
    for (let i = 0; i < this.count; i += 1) this.respawn(i, Math.random());

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(this.positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(this.colors, 3));
    const material = new THREE.PointsMaterial({
      size: 0.09,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      sizeAttenuation: true,
      toneMapped: false,
    });
    this.points = new THREE.Points(geometry, material);
    this.points.frustumCulled = false;
    this.points.name = "atomic-beam-field";
  }

  /** Turns the photoionization light on or off (the lasers can be dimmed to show the difference). */
  setIonising(on: boolean) {
    this.ionisingOn = on;
  }

  /** Oven temperature as a relative flux, 0 to 2. */
  setRate(rate: number) {
    this.rate = rate;
  }

  private respawn(i: number, phase: number) {
    const spread = 0.12;
    const speed = 1.4 + Math.random() * 1.2;
    const dir = this.direction
      .clone()
      .add(new THREE.Vector3((Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread))
      .normalize();
    const travel = this.origin.distanceTo(this.crossing) * 1.8;
    this.positions.set(
      [this.origin.x + dir.x * travel * phase, this.origin.y + dir.y * travel * phase, this.origin.z + dir.z * travel * phase],
      i * 3,
    );
    this.velocities.set([dir.x * speed, dir.y * speed, dir.z * speed], i * 3);
    this.ionised[i] = 0;
    this.age[i] = 0;
    this.colors.set([0.46, 0.43, 0.4], i * 3);
  }

  update(delta: number): boolean {
    if (!ambientMotionAllowed()) return true;
    const limit = this.origin.distanceTo(this.crossing) * 2.0;
    for (let i = 0; i < this.count; i += 1) {
      const k = i * 3;
      this.positions[k] = this.positions[k]! + this.velocities[k]! * delta * this.rate;
      this.positions[k + 1] = this.positions[k + 1]! + this.velocities[k + 1]! * delta * this.rate;
      this.positions[k + 2] = this.positions[k + 2]! + this.velocities[k + 2]! * delta * this.rate;
      const dx = this.positions[k]! - this.crossing.x;
      const dy = this.positions[k + 1]! - this.crossing.y;
      const dz = this.positions[k + 2]! - this.crossing.z;
      const inside = dx * dx + dy * dy + dz * dz < this.crossingRadius * this.crossingRadius;
      if (inside && !this.ionised[i] && this.ionisingOn && Math.random() < delta * 2.2) {
        this.ionised[i] = 1;
        this.colors.set([0.43, 0.16, 0.85], k);
        // An ion is pulled by the trap field and stops being part of the beam.
        this.velocities[k] = this.velocities[k]! * 0.1;
        this.velocities[k + 1] = this.velocities[k + 1]! * 0.1;
        this.velocities[k + 2] = this.velocities[k + 2]! * 0.1;
        this.age[i] = 0;
      }
      if (this.ionised[i]) {
        this.age[i] = this.age[i]! + delta;
        if (this.age[i]! > 1.6) this.respawn(i, 0);
      } else if (this.origin.distanceTo(new THREE.Vector3(this.positions[k]!, this.positions[k + 1]!, this.positions[k + 2]!)) > limit) {
        this.respawn(i, 0);
      }
    }
    (this.points.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.points.geometry.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    return false;
  }

  dispose() {
    this.points.geometry.dispose();
    (this.points.material as THREE.Material).dispose();
  }
}
