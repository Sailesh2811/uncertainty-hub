import * as THREE from "three";
import { ambientMotionAllowed } from "@lab-na/systems/motion";
import { quality } from "@lab-na/systems/quality";

/**
 * Neutral atoms streaming from the dispenser through the cell.
 *
 * A particle field, not a simulation: atoms leave the source with a spread of
 * speeds and a small angular divergence, drift as grey points, and where they
 * cross the capture region a small fraction are caught and turn red, which is
 * the fluorescence colour of the cooling light. Almost all atoms fly straight
 * through: the MOT captures only atoms slower than a few tens of metres per
 * second out of a thermal distribution near 240 m/s, which is why loading
 * takes seconds. Speeds are drawn to read well at scene scale.
 */
export class VaporField {
  readonly points: THREE.Points;
  private positions: Float32Array;
  private colors: Float32Array;
  private velocities: Float32Array;
  private age: Float32Array;
  private caught: Uint8Array;
  private count: number;
  private origin: THREE.Vector3;
  private direction: THREE.Vector3;
  private target: THREE.Vector3;
  private captureRadius: number;
  private captureChance = 0.05;
  private rate = 1;
  private scratch = new THREE.Vector3();
  /** The wall atoms stop at: an atom on the negative side of it starts over at the source. */
  private stop: THREE.Plane | null;

  /**
   * `stop` is the glass the atoms hit, as a plane whose positive side is the
   * inside of the cell. Without one they run on to twice the source-to-target
   * distance, which on a stage drawn to scale is through the far wall.
   */
  constructor(options: { origin: THREE.Vector3; target: THREE.Vector3; captureRadius: number; size?: number; stop?: THREE.Plane }) {
    this.count = Math.round(260 * quality().particleScale);
    this.origin = options.origin.clone();
    this.target = options.target.clone();
    this.direction = options.target.clone().sub(options.origin).normalize();
    this.captureRadius = options.captureRadius;
    this.stop = options.stop?.clone() ?? null;
    this.positions = new Float32Array(this.count * 3);
    this.colors = new Float32Array(this.count * 3);
    this.velocities = new Float32Array(this.count * 3);
    this.age = new Float32Array(this.count);
    this.caught = new Uint8Array(this.count);
    for (let i = 0; i < this.count; i += 1) this.respawn(i, Math.random());

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(this.positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(this.colors, 3));
    const material = new THREE.PointsMaterial({
      size: options.size ?? 0.09,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      sizeAttenuation: true,
      toneMapped: false,
    });
    this.points = new THREE.Points(geometry, material);
    this.points.frustumCulled = false;
    this.points.name = "vapor-field";
  }

  /** Dispenser current as a relative flux, 0 to 2. */
  setRate(rate: number) {
    this.rate = rate;
  }

  /** Fraction of atoms crossing the capture region that are caught per second. */
  setCapture(perSecond: number) {
    this.captureChance = perSecond;
  }

  private respawn(i: number, phase: number) {
    const spread = 0.14;
    const speed = 1.4 + Math.random() * 1.2;
    const dir = this.direction
      .clone()
      .add(new THREE.Vector3((Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread))
      .normalize();
    // A fresh field starts spread along the stream, up to the wall if there is one.
    let travel = this.origin.distanceTo(this.target) * 1.8;
    if (this.stop) {
      const hit = new THREE.Ray(this.origin, dir).distanceToPlane(this.stop);
      if (hit !== null && hit > 0) travel = Math.min(travel, hit);
    }
    this.positions.set(
      [this.origin.x + dir.x * travel * phase, this.origin.y + dir.y * travel * phase, this.origin.z + dir.z * travel * phase],
      i * 3,
    );
    this.velocities.set([dir.x * speed, dir.y * speed, dir.z * speed], i * 3);
    this.caught[i] = 0;
    this.age[i] = 0;
    this.colors.set([0.46, 0.43, 0.4], i * 3);
  }

  update(delta: number): boolean {
    if (!ambientMotionAllowed()) return true;
    const limit = this.origin.distanceTo(this.target) * 2.0;
    for (let i = 0; i < this.count; i += 1) {
      const k = i * 3;
      this.positions[k] = this.positions[k]! + this.velocities[k]! * delta * this.rate;
      this.positions[k + 1] = this.positions[k + 1]! + this.velocities[k + 1]! * delta * this.rate;
      this.positions[k + 2] = this.positions[k + 2]! + this.velocities[k + 2]! * delta * this.rate;
      const dx = this.positions[k]! - this.target.x;
      const dy = this.positions[k + 1]! - this.target.y;
      const dz = this.positions[k + 2]! - this.target.z;
      const inside = dx * dx + dy * dy + dz * dz < this.captureRadius * this.captureRadius;
      if (inside && !this.caught[i] && Math.random() < delta * this.captureChance) {
        this.caught[i] = 1;
        this.colors.set([0.7, 0.08, 0.11], k);
        // A caught atom is pulled toward the centre and stays there for a while.
        this.velocities[k] = -dx * 0.5;
        this.velocities[k + 1] = -dy * 0.5;
        this.velocities[k + 2] = -dz * 0.5;
        this.age[i] = 0;
      }
      if (this.caught[i]) {
        this.age[i] = this.age[i]! + delta;
        if (this.age[i]! > 1.8) this.respawn(i, 0);
      } else if (
        this.scratch.set(this.positions[k]!, this.positions[k + 1]!, this.positions[k + 2]!).distanceTo(this.origin) > limit ||
        (this.stop && this.stop.distanceToPoint(this.scratch) < 0)
      ) {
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
