import * as THREE from "three";

/**
 * The mapping the Anatomy reference does not have.
 *
 * There, a "component" is a labelled point floating at a coordinate, so
 * nothing below the whole model can be selected or highlighted. Quantum
 * hardware is an assembly of individually addressable parts (a vacuum flange,
 * a viewport, a laser head), so the geometry builders tag every object
 * they emit with its component id and register it here.
 *
 * The registry answers four questions the rest of the engine needs:
 *   which object is this id?   (highlight, explode, isolate)
 *   which id did the user click?  (selection)
 *   how big is it, and where?     (camera framing)
 *   which objects belong under this id? (subtree operations)
 */

export const PART_ID_KEY = "componentId";

export type PartEntry = {
  id: string;
  object: THREE.Object3D;
  /** Meshes under this part, used for raycasting and material work. */
  meshes: THREE.Mesh[];
  /** True when the part should participate in click picking. */
  pickable: boolean;
};

/** Tags an object as belonging to a component. Builders call this. */
export function tagPart(object: THREE.Object3D, id: string, pickable = true): THREE.Object3D {
  object.name = id;
  object.userData[PART_ID_KEY] = id;
  object.userData.pickable = pickable;
  return object;
}

/**
 * Ids tagged on more than one object under `root`. The registry keeps the
 * last object it meets for an id, so a second tag silently replaces the first:
 * a beam tagged with its laser's id once became the laser in the registry, and
 * selecting the laser selected a line of light. Each id belongs on exactly one
 * object (tag the group, leave its pieces untagged).
 */
export function duplicateTags(root: THREE.Object3D): string[] {
  const seen = new Set<string>();
  const twice = new Set<string>();
  root.traverse((child) => {
    const id = child.userData[PART_ID_KEY];
    if (typeof id !== "string") return;
    if (seen.has(id)) twice.add(id);
    seen.add(id);
  });
  return [...twice];
}

/**
 * Walks up from a hit object to the innermost tagged ancestor, which is the
 * most specific part containing that surface. `accept` lets the caller skip
 * ancestors that are not currently selectable and keep climbing.
 */
export function resolvePartId(
  object: THREE.Object3D | null,
  accept?: (id: string) => boolean,
): string | null {
  let node: THREE.Object3D | null = object;
  while (node) {
    const id = node.userData[PART_ID_KEY];
    if (typeof id === "string" && (!accept || accept(id))) return id;
    node = node.parent;
  }
  return null;
}

export class PartRegistry {
  private entries = new Map<string, PartEntry>();
  /** Roots handed to `index()`; raycasting descends these recursively. */
  private roots: THREE.Object3D[] = [];
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private boundsCache = new Map<string, THREE.Sphere>();

  /** Indexes every tagged object under `root`. Call once after a build. */
  index(root: THREE.Object3D) {
    if (!this.roots.includes(root)) this.roots.push(root);
    if (import.meta.env?.DEV) {
      const twice = duplicateTags(root);
      if (twice.length) console.warn(`[parts] tagged on more than one object, the last wins: ${twice.join(", ")}`);
    }
    root.traverse((child) => {
      const id = child.userData[PART_ID_KEY];
      if (typeof id !== "string") return;

      const meshes: THREE.Mesh[] = [];
      child.traverse((node) => {
        if ((node as THREE.Mesh).isMesh) meshes.push(node as THREE.Mesh);
      });

      this.entries.set(id, {
        id,
        object: child,
        meshes,
        pickable: child.userData.pickable !== false,
      });
    });
  }

  has(id: string) {
    return this.entries.has(id);
  }

  get(id: string): PartEntry | undefined {
    return this.entries.get(id);
  }

  object(id: string): THREE.Object3D | undefined {
    return this.entries.get(id)?.object;
  }

  get ids(): string[] {
    return [...this.entries.keys()];
  }

  get all(): PartEntry[] {
    return [...this.entries.values()];
  }

  /** Every registered id at or below `id`, including itself. */
  subtreeIds(id: string): string[] {
    const root = this.entries.get(id)?.object;
    if (!root) return [];
    const out: string[] = [];
    for (const entry of this.entries.values()) {
      if (entry.object === root || isDescendant(entry.object, root)) out.push(entry.id);
    }
    return out;
  }

  /**
   * Raycasts the pickable set and returns the component id that was hit.
   * Coordinates are canvas-relative pixels.
   */
  pick(
    x: number,
    y: number,
    camera: THREE.Camera,
    width: number,
    height: number,
  ): { id: string; point: THREE.Vector3; instanceId?: number } | null {
    this.ndc.set((x / width) * 2 - 1, -(y / height) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, camera);
    const hits = this.raycaster.intersectObjects(this.roots, true);
    for (const hit of hits) {
      if (hit.object.visible === false) continue;
      const material = (hit.object as THREE.Mesh).material as THREE.Material | undefined;
      // A part faded out by isolation should not swallow clicks.
      if (material && "opacity" in material && (material as THREE.Material & { opacity: number }).opacity < 0.05) {
        continue;
      }
      // Climb to the innermost ancestor that is actually selectable, so a
      // decorative sub-mesh resolves to the part a user means to click.
      const id = resolvePartId(hit.object, (candidate) => this.entries.get(candidate)?.pickable === true);
      if (id) return { id, point: hit.point.clone(), ...(hit.instanceId !== undefined ? { instanceId: hit.instanceId } : {}) };
    }
    return null;
  }

  /** World-space bounding sphere, cached — used for camera framing. */
  bounds(id: string): THREE.Sphere | null {
    const cached = this.boundsCache.get(id);
    if (cached) return cached;
    const entry = this.entries.get(id);
    if (!entry) return null;
    const box = new THREE.Box3().setFromObject(entry.object);
    if (box.isEmpty()) return null;
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    this.boundsCache.set(id, sphere);
    return sphere;
  }

  /** Bounds move when parts explode; call after a transform change. */
  invalidateBounds(id?: string) {
    if (id) this.boundsCache.delete(id);
    else this.boundsCache.clear();
  }

  clear() {
    this.entries.clear();
    this.roots = [];
    this.boundsCache.clear();
  }
}

function isDescendant(node: THREE.Object3D, ancestor: THREE.Object3D): boolean {
  let current = node.parent;
  while (current) {
    if (current === ancestor) return true;
    current = current.parent;
  }
  return false;
}
