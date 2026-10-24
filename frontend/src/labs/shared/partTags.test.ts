/** @vitest-environment jsdom */
import { test, beforeAll } from "vitest";
import assert from "node:assert/strict";
import type * as THREE from "three";

/**
 * Every stage of every lab is built here, without a renderer, and its tags
 * are checked: each component id on exactly one object, and every tagged id a
 * component the lab describes. A duplicate tag fails silently in the browser
 * (the registry keeps the last object, so a beam can replace its laser), and
 * a clickable id with no record is a part nobody can read about.
 */

// jsdom has no 2D canvas. The builders draw labels and procedural textures on
// one, which only matters for pixels, so a context that accepts every call
// and draws nothing is enough to build the geometry.
beforeAll(() => {
  const noop = () => undefined;
  const ctx = new Proxy(
    { measureText: () => ({ width: 10, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }), createLinearGradient: () => ({ addColorStop: noop }), createRadialGradient: () => ({ addColorStop: noop }), createPattern: () => ({}), getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }), createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) } as Record<string, unknown>,
    { get: (target, key) => (key in target ? target[key as string] : noop), set: () => true },
  );
  HTMLCanvasElement.prototype.getContext = (() => ctx) as never;
});

type Lab = { name: string; builds: [string, () => Promise<THREE.Object3D>][]; ids: () => Promise<Set<string>>; tagged: () => Promise<(root: THREE.Object3D) => string[]> };

const LABS: Lab[] = [
  {
    name: "superconducting",
    builds: [
      ["machine", async () => (await import("@lab-sc/geometry/builders/machine")).buildMachine()],
      ["package", async () => (await import("@lab-sc/geometry/builders/qpuPackage")).buildPackage()],
      ["chip", async () => (await import("@lab-sc/geometry/builders/chip")).buildChip()],
      ["transmon", async () => (await import("@lab-sc/geometry/builders/transmon")).buildTransmon()],
      ["junction", async () => (await import("@lab-sc/geometry/builders/junction")).buildJunction()],
      ["cryostat", async () => (await import("@lab-sc/geometry/builders/coldCircuit")).buildColdCircuit()],
      ["mixing-chamber", async () => (await import("@lab-sc/geometry/builders/mixingChamber")).buildMixingChamber()],
      ["still", async () => (await import("@lab-sc/geometry/builders/still")).buildStill()],
    ],
    ids: async () => new Set((await import("@lab-sc/systems/graph")).graph.byId.keys()),
    tagged: async () => (await import("../superconducting/engine/PartRegistry")).duplicateTags,
  },
  {
    name: "trapped-ion",
    builds: [
      ["lab", async () => (await import("@lab-ti/geometry/builders/lab")).buildLab()],
      ["vacuum", async () => (await import("@lab-ti/geometry/builders/vacuum")).buildVacuum({ cryoLayer: false })],
      ["trap", async () => (await import("@lab-ti/geometry/builders/trap")).buildTrap()],
      ["qccd", async () => (await import("@lab-ti/geometry/builders/qccd")).buildQccd()],
      ["chain", async () => (await import("@lab-ti/geometry/builders/chain")).buildChain()],
      ["atom", async () => (await import("@lab-ti/geometry/builders/atom")).buildAtom()],
    ],
    ids: async () => new Set((await import("@lab-ti/systems/graph")).graph.byId.keys()),
    tagged: async () => (await import("../trapped-ion/engine/PartRegistry")).duplicateTags,
  },
  {
    name: "neutral-atom",
    builds: [
      ["lab", async () => (await import("@lab-na/geometry/builders/lab")).buildLab()],
      ["vacuum", async () => (await import("@lab-na/geometry/builders/vacuum")).buildVacuum({ cryoLayer: false, loadPath: "dispenser" })],
      ["mot", async () => (await import("@lab-na/geometry/builders/mot")).buildMot()],
      ["array", async () => (await import("@lab-na/geometry/builders/array")).buildArray()],
      ["zones", async () => (await import("@lab-na/geometry/builders/zones")).buildZones()],
      ["atom", async () => (await import("@lab-na/geometry/builders/atom")).buildAtom()],
    ],
    ids: async () => new Set((await import("@lab-na/systems/graph")).graph.byId.keys()),
    tagged: async () => (await import("../neutral-atom/engine/PartRegistry")).duplicateTags,
  },
];

function taggedIds(root: THREE.Object3D): string[] {
  const out: string[] = [];
  root.traverse((o) => {
    const id = o.userData.componentId;
    // Stage roots and assemblies are tagged unpickable so the highlight
    // controller can scope them; only what a reader can click needs prose.
    if (typeof id === "string" && o.userData.pickable !== false) out.push(id);
  });
  return out;
}

for (const lab of LABS) {
  for (const [stage, build] of lab.builds) {
    test(`${lab.name} ${stage}: each id tagged once, and every tag is a described part`, async () => {
      const root = await build();
      const duplicates = (await lab.tagged())(root);
      assert.deepEqual(duplicates, [], `tagged twice: ${duplicates.join(", ")}`);
      const known = await lab.ids();
      const unknown = taggedIds(root).filter((id) => !known.has(id));
      assert.deepEqual(unknown, [], `tagged but not in the component data: ${unknown.join(", ")}`);
      // A whole room is a few thousand meshes; on a loaded machine its first
      // build (module transform included) can take longer than the default 5 s.
    }, 60_000);
  }
}
