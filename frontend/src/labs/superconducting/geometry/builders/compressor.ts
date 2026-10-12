import * as THREE from "three";
import { tagPart } from "@lab-sc/engine/PartRegistry";
import { material } from "../materials";
import { hose, outline, slab } from "../primitives";
import { faceplate } from "../textures";
import { FLOOR_Y, FRAME, PULSE_TUBE } from "../specs/cryostat.spec";
import { PULSE_TUBE_PORT_Y } from "./cryostat";

/**
 * The pulse tube's helium compressor, and the two flex lines to the head.
 *
 * Every cryogen-free refrigerator has one: a water-cooled cabinet on the
 * floor, drawing several kilowatts, pushing high-pressure helium up one
 * braided line to the rotary valve on the pulse tube head and taking it back
 * down the other. It is the loudest thing in the room and the reason the
 * cryostat is decoupled from the floor.
 */
export const COMPRESSOR = {
  id: "pt-compressor",
  x: 5.5,
  z: -3.4,
  rotationY: -0.35,
  width: 1.6,
  depth: 1.9,
  height: 2.4,
};

export function buildCompressor(): THREE.Group {
  const root = new THREE.Group();
  tagPart(root, COMPRESSOR.id, true);

  const cabinet = new THREE.Group();
  cabinet.position.set(COMPRESSOR.x, FLOOR_Y, COMPRESSOR.z);
  cabinet.rotation.y = COMPRESSOR.rotationY;
  root.add(cabinet);

  const { width, depth, height } = COMPRESSOR;
  const body = slab({ width, depth, height: height - 0.1, material: "cabinet" });
  body.position.y = 0.1 + (height - 0.1) / 2;
  outline(body, { opacity: 0.25 });
  cabinet.add(body);
  const base = slab({ width: width + 0.04, depth: depth + 0.04, height: 0.1, material: "cabinetDark" });
  base.position.y = 0.05;
  cabinet.add(base);

  // Front control panel: a display and a run indicator.
  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.8, 0.5, 0.03),
    new THREE.MeshStandardMaterial({ map: faceplate("instrument", (width * 0.8) / 0.5, 71), metalness: 0.3, roughness: 0.5, userData: { shared: false } }),
  );
  panel.position.set(0, height - 0.55, depth / 2 + 0.016);
  cabinet.add(panel);
  // Louvres on the front, low down: the air path for the cooling fan.
  for (let i = 0; i < 7; i += 1) {
    const louvre = slab({ width: width * 0.7, depth: 0.03, height: 0.035, material: "cabinetDark" });
    louvre.position.set(0, 0.45 + i * 0.11, depth / 2 + 0.016);
    cabinet.add(louvre);
  }

  // Supply and return gas ports on the top, and the cooling water lines.
  const ports: THREE.Vector3[] = [];
  for (const dx of [-0.22, 0.22]) {
    const port = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 14), material("steel"));
    port.position.set(dx, height + 0.07, -depth / 2 + 0.3);
    cabinet.add(port);
    cabinet.updateMatrixWorld(true);
    ports.push(port.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.07, 0)));
  }
  for (const [dx, key] of [[-0.5, "he3Dilute"], [-0.3, "attenuator"]] as const) {
    const water = hose({
      points: [
        new THREE.Vector3(dx, 0.7, -depth / 2),
        new THREE.Vector3(dx, 0.3, -depth / 2 - 0.25),
        new THREE.Vector3(dx - 0.2, 0.04, -depth / 2 - 0.8),
        new THREE.Vector3(dx - 0.6, 0.04, -depth / 2 - 1.8),
      ],
      radius: 0.03,
      material: key,
      segments: 30,
    });
    cabinet.add(water);
  }

  // The two flex lines: down to the floor, across to the back corner leg of
  // the frame, up the leg, and over to the rotary valve's ports.
  const leg = new THREE.Vector3(FRAME.half + 0.16, 0, -FRAME.half - 0.16);
  ports.forEach((port, index) => {
    const offset = index === 0 ? -0.07 : 0.07;
    const valvePort = new THREE.Vector3(
      PULSE_TUBE.x,
      PULSE_TUBE_PORT_Y,
      PULSE_TUBE.z + (index === 0 ? -1 : 1) * (PULSE_TUBE.radius * 0.85 + 0.09),
    );
    const line = hose({
      points: [
        port,
        port.clone().add(new THREE.Vector3(0, 0.35, 0.1)),
        new THREE.Vector3(port.x - 0.4, FLOOR_Y + 0.6, port.z + 0.5),
        new THREE.Vector3(leg.x + 0.3 + offset, FLOOR_Y + 0.06, leg.z - 0.2),
        new THREE.Vector3(leg.x + offset, FLOOR_Y + 0.5, leg.z + offset),
        new THREE.Vector3(leg.x + offset, 2.4, leg.z + offset),
        new THREE.Vector3(leg.x * 0.75 + offset, 3.55, leg.z * 0.7 + offset),
        new THREE.Vector3(valvePort.x + 0.25, valvePort.y + 0.25, valvePort.z + (index === 0 ? -0.35 : 0.35)),
        valvePort,
      ],
      radius: 0.045,
      segments: 160,
    });
    line.name = `pt-flexline-${index}`;
    root.add(line);
  });

  return root;
}
