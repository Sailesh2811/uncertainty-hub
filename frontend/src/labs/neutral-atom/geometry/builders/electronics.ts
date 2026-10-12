import * as THREE from "three";
import { tagPart } from "@lab-na/engine/PartRegistry";
import { material } from "@lab-na/geometry/materials";
import { slab } from "@lab-na/geometry/primitives";
import { RACK_BASE_Y } from "../specs/lab.spec";

/**
 * The electronics racks.
 *
 * A quantum computer is more than a cell and a laser. The RF and microwave
 * sources, the coil supplies, the timing hardware and the computers around
 * the cell are usually the larger, heavier and more power-hungry part of the
 * installation, and the landing view shows them at the same scale for that
 * reason. This is a small data-driven rack engine: a rack is a list of units,
 * and each unit is tagged with the component it stands for.
 */

export type RackSpec = {
  id: string;
  label: string;
  x: number;
  z: number;
  rotationY: number;
  units: { id: string; height: number; kind: "instrument" | "server" | "blank" }[];
};

const RACK_WIDTH = 1.0;
const RACK_DEPTH = 0.8;

/** Three racks facing the cell table. */
export const RACKS: RackSpec[] = [
  {
    id: "control-system",
    label: "Control system",
    x: 6.2,
    z: 1.7,
    rotationY: -0.5,
    units: [
      { id: "fpga-control", height: 0.5, kind: "instrument" },
      { id: "awg", height: 0.62, kind: "instrument" },
      { id: "control-blank-a", height: 0.3, kind: "blank" },
      { id: "control-blank-b", height: 0.7, kind: "blank" },
    ],
  },
  {
    id: "coil-electronics",
    label: "Coil electronics",
    x: 6.5,
    z: -0.2,
    rotationY: -0.25,
    units: [
      { id: "coil-drivers", height: 0.95, kind: "instrument" },
      { id: "coil-blank-a", height: 0.3, kind: "blank" },
      { id: "coil-blank-b", height: 0.55, kind: "blank" },
    ],
  },
  {
    id: "rf-electronics",
    label: "RF and microwave electronics",
    x: 6.2,
    z: -2.1,
    rotationY: 0.1,
    units: [
      { id: "rf-drivers", height: 0.62, kind: "instrument" },
      { id: "microwave-source", height: 0.46, kind: "instrument" },
      { id: "rf-blank-a", height: 0.3, kind: "blank" },
      { id: "rf-blank-b", height: 0.4, kind: "blank" },
    ],
  },
];

export function buildRacks(): THREE.Group {
  const root = new THREE.Group();
  root.name = "racks";
  for (const spec of RACKS) root.add(buildRack(spec));
  return root;
}

function buildRack(spec: RackSpec): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, spec.id, false);
  group.position.set(spec.x, RACK_BASE_Y, spec.z);
  group.rotation.y = spec.rotationY;

  const totalHeight = spec.units.reduce((sum, unit) => sum + unit.height, 0) + 0.34;

  // Frame: a shell, so the rack reads as an enclosure with instruments inside
  // rather than a solid block.
  const frame = new THREE.Mesh(new THREE.BoxGeometry(RACK_WIDTH, totalHeight, RACK_DEPTH), material("rack"));
  frame.position.y = totalHeight / 2;
  group.add(frame);

  let y = 0.17;
  for (const unit of spec.units) {
    const face = slab({
      width: RACK_WIDTH * 0.92,
      depth: RACK_DEPTH * 0.06,
      height: unit.height * 0.86,
      material: unit.kind === "blank" ? "rack" : "panel",
    });
    face.position.set(0, y + unit.height / 2, RACK_DEPTH / 2 + 0.01);
    if (unit.kind !== "blank") tagPart(face, unit.id, true);
    group.add(face);

    if (unit.kind !== "blank") {
      // Front-panel status LEDs. Unlit emissive dots read as powered hardware
      // at a glance and cost one tiny plane each.
      const leds = new THREE.Group();
      const count = unit.kind === "server" ? 8 : 5;
      for (let i = 0; i < count; i += 1) {
        const led = new THREE.Mesh(
          new THREE.CircleGeometry(0.014, 8),
          new THREE.MeshBasicMaterial({
            color: 0x1a8163,
            toneMapped: false,
            transparent: true,
            opacity: 0.55 + (i % 3) * 0.15,
          }),
        );
        led.position.set(-RACK_WIDTH * 0.36 + i * 0.056, 0, 0.012);
        leds.add(led);
      }
      leds.position.set(0, y + unit.height * 0.7, RACK_DEPTH / 2 + 0.02);
      group.add(leds);
    }

    y += unit.height;
  }
  return group;
}
