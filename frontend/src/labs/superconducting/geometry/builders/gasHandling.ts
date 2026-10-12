import * as THREE from "three";
import { tagPart } from "@lab-sc/engine/PartRegistry";
import { material } from "../materials";
import { hose, member, outline, ringArray, slab } from "../primitives";
import { gasPanelFace } from "../textures";
import { GHS, GHS_LINES, GHS_UNITS, STORAGE_DUMPS } from "../specs/gasHandling.spec";
import { DILUTION_UNIT } from "../specs/cryostat.spec";

/**
 * The helium supply, at room temperature, standing beside the refrigerator.
 *
 * Every other part of this machine is either cold or electronic. This is
 * neither: it is plumbing, and it is the half of the ³He circuit that most
 * diagrams leave off. The loop runs from here down into the cryostat, through
 * the condenser, the impedance, the exchangers, the mixing chamber, back up
 * through the still, and out to these pumps again. It is closed, because the
 * ³He in it is scarce enough that losing the charge is a serious event.
 *
 * Drawn as the cabinet it really is, with the front panel off, so the pumps,
 * trap and valve panel inside can still be picked out one by one.
 */
export function buildGasHandling(): THREE.Group {
  const root = new THREE.Group();
  tagPart(root, GHS.id, true);
  root.position.set(GHS.x, GHS.floorY, GHS.z);
  root.rotation.y = GHS.rotationY;

  root.add(buildCabinet());
  root.add(buildUnits());
  root.add(buildDumps());
  root.add(buildLines());

  return root;
}

function buildCabinet(): THREE.Object3D {
  const group = new THREE.Group();
  group.name = "ghs-cabinet";
  const { width, depth, height } = GHS.frame;

  const plinth = slab({ width, depth, height: 0.14, material: "cabinetDark" });
  plinth.position.y = 0.07;
  group.add(plinth);
  // Castors at the corners.
  for (const [x, z] of [
    [-width / 2 + 0.15, -depth / 2 + 0.15],
    [width / 2 - 0.15, -depth / 2 + 0.15],
    [-width / 2 + 0.15, depth / 2 - 0.15],
    [width / 2 - 0.15, depth / 2 - 0.15],
  ] as const) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 12), material("rubber"));
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, 0.06, z);
    group.add(wheel);
  }

  // Side, back and top panels; the front is open.
  for (const side of [-1, 1]) {
    const panel = slab({ width: 0.04, depth, height: height - 0.14, material: "cabinet" });
    panel.position.set(side * (width / 2 - 0.02), 0.14 + (height - 0.14) / 2, 0);
    outline(panel, { opacity: 0.22 });
    group.add(panel);
  }
  const back = slab({ width: width - 0.08, depth: 0.04, height: height - 0.14, material: "cabinet" });
  back.position.set(0, 0.14 + (height - 0.14) / 2, -depth / 2 + 0.02);
  group.add(back);
  const top = slab({ width, depth, height: 0.06, material: "cabinet" });
  top.position.y = height - 0.03;
  outline(top, { opacity: 0.22 });
  group.add(top);
  // Front frame members, so the open face still reads as a cabinet.
  for (const side of [-1, 1]) {
    const post = slab({ width: 0.06, depth: 0.06, height: height - 0.14, material: "cabinetDark" });
    post.position.set(side * (width / 2 - 0.07), 0.14 + (height - 0.14) / 2, depth / 2 - 0.03);
    group.add(post);
  }
  return group;
}

