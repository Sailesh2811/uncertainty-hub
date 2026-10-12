import * as THREE from "three";
import { ambientMotionAllowed } from "@lab-ti/systems/motion";

/**
 * Scientific annotation markers that live inside the scene.
 *
 * The sprite approach, constant-pixel sizing, facing fade and screen-space
 * picking all come from the Anatomy reference, which got these right: sprites
 * occlude correctly against the depth buffer for free, and projecting a
 * handful of marker positions is far cheaper than raycasting a mesh on every
 * pointer move.
 *
 * What changed for quantum hardware:
 *   - anchors bind to a *part*, not a hand-authored coordinate, so a marker
 *     follows its component when the assembly explodes;
 *   - markers draw as a ring with a leader tick rather than a filled dot, to
 *     read as an instrument annotation rather than a web pin;
 *   - hit radius grows on coarse pointers, so a phone gets a real touch target;
 *   - the resting pulse is suppressed under `prefers-reduced-motion`.
 */

export type HotspotAnchor =
  | { kind: "object"; partId: string; offset?: THREE.Vector3 }
  | { kind: "local"; position: THREE.Vector3 };

export type HotspotSpec = {
  id: string;
  label: string;
  color: string;
  anchor: HotspotAnchor;
};

type Marker = {
  spec: HotspotSpec;
  ring: THREE.Sprite;
  pulse: THREE.Sprite;
  /** Object whose world position drives the marker, when anchored to a part. */
  follow: THREE.Object3D | null;
  localAnchor: THREE.Vector3;
  /** Facing/occlusion fade, 0–1. */
  opacity: number;
  /** Hover + selection emphasis, 0–1. */
  emphasis: number;
};

const TAU = Math.PI * 2;
/**
 * Markers float along the view ray toward the camera. This leaves the
 * on-screen position untouched while buying depth clearance, so a marker on a
 * flat plate is not nibbled by the plate it labels — yet a part genuinely in
 * front still occludes it.
 */
const VIEW_LIFT = 0.22;
/** The selection ring beats briefly and then rests, so an open panel does not
 *  hold the render loop awake indefinitely. */
const PULSE_SECONDS = 3.6;

export class HotspotLayer {
  private readonly followQuat = new THREE.Quaternion();
  /**
   * Room scale: the markers stand on top of their parts and never fade for
   * facing away. The facing fade suits a single assembly, where a marker on
   * the far side is genuinely behind it; in a room, a part left of centre is
   * not "behind" anything, and a marker at a part's centre is inside it.
   */
  private room = false;
  private readonly offsetScratch = new THREE.Vector3();
  private markers: Marker[] = [];
  private group = new THREE.Group();
  private haloTexture: THREE.Texture;
  private pixelScale = 0.02;
  private time = 0;
  private selectedAt = -PULSE_SECONDS;
  private lastSelectedId: string | null = null;
  private visible = true;

  private readonly world = new THREE.Vector3();
  private readonly toCamera = new THREE.Vector3();
  private readonly outward = new THREE.Vector3();
  private readonly center = new THREE.Vector3();
  private readonly projected = new THREE.Vector3();
  private readonly cameraWorld = new THREE.Vector3();
  private readonly lift = new THREE.Vector3();

  constructor(private scene: THREE.Scene) {
    this.group.name = "hotspot-layer";
    this.group.renderOrder = 20;
    this.haloTexture = haloTexture();
    scene.add(this.group);
  }

  get list(): readonly Marker[] {
    return this.markers;
  }

