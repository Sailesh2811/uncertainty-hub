import * as THREE from "three";
import type { RenderScheduler } from "./RenderScheduler";
import type { PartRegistry } from "./PartRegistry";
import { ambientMotionAllowed } from "@lab-sc/systems/motion";
import { resolveWaypoints, type SignalWaypoint } from "./route";

export type { SignalWaypoint };

export type SignalPathSpec = {
  id: string;
  /** Control pulses travel inward, readout returns outward. */
  direction: "inbound" | "outbound";
  colour: string;
  waypoints: SignalWaypoint[];
  /**
   * `pair` draws two carriers travelling together. Used for Cooper-pair
   * tunnelling, where a single dot would quietly contradict the whole point
   * of the accompanying explanation.
   */
  pulse?: "single" | "pair";
  /** Route width; a nanoscale path wants a finer line than a cable run. */
  radius?: number;
  /** Seconds per traversal, roughly. */
  speed?: number;
};

type ActivePath = {
  spec: SignalPathSpec;
  curve: THREE.CatmullRomCurve3;
  line: THREE.Mesh;
  pulse: THREE.Mesh;
  glow: THREE.Sprite;
  progress: number;
  material: THREE.MeshBasicMaterial;
};

/**
 * Animates a pulse along the physical route a signal actually takes.
 *
 * The point this exists to make is concrete: a quantum gate is not an
 * abstraction that happens somewhere unspecified. It is a shaped microwave
 * pulse that leaves a named instrument, travels a named cable, is attenuated
 * at named stages and is answered by a named resonator. So the path is built
 * from the world positions of registered components rather than from a
 * decorative arc — if a part moves in an exploded view, the route moves with
 * it, because the route IS the parts.
 *
 * Under reduced motion the pulse does not travel; the route is drawn statically
 * and the leg under discussion is emphasised instead.
 */
export class SignalRunner {
  private active: ActivePath | null = null;
  private group = new THREE.Group();
  private speed = 0.28;
  private looping = true;

  constructor(
    private scene: THREE.Scene,
    private registry: PartRegistry,
    private scheduler: RenderScheduler,
  ) {
    this.group.name = "signal-layer";
    this.group.renderOrder = 15;
    scene.add(this.group);
  }

  /** Resolves waypoints against the live scene and shows the route. */
  show(spec: SignalPathSpec): boolean {
    this.clear();
    const points = resolveWaypoints(this.registry, spec.waypoints);
    if (points.length < 2) return false;

    const curve = new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.35);
    const colour = new THREE.Color(spec.colour);

    // The route is drawn as a thin tube rather than a line: WebGL cannot vary
    // line width, so a THREE.Line renders as a one-pixel hairline that
    // disappears against a busy machine. A tube also reads as something the
    // signal travels through rather than as an annotation drawn on top.
    const geometry = new THREE.TubeGeometry(curve, 200, spec.radius ?? 0.022, 6, false);
    const material = new THREE.MeshBasicMaterial({
      color: colour,
      transparent: true,
      opacity: 0.34,
      toneMapped: false,
      depthTest: false,
      depthWrite: false,
    });
    const line = new THREE.Mesh(geometry, material);
    line.renderOrder = 15;

    const carrierRadius = (spec.radius ?? 0.022) * 3.2;
    const pulse = new THREE.Group() as unknown as THREE.Mesh;
    const carrierMaterial = new THREE.MeshBasicMaterial({
      color: colour,
      toneMapped: false,
      depthTest: false,
    });
    const carrierGeometry = new THREE.SphereGeometry(carrierRadius, 14, 12);
    const offsets = spec.pulse === "pair" ? [-carrierRadius * 1.5, carrierRadius * 1.5] : [0];
    for (const offset of offsets) {
      const carrier = new THREE.Mesh(carrierGeometry, carrierMaterial);
      carrier.position.x = offset;
      pulse.add(carrier);
    }
    pulse.renderOrder = 17;

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTexture(),
        color: colour,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
        depthTest: false,
        toneMapped: false,
      }),
    );
    glow.scale.setScalar(carrierRadius * 8);
    glow.renderOrder = 16;

    this.group.add(line, pulse, glow);
    this.active = { spec, curve, line, pulse, glow, progress: 0, material };
    this.speed = spec.speed ?? 0.28;

    if (!ambientMotionAllowed()) {
      // Park the pulse at the destination rather than animating it.
      this.place(spec.direction === "outbound" ? 0 : 1);
    }
    this.scheduler.invalidate();
    return true;
  }

  /** Called once per frame by the viewer. Returns true when nothing is moving. */
  update(delta: number): boolean {
    if (!this.active) return true;
    if (!ambientMotionAllowed()) return true;

    this.active.progress += delta * this.speed;
    if (this.active.progress > 1) {
      if (!this.looping) {
        this.active.progress = 1;
        this.place(1);
        return true;
      }
      this.active.progress -= 1;
    }
    this.place(this.active.progress);
    return false;
  }

  private place(t: number) {
    const path = this.active;
    if (!path) return;
    // Outbound signals run the curve backwards — a readout returns along the
    // route it came in on.
    const u = path.spec.direction === "outbound" ? 1 - t : t;
    const point = path.curve.getPointAt(THREE.MathUtils.clamp(u, 0, 1));
    path.pulse.position.copy(point);
    path.glow.position.copy(point);
    // A gentle pulse in the trail so the direction of travel is legible.
    path.material.opacity = 0.26 + 0.16 * Math.sin(t * Math.PI * 4);
  }



  clear() {
    if (!this.active) return;
    this.active.line.geometry.dispose();
    this.active.material.dispose();
    this.active.pulse.traverse((child) => {
      const mesh = child as THREE.Mesh;
      mesh.geometry?.dispose();
      const material = mesh.material as THREE.Material | undefined;
      material?.dispose();
    });
    this.active.glow.material.dispose();
    this.group.clear();
    this.active = null;
    this.scheduler.invalidate();
  }

  get isRunning() {
    return this.active !== null;
  }

  /**
   * World-space bounds of the active route, so the camera can frame the whole
   * journey rather than whichever component the step happens to name.
   */
  bounds(): THREE.Sphere | null {
    if (!this.active) return null;
    const box = new THREE.Box3().setFromPoints(this.active.curve.getPoints(48));
    if (box.isEmpty()) return null;
    return box.getBoundingSphere(new THREE.Sphere());
  }

  dispose() {
    this.clear();
    glowSprite?.dispose();
    glowSprite = null;
    this.group.removeFromParent();
    this.scene.remove(this.group);
  }
}

let glowSprite: THREE.Texture | null = null;
function glowTexture(): THREE.Texture {
  if (glowSprite) return glowSprite;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "rgba(255,255,255,0.95)");
  gradient.addColorStop(0.3, "rgba(255,255,255,0.35)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  glowSprite = new THREE.CanvasTexture(canvas);
  glowSprite.colorSpace = THREE.SRGBColorSpace;
  return glowSprite;
}
