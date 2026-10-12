import * as THREE from "three";
import type { PartRegistry } from "./PartRegistry";

/**
 * A route through the machine, expressed as parts rather than as coordinates.
 *
 * This is the idea that makes the animated paths honest. A route built from
 * literal positions is a drawing of where a signal goes; a route built from the
 * world positions of registered parts *is* where it goes — so when a part
 * travels in an exploded view, the route travels with it, and a waypoint that
 * names a part which is not in the current stage simply drops out instead of
 * leaving a line hanging in space.
 */
export type SignalWaypoint =
  | { kind: "part"; partId: string; offset?: [number, number, number] }
  | { kind: "point"; position: [number, number, number] };

/** Resolves waypoints against the live scene. Unknown parts are skipped. */
export function resolveWaypoints(
  registry: PartRegistry,
  waypoints: SignalWaypoint[],
): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  const scratch = new THREE.Vector3();
  for (const waypoint of waypoints) {
    if (waypoint.kind === "point") {
      out.push(new THREE.Vector3(...waypoint.position));
      continue;
    }
    const object = registry.object(waypoint.partId);
    if (!object) continue;
    object.getWorldPosition(scratch);
    const point = scratch.clone();
    if (waypoint.offset) point.add(new THREE.Vector3(...waypoint.offset));
    out.push(point);
  }
  return out;
}

/**
 * A soft radial dot, for particle systems.
 *
 * `THREE.Points` renders hard squares without one. Shared and flagged so stage
 * teardown leaves it alone — it outlives every stage that uses it.
 */
let dot: THREE.Texture | null = null;
export function dotSprite(): THREE.Texture {
  if (dot) return dot;
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.45, "rgba(255,255,255,0.85)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.userData.shared = true;
  dot = texture;
  return texture;
}

export function disposeDotSprite() {
  dot?.dispose();
  dot = null;
}