  /** Rebuilds the marker set. `resolve` maps a part id to its scene object. */
  set(specs: HotspotSpec[], resolve: (partId: string) => THREE.Object3D | undefined) {
    this.clear();
    for (const spec of specs) {
      const ring = new THREE.Sprite(
        new THREE.SpriteMaterial({
          // Colour is baked into the texture, so no tint here.
          map: reticleTexture(spec.color),
          transparent: true,
          depthWrite: false,
          depthTest: true,
          sizeAttenuation: false,
          toneMapped: false,
          // Bias the billboard toward the camera so the surface it annotates
          // cannot eat into it.
          polygonOffset: true,
          polygonOffsetFactor: -4,
          polygonOffsetUnits: -12,
        }),
      );
      ring.renderOrder = 22;

      const pulse = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.haloTexture,
          color: new THREE.Color(spec.color),
          transparent: true,
          opacity: 0,
          depthWrite: false,
          depthTest: false,
          sizeAttenuation: false,
          toneMapped: false,
        }),
      );
      pulse.renderOrder = 21;

      let follow: THREE.Object3D | null = null;
      const localAnchor = new THREE.Vector3();
      if (spec.anchor.kind === "object") {
        follow = resolve(spec.anchor.partId) ?? null;
        // Builders often place geometry in world coordinates under a group
        // left at the origin, so the group's own position says nothing about
        // where the part is. Anchor to the centre of the part's geometry,
        // stored relative to the group so the marker still travels with it
        // in the strip-down view.
        if (follow) localAnchor.copy(this.partCentre(follow, this.room));
        if (spec.anchor.offset) localAnchor.add(spec.anchor.offset);
      } else {
        localAnchor.copy(spec.anchor.position);
      }

      this.group.add(pulse, ring);
      this.markers.push({ spec, ring, pulse, follow, localAnchor, opacity: 0, emphasis: 0 });
    }
    this.applyScale();
  }

  /**
   * The centre of a part's bounding box, in the part's own orientation and
   * relative to its origin. Cables and fibres are leads to other parts, not
   * the part, so tube geometry is left out of the box.
   */
  private partCentre(object: THREE.Object3D, onTop = false): THREE.Vector3 {
    object.updateWorldMatrix(true, true);
    const box = new THREE.Box3();
    const meshBox = new THREE.Box3();
    object.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (!mesh.isMesh || !mesh.geometry || mesh.userData.beam) return;
      if (mesh.geometry.type === "TubeGeometry") return;
      // An instanced mesh's own box is one instance at its origin.
      if ((mesh as THREE.InstancedMesh).isInstancedMesh) return;
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      meshBox.copy(mesh.geometry.boundingBox!).applyMatrix4(mesh.matrixWorld);
      box.union(meshBox);
    });
    if (box.isEmpty()) return new THREE.Vector3();
    const origin = new THREE.Vector3();
    object.getWorldPosition(origin);
    const inverse = new THREE.Quaternion();
    object.getWorldQuaternion(inverse).invert();
    const centre = box.getCenter(new THREE.Vector3());
    if (onTop) centre.y = box.max.y + 0.08;
    return centre.sub(origin).applyQuaternion(inverse);
  }

  /** Keeps markers at a constant on-screen size regardless of zoom. */
  setPixelSize(pixels: number, viewportHeight: number, fovDegrees: number) {
    const fov = THREE.MathUtils.degToRad(fovDegrees);
    this.pixelScale = 2 * (pixels / Math.max(viewportHeight, 1)) * Math.tan(fov / 2);
    this.applyScale();
  }

  /** Switches between room-scale and assembly-scale marker placement. */
  setRoomScale(room: boolean) {
    this.room = room;
  }

  setVisible(visible: boolean) {
    this.visible = visible;
    this.group.visible = visible;
  }

  private applyScale() {
    for (const marker of this.markers) {
      const scale = this.pixelScale * (1 + marker.emphasis * 0.34) * (0.78 + 0.22 * marker.opacity);
      marker.ring.scale.setScalar(scale);
    }
  }

  /**
   * Per-frame update. Returns false while values are still easing, so the
   * render loop knows to schedule another frame.
   */
  update(
    camera: THREE.PerspectiveCamera,
    delta: number,
    selectedId: string | null,
    hoveredId: string | null,
  ): boolean {
    if (!this.visible || this.markers.length === 0) return true;
    this.time += delta;

    camera.getWorldPosition(this.cameraWorld);
    this.center.set(0, 0, 0);
    for (const marker of this.markers) {
      marker.follow?.getWorldPosition(this.world);
      this.center.add(marker.follow ? this.world : marker.localAnchor);
    }
    this.center.divideScalar(this.markers.length);

    if (selectedId !== this.lastSelectedId) {
      this.lastSelectedId = selectedId;
      this.selectedAt = this.time;
    }
    const beating = ambientMotionAllowed() && this.time - this.selectedAt < PULSE_SECONDS;

    let settled = true;
    // Frame-rate independent easing, except under reduced motion, where the
    // marker snaps to its target. A 300ms fade is small, but "reduced motion"
    // is a request for state changes rather than transitions, and honouring
    // it only for the large movements would be a half-measure.
    const ease = ambientMotionAllowed() ? 1 - Math.exp(-delta * 12) : 1;

    for (const marker of this.markers) {
      if (marker.follow) {
        marker.follow.getWorldPosition(this.world);
        // The offset is authored in the part's own orientation, so a marker
        // on a rack's front panel stays on the front panel however the rack
        // is turned. Rotation only: a stage mid match-cut is scaled, and its
        // markers should not swing out with the scale.
        marker.follow.getWorldQuaternion(this.followQuat);
        this.world.add(this.offsetScratch.copy(marker.localAnchor).applyQuaternion(this.followQuat));
      } else {
        this.world.copy(marker.localAnchor);
      }

      // Float toward the camera: same pixel, more depth clearance.
      this.lift.copy(this.cameraWorld).sub(this.world);
      const span = this.lift.length();
      if (span > 1e-4) this.lift.multiplyScalar(VIEW_LIFT / span);
      else this.lift.set(0, 0, 0);
      marker.ring.position.copy(this.world).add(this.lift);
      marker.pulse.position.copy(marker.ring.position);

      // Fade markers that have rotated to the far side of the assembly.
      this.outward.copy(marker.ring.position).sub(this.center);
      const radius = this.outward.length();
      this.toCamera.copy(this.cameraWorld).sub(marker.ring.position).normalize();
      const facing = radius > 1e-4 ? this.outward.divideScalar(radius).dot(this.toCamera) : 1;
      const target = this.room ? 1 : THREE.MathUtils.smoothstep(facing, -0.35, 0.15);

      const active = marker.spec.id === selectedId || marker.spec.id === hoveredId;
      const emphasisTarget = active ? 1 : 0;

      if (Math.abs(target - marker.opacity) > 0.002) settled = false;
      if (Math.abs(emphasisTarget - marker.emphasis) > 0.002) settled = false;
      marker.opacity += (target - marker.opacity) * ease;
      marker.emphasis += (emphasisTarget - marker.emphasis) * ease;

      const material = marker.ring.material;
      material.opacity = (0.55 + marker.opacity * 0.45) * (0.72 + marker.emphasis * 0.28);
      marker.ring.visible = marker.opacity > 0.02;

      if (marker.emphasis > 0.01) {
        marker.pulse.visible = true;
        if (beating || marker.spec.id === hoveredId) {
          const beat = (this.time * 0.8) % 1;
          marker.pulse.material.opacity = marker.emphasis * marker.opacity * (1 - beat) * 0.7;
          marker.pulse.scale.setScalar(this.pixelScale * (1.2 + beat * 1.7));
          settled = false;
        } else {
          marker.pulse.material.opacity = marker.emphasis * marker.opacity * 0.4;
          marker.pulse.scale.setScalar(this.pixelScale * 1.75);
        }
      } else if (marker.pulse.visible) {
        marker.pulse.visible = false;
      }
    }

    this.applyScale();
    return settled;
  }

  /**
   * Screen-space picking: a projection per marker, no mesh raycast.
   * `radius` is in CSS pixels and should grow for touch input.
   */
  pick(
    x: number,
    y: number,
    camera: THREE.PerspectiveCamera,
    width: number,
    height: number,
    radius = 22,
  ): HotspotSpec | null {
    if (!this.visible) return null;
    let best: HotspotSpec | null = null;
    let bestDistance = radius;
    for (const marker of this.markers) {
      if (marker.opacity < 0.3) continue;
      this.projected.copy(marker.ring.position).project(camera);
      if (this.projected.z > 1) continue;
      const px = (this.projected.x * 0.5 + 0.5) * width;
      const py = (-this.projected.y * 0.5 + 0.5) * height;
      const distance = Math.hypot(px - x, py - y);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = marker.spec;
      }
    }
    return best;
  }

  /** Canvas-pixel position of a marker, for placing a DOM callout. */
  screenPosition(id: string, camera: THREE.PerspectiveCamera, width: number, height: number) {
    const marker = this.markers.find((item) => item.spec.id === id);
    if (!marker) return null;
    this.projected.copy(marker.ring.position).project(camera);
    return {
      x: (this.projected.x * 0.5 + 0.5) * width,
      y: (-this.projected.y * 0.5 + 0.5) * height,
      opacity: marker.opacity,
      behind: this.projected.z > 1,
    };
  }

  clear() {
    for (const marker of this.markers) {
      // Each reticle owns its texture, so it has to be released with it.
      marker.ring.material.map?.dispose();
      marker.ring.material.dispose();
      marker.pulse.material.dispose();
    }
    this.markers = [];
    this.group.clear();
  }

  dispose() {
    this.clear();
    this.haloTexture.dispose();
    this.group.removeFromParent();
    this.scene.remove(this.group);
  }
}

