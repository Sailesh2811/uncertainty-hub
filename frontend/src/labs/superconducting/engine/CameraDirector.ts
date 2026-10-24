import * as THREE from "three";
import type { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { RenderScheduler } from "./RenderScheduler";
import type { PartRegistry } from "./PartRegistry";
import { prefersReducedMotion } from "@lab-sc/systems/motion";

export type CameraPose = {
  position: THREE.Vector3;
  target: THREE.Vector3;
  fov?: number;
};

export type FlyOptions = {
  duration?: number;
  ease?: string;
  /** Extra room around the framed object, as a fraction of its radius. */
  padding?: number;
  onComplete?: () => void;
};

/**
 * Camera choreography.
 *
 * The Anatomy reference never moves the camera on selection — picking a
 * hotspot only opens a panel. Here, approaching the thing you selected is the
 * core of the experience, so this owns every camera move and guarantees two
 * properties the brief requires:
 *
 *   - nothing teleports. Every move is an eased interpolation, and the
 *     orbit target travels with the camera so the model does not swing
 *     wildly through frame on the way.
 *   - the approach direction is preserved. Flying to a part keeps the user's
 *     current viewing angle where possible rather than snapping to a canned
 *     front view, so they do not lose their bearings.
 *
 * Under `prefers-reduced-motion` a move becomes an immediate cut, which is
 * the honest reading of "no animation" — the destination is still reached.
 */
/** The default zoom-out limit, in scene units; see setHome. */
const MAX_DISTANCE = 40;

export class CameraDirector {
  private active: gsap.core.Tween | null = null;
  private home: CameraPose;
  private scratchSphere = new THREE.Sphere();
  private scratchDir = new THREE.Vector3();

  constructor(
    private camera: THREE.PerspectiveCamera,
    private controls: OrbitControls,
    private scheduler: RenderScheduler,
    private registry: PartRegistry,
  ) {
    this.home = {
      position: camera.position.clone(),
      target: controls.target.clone(),
      fov: camera.fov,
    };
  }

  /** Records the current view as the reset destination. */
  setHome(pose?: Partial<CameraPose>) {
    this.home = {
      position: pose?.position?.clone() ?? this.camera.position.clone(),
      target: pose?.target?.clone() ?? this.controls.target.clone(),
      fov: pose?.fov ?? this.camera.fov,
    };
    // Zooming out stops at 40 units, which suits most stages; one whose home
    // stands further back (a long ion chain, an inner stage drawn large) gets
    // room to zoom out past its own home rather than being clamped short of it.
    this.controls.maxDistance = Math.max(MAX_DISTANCE, this.home.position.distanceTo(this.home.target) * 1.5);
  }

  get homePose(): CameraPose {
    return {
      position: this.home.position.clone(),
      target: this.home.target.clone(),
      fov: this.home.fov,
    };
  }

  /**
   * Computes a pose that frames `sphere`, approached from the direction the
   * camera is already looking from.
   */
  poseForSphere(sphere: THREE.Sphere, padding = 1.5): CameraPose {
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    // Fit by the tighter of the two axes so a wide part is not cropped
    // horizontally on a narrow viewport.
    const vertical = sphere.radius / Math.sin(fov / 2);
    const horizontalFov = 2 * Math.atan(Math.tan(fov / 2) * this.camera.aspect);
    const horizontal = sphere.radius / Math.sin(horizontalFov / 2);
    const distance = Math.max(vertical, horizontal) * padding;

    this.scratchDir.copy(this.camera.position).sub(this.controls.target);
    if (this.scratchDir.lengthSq() < 1e-6) this.scratchDir.set(0.4, 0.25, 1);
    this.scratchDir.normalize();
    // Keep a slight downward-looking bias so parts do not end up edge-on.
    if (Math.abs(this.scratchDir.y) < 0.12) {
      this.scratchDir.y = 0.18;
      this.scratchDir.normalize();
    }

    return {
      position: sphere.center.clone().addScaledVector(this.scratchDir, distance),
      target: sphere.center.clone(),
      fov: this.camera.fov,
    };
  }

  /** Frames a registered part by id. Returns false if it has no geometry. */
  focusPart(id: string, options: FlyOptions = {}): boolean {
    const bounds = this.registry.bounds(id);
    if (!bounds) return false;
    this.scratchSphere.copy(bounds);
    // Very small parts would otherwise pull the camera inside its near plane.
    this.scratchSphere.radius = Math.max(this.scratchSphere.radius, 0.08);
    this.flyTo(this.poseForSphere(this.scratchSphere, options.padding ?? 1.9), options);
    return true;
  }

  /** Returns to the recorded home view. */
  reset(options: FlyOptions = {}) {
    this.flyTo(this.homePose, { duration: 1.1, ...options });
  }

  /**
   * The single path every camera move takes.
   *
   * Damping is suspended for the duration: OrbitControls' damping fights a
   * tween on the same properties and produces a rubber-banding approach.
   */
  flyTo(pose: CameraPose, options: FlyOptions = {}) {
    this.cancel();

    const duration = options.duration ?? 1.25;
    if (prefersReducedMotion() || duration <= 0) {
      this.apply(pose);
      options.onComplete?.();
      return;
    }

    const dampingWas = this.controls.enableDamping;
    this.controls.enableDamping = false;

    const state = {
      px: this.camera.position.x,
      py: this.camera.position.y,
      pz: this.camera.position.z,
      tx: this.controls.target.x,
      ty: this.controls.target.y,
      tz: this.controls.target.z,
      fov: this.camera.fov,
    };

    this.active = this.scheduler.tween(state, {
      px: pose.position.x,
      py: pose.position.y,
      pz: pose.position.z,
      tx: pose.target.x,
      ty: pose.target.y,
      tz: pose.target.z,
      fov: pose.fov ?? this.camera.fov,
      duration,
      // A slow-in/slow-out with a long tail reads as a deliberate camera move
      // rather than a UI transition.
      ease: options.ease ?? "power3.inOut",
      onUpdate: () => {
        this.camera.position.set(state.px, state.py, state.pz);
        this.controls.target.set(state.tx, state.ty, state.tz);
        if (Math.abs(this.camera.fov - state.fov) > 1e-4) {
          this.camera.fov = state.fov;
          this.camera.updateProjectionMatrix();
        }
      },
      onComplete: () => {
        this.controls.enableDamping = dampingWas;
        this.active = null;
        options.onComplete?.();
      },
    });
  }

  /**
   * Dollies straight along the current view ray, used by the stage descent to
   * keep pushing toward a proxy without changing approach angle.
   */
  dollyTowards(point: THREE.Vector3, distance: number, options: FlyOptions = {}) {
    const direction = this.camera.position.clone().sub(point).normalize();
    this.flyTo(
      { position: point.clone().addScaledVector(direction, distance), target: point.clone() },
      options,
    );
  }

  private apply(pose: CameraPose) {
    this.camera.position.copy(pose.position);
    this.controls.target.copy(pose.target);
    if (pose.fov !== undefined && pose.fov !== this.camera.fov) {
      this.camera.fov = pose.fov;
      this.camera.updateProjectionMatrix();
    }
    this.scheduler.invalidate();
  }

  /** Stops an in-flight move, e.g. because the user grabbed the model. */
  cancel() {
    if (!this.active) return;
    this.active.kill();
    this.active = null;
    this.controls.enableDamping = true;
  }

  get isMoving() {
    return this.active !== null;
  }

  dispose() {
    this.cancel();
  }
}