/** Pumps, trap and valve panel, stacked bottom to top on shelves. */
function buildUnits(): THREE.Object3D {
  const group = new THREE.Group();
  group.name = "ghs-units";
  const { width, depth } = GHS.frame;

  let y = 0.14;
  for (const unit of GHS_UNITS) {
    const holder = new THREE.Group();
    holder.position.y = y + unit.height / 2;
    tagPart(holder, unit.id, true);

    // The shelf the unit stands on.
    const shelf = slab({ width: width - 0.1, depth: depth - 0.1, height: 0.03, material: "steel" });
    shelf.position.y = -unit.height / 2 + 0.015;
    holder.add(shelf);
    const floor = -unit.height / 2 + 0.03;

    if (unit.kind === "pump") {
      // A scroll pump: a motor and a scroll housing on a common base.
      const base = slab({ width: width * 0.62, depth: depth * 0.55, height: 0.08, material: "darkSteel" });
      base.position.y = floor + 0.04;
      holder.add(base);
      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.32, 28), material("cabinet"));
      housing.rotation.z = Math.PI / 2;
      housing.position.set(-0.2, floor + 0.38, 0);
      outline(housing, { opacity: 0.25 });
      holder.add(housing);
      const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.42, 24), material("cabinetDark"));
      motor.rotation.z = Math.PI / 2;
      motor.position.set(0.22, floor + 0.3, 0);
      holder.add(motor);
      // Cooling fins on the motor.
      for (let i = 0; i < 6; i += 1) {
        const fin = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.012, 4, 24), material("darkSteel"));
        fin.rotation.y = Math.PI / 2;
        fin.position.set(0.06 + i * 0.065, floor + 0.3, 0);
        holder.add(fin);
      }
    }

    if (unit.kind === "turbo") {
      // A turbomolecular pump stands upright: the inlet flange on top, the
      // body below, backed by the pump underneath.
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.42, 30), material("aluminium"));
      body.position.set(-0.15, floor + 0.24, 0);
      holder.add(body);
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.05, 30), material("steel"));
      flange.position.set(-0.15, floor + 0.47, 0);
      holder.add(flange);
      const controller = slab({ width: 0.34, depth: 0.32, height: 0.24, material: "cabinetDark" });
      controller.position.set(0.45, floor + 0.12, 0.05);
      outline(controller, { opacity: 0.25 });
      holder.add(controller);
      const led = new THREE.Mesh(
        new THREE.CircleGeometry(0.018, 10),
        new THREE.MeshBasicMaterial({ color: 0x7fe3c0, toneMapped: false }),
      );
      led.position.set(0.45, floor + 0.17, 0.212);
      holder.add(led);
    }

    if (unit.kind === "trap") {
      // The cold trap sits in a dewar of liquid nitrogen: it freezes out the
      // air and oil that would otherwise block the flow impedance, which is
      // the most common way one of these machines actually fails.
      const dewar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.62, 28), material("aluminium"));
      dewar.position.set(-0.3, floor + 0.31, 0);
      holder.add(dewar);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 20), material("steel"));
      neck.position.set(-0.3, floor + 0.68, 0);
      holder.add(neck);
      // The filters beside it.
      for (let i = 0; i < 2; i += 1) {
        const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.4, 16), material("steel"));
        filter.position.set(0.2 + i * 0.22, floor + 0.22, 0);
        holder.add(filter);
      }
    }

    if (unit.kind === "manifold") {
      // The valve panel, with its mimic diagram, faces the room.
      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(width - 0.2, unit.height - 0.12, 0.04),
        [
          material("cabinet"),
          material("cabinet"),
          material("cabinet"),
          material("cabinet"),
          new THREE.MeshStandardMaterial({ map: gasPanelFace(), metalness: 0.1, roughness: 0.6, userData: { shared: false } }),
          material("cabinet"),
        ],
      );
      panel.position.set(0, 0.02, depth / 2 - 0.08);
      holder.add(panel);
      for (const knob of ringArray(6, 0, (index) => {
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 10), material("goldCopper"));
        handle.rotation.x = Math.PI / 2;
        handle.position.set(-width * 0.34 + index * 0.27, -0.28, depth / 2 - 0.02);
        return handle;
      })) {
        holder.add(knob);
      }
    }

    group.add(holder);
    y += unit.height;
  }
  return group;
}

/**
 * The storage vessels, standing beside the cabinet.
 *
 * These hold the machine's entire charge of ³He/⁴He whenever it is warm. The
 * ³He in them is the single most expensive consumable in the installation,
 * and it is why the circuit is sealed rather than vented.
 */