/**
 * A survey reticle on its own pale ground, drawn per marker.
 *
 * A sprite's colour tint multiplies the entire texture, so one shared image
 * cannot carry both a pale backing disc and a coloured ring — tinting it turns
 * the whole marker into a solid blob. Baking each marker's colour into its own
 * small canvas is what lets the reticle stay a reticle.
 *
 * The backing disc matters on a light ground: a hollow outline that works over
 * a dark machine disappears entirely over cream, so the marker brings the
 * contrast it needs with it.
 */
function reticleTexture(hex: string): THREE.Texture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const c = size / 2;
  const colour = new THREE.Color(hex);
  const rgb = `${Math.round(colour.r * 255)}, ${Math.round(colour.g * 255)}, ${Math.round(colour.b * 255)}`;

  ctx.beginPath();
  ctx.arc(c, c, size * 0.335, 0, TAU);
  ctx.fillStyle = "rgba(253, 250, 244, 0.9)";
  ctx.fill();

  ctx.strokeStyle = `rgba(${rgb}, 0.95)`;
  ctx.lineWidth = size * 0.062;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.3, 0, TAU);
  ctx.stroke();

  ctx.fillStyle = `rgba(${rgb}, 1)`;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.1, 0, TAU);
  ctx.fill();

  ctx.strokeStyle = `rgba(${rgb}, 0.85)`;
  ctx.lineWidth = size * 0.038;
  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * TAU + Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(angle) * size * 0.38, c + Math.sin(angle) * size * 0.38);
    ctx.lineTo(c + Math.cos(angle) * size * 0.47, c + Math.sin(angle) * size * 0.47);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Soft expanding halo used for hover and selection emphasis. */
function haloTexture(): THREE.Texture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const c = size / 2;
  const gradient = ctx.createRadialGradient(c, c, size * 0.12, c, c, size * 0.5);
  gradient.addColorStop(0, "rgba(255, 255, 255, 0)");
  gradient.addColorStop(0.55, "rgba(255, 255, 255, 0.55)");
  gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(c, c, c, 0, TAU);
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
