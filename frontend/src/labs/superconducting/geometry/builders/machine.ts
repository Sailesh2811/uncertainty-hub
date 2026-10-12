import * as THREE from "three";
import { tagPart } from "@lab-sc/engine/PartRegistry";
import { buildCryostat } from "./cryostat";
import { buildElectronics } from "./electronics";
import { buildGasHandling } from "./gasHandling";
import { buildCompressor } from "./compressor";

/**
 * The complete machine at its outermost scale.
 *
 * Assembling the stage here rather than in the React layer keeps the rendering
 * components free of scene-construction knowledge, and gives the stage manager
 * a single builder to call when it needs to rebuild this level after the user
 * has descended and come back.
 */
export function buildMachine(): THREE.Group {
  const root = new THREE.Group();
  tagPart(root, "quantum-computer", false);
  root.add(buildCryostat());
  root.add(buildElectronics());
  root.add(buildGasHandling());
  root.add(buildCompressor());
  return root;
}

/** The establishing view: the whole installation, slightly above eye level. */
export function MACHINE_HOME() {
  return {
    position: new THREE.Vector3(8.4, 3.6, 17.6),
    target: new THREE.Vector3(-2.2, 0.1, -0.6),
  };
}