function buildDumps(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, STORAGE_DUMPS.id, true);
  const { width, height: cabinetHeight } = GHS.frame;
  group.position.set(width / 2 + STORAGE_DUMPS.gap, 0, -0.1);

  const r = STORAGE_DUMPS.radius;
  const body = STORAGE_DUMPS.height - r * 2;
  for (let i = 0; i < STORAGE_DUMPS.count; i += 1) {
    const x = i * STORAGE_DUMPS.spacing;
    const tank = new THREE.Mesh(new THREE.CapsuleGeometry(r, body, 8, 24), material("steel"));
    tank.position.set(x, r + body / 2 + 0.06, 0);
    tank.name = `storage-dump-${i}`;
    group.add(tank);
    const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.14, 12), material("goldCopper"));
    valve.position.set(x, STORAGE_DUMPS.height + 0.13, 0);
    group.add(valve);
    // A line from each valve back into the cabinet.
    group.add(
      hose({
        points: [
          new THREE.Vector3(x, STORAGE_DUMPS.height + 0.2, 0),
          new THREE.Vector3(x, STORAGE_DUMPS.height + 0.4, 0),
          new THREE.Vector3(-STORAGE_DUMPS.gap * 0.5, Math.min(cabinetHeight - 0.4, STORAGE_DUMPS.height + 0.5), 0),
          new THREE.Vector3(-STORAGE_DUMPS.gap + 0.02, cabinetHeight - 0.5, 0),
        ],
        radius: 0.018,
        segments: 30,
      }),
    );
  }
  // A strap holding the row upright.
  const strap = member(
    new THREE.Vector3(-r, STORAGE_DUMPS.height * 0.65, r + 0.01),
    new THREE.Vector3((STORAGE_DUMPS.count - 1) * STORAGE_DUMPS.spacing + r, STORAGE_DUMPS.height * 0.65, r + 0.01),
    { size: 0.05, depth: 0.015, material: "darkSteel" },
  );
  group.add(strap);
  return group;
}

/**
 * The two lines into the cryostat.
 *
 * Drawn in the fluid's own colours rather than as steel, because what a reader
 * needs from them is not "there is a pipe here" but "this is the same helium,
 * going down warm and coming back up to be compressed again". The return line
 * is the wider of the two: it carries vapour at low pressure, and vapour at low
 * pressure needs a lot of bore. Both are corrugated, as the bellows lines on a
 * real installation are, and both land on ports on the top flange directly
 * above the dilution unit they feed.
 *
 * The waypoints are authored in world space, so the cabinet's transform is
 * undone for them, hence the explicit inverse below rather than a nested group.
 */
function buildLines(): THREE.Object3D {
  const group = new THREE.Group();
  group.name = "ghs-lines";

  const undo = new THREE.Matrix4()
    .makeRotationY(-GHS.rotationY)
    .multiply(new THREE.Matrix4().makeTranslation(-GHS.x, -GHS.floorY, -GHS.z));
  const toLocal = (v: THREE.Vector3) => v.clone().applyMatrix4(undo);
  const toWorld = (x: number, y: number, z: number) =>
    new THREE.Vector3(x, y, z)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), GHS.rotationY)
      .add(new THREE.Vector3(GHS.x, GHS.floorY, GHS.z));

  const top = GHS.frame.height;
  const flange = GHS_LINES.flangeY;

  // Ports on the flange, above the still pumping line and the capillary.
  const returnPort = new THREE.Vector3(DILUTION_UNIT.x, flange, DILUTION_UNIT.z);
  const condensePort = new THREE.Vector3(DILUTION_UNIT.x + 0.16, flange, DILUTION_UNIT.z + 0.1);

  const condensing = hose({
    points: [
      toWorld(-0.45, top, 0),
      toWorld(-0.45, top + 0.6, 0),
      new THREE.Vector3(2.2, 3.35, -0.35),
      new THREE.Vector3(0.4, 3.45, 0.2),
      condensePort.clone().setY(flange + 0.4),
      condensePort.clone().setY(flange + 0.06),
    ].map(toLocal),
    radius: GHS_LINES.condensing.radius,
    material: "he3Concentrated",
    segments: 90,
  });
  tagPart(condensing, GHS_LINES.condensing.id, true);
  group.add(condensing);

  const back = hose({
    points: [
      returnPort.clone().setY(flange + 0.12),
      returnPort.clone().setY(flange + 0.55),
      new THREE.Vector3(0.2, 3.72, 0.05),
      new THREE.Vector3(2.5, 3.6, -0.3),
      toWorld(0.35, top + 0.8, 0),
      toWorld(0.35, top, 0),
    ].map(toLocal),
    radius: GHS_LINES.return.radius,
    material: "he3Dilute",
    segments: 90,
  });
  tagPart(back, GHS_LINES.return.id, true);
  // ISO clamp flanges where each line meets the flange and the cabinet.
  for (const [line, point, radius] of [
    [back, returnPort.clone().setY(flange + 0.04), GHS_LINES.return.radius * 1.7],
    [condensing, condensePort.clone().setY(flange + 0.03), GHS_LINES.condensing.radius * 1.8],
  ] as const) {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.08, 20), material("steel"));
    collar.position.copy(toLocal(point));
    // The collar is upright in world space; undo the cabinet's turn.
    collar.rotation.y = -GHS.rotationY;
    line.add(collar);
  }
  group.add(back);

  return group;
}
