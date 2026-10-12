import * as THREE from "three";

/**
 * Recursively releases every GPU resource under `root`.
 *
 * Adapted from the Anatomy reference, widened to cover lines, points and
 * sprites (the quantum scene uses all three: wiring is drawn as lines, the
 * lattice as points, hotspots as sprites) and to skip textures that are still
 * referenced elsewhere.
 */
export function disposeObject(root: THREE.Object3D, keep?: ReadonlySet<THREE.Texture>) {
  root.traverse((child) => {
    const geometry = (child as Partial<THREE.Mesh>).geometry;
    geometry?.dispose();

    const material = (child as Partial<THREE.Mesh>).material;
    if (!material) return;
    const materials = Array.isArray(material) ? material : [material];
    for (const entry of materials) {
      // Materials from the shared cache outlive any single stage; disposing
      // one here would leave the next stage rendering against a freed program.
      if (entry.userData?.shared) continue;
      for (const value of Object.values(entry)) {
        if (value instanceof THREE.Texture && !keep?.has(value) && !value.userData?.shared) {
          value.dispose();
        }
      }
      entry.dispose();
    }
  });
}

/** Detaches `root` from its parent and disposes it. */
export function destroyObject(root: THREE.Object3D, keep?: ReadonlySet<THREE.Texture>) {
  root.removeFromParent();
  disposeObject(root, keep);
}
