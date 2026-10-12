import * as THREE from "three";
import { tagPart } from "@lab-sc/engine/PartRegistry";
import { coaxRun, cutaway, fluidColumn, outline, plate, rod } from "../primitives";
import { material } from "../materials";
import { CIRCUIT, EXCHANGERS, MIXING_VESSEL, STILL_VESSEL } from "../specs/dilution.spec";

/**
 * The refrigerator with its shields and its vacuum can taken off, and its
 * plumbing cut open.
 *
 * This rung is a cut-away rather than a magnification, and that is the honest
 * description of it: the helium circuit is very nearly the same size as the
 * refrigerator that contains it. What changes is not how big it is but whether
 * you can see it at all. Every photograph of one of these machines is a
 * photograph of the outside of a sealed system; the whole mechanism is inside
 * two pots and a run of tube between them.
 *
 * Built as one continuous circuit rather than as a parts list, because the
 * thing a reader has to leave with is that it IS continuous — a closed loop
 * with a fixed charge of helium going round it, not a supply of coldness being
 * consumed.
 */
export function buildColdCircuit(): THREE.Group {
  const root = new THREE.Group();
  tagPart(root, "cold-circuit-assembly", false);

  root.add(buildStagePlates());
  root.add(buildConcentratedLine());
  root.add(buildStillVessel());
  root.add(buildExchangers());
  root.add(buildMixingVessel());
  root.add(buildDiluteLine());
  root.add(buildPumpLine());

  return root;
}

/**
 * Ghosted plates, for altitude.
 *
 * Without them the circuit floats in nothing and the reader loses the one piece
 * of context that makes it legible — that each leg of the loop is bolted to a
 * stage at a known temperature, and the whole point of the geometry is getting
 * the ³He from a warm one to a cold one without carrying the heat along.
 */
function buildStagePlates(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "circuit-stages", false);

  const levels = [
    { y: CIRCUIT.stage50kY, radius: CIRCUIT.plateRadius[0] },
    { y: CIRCUIT.stage4kY, radius: CIRCUIT.plateRadius[1] },
    { y: CIRCUIT.stillY, radius: CIRCUIT.plateRadius[2] },
    { y: CIRCUIT.coldPlateY, radius: CIRCUIT.plateRadius[3] },
    { y: CIRCUIT.mixingY, radius: CIRCUIT.plateRadius[4] },
  ];

  for (const level of levels) {
    const disc = plate({ radius: level.radius, thickness: 0.07, material: "goldCopper" });
    const mat = (disc.material as THREE.MeshStandardMaterial).clone();
    mat.transparent = true;
    mat.opacity = 0.16;
    mat.depthWrite = false;
    mat.userData = { shared: false };
    disc.material = mat;
    disc.position.y = level.y;
    disc.name = `circuit-plate-${level.y}`;
    outline(disc, { opacity: 0.3 });
    group.add(disc);
  }
  return group;
}

/**
 * The incoming leg: gas from room temperature down to the mixing chamber.
 *
 * Four things happen on the way, and each is a named part because each is a
 * distinct job. The gas is precooled against the 50 K and 4 K stages; it
 * condenses to liquid at the condenser; the flow impedance holds the pressure
 * behind it high enough that it stays liquid; and the still exchanger takes the
 * last of the heat out before the counterflow stack.
 */
function buildConcentratedLine(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "concentrated-line", true);

  const x = CIRCUIT.concentratedX;
  const line = coaxRun({
    points: [
      new THREE.Vector3(x, CIRCUIT.inletY, 0),
      new THREE.Vector3(x, CIRCUIT.stage50kY, 0),
      new THREE.Vector3(x, CIRCUIT.stage4kY, 0),
      new THREE.Vector3(x, CIRCUIT.condenserY, 0),
      new THREE.Vector3(x, CIRCUIT.impedanceY, 0),
      new THREE.Vector3(x, CIRCUIT.stillY, 0),
      new THREE.Vector3(x, EXCHANGERS.top, 0),
    ],
    radius: CIRCUIT.lineRadius,
    material: "he3Concentrated",
  });
  line.name = "concentrated-line-run";
  group.add(line);

  // Thermal intercepts: the line is clamped to each stage on its way past.
  for (const [y, id] of [
    [CIRCUIT.stage50kY, "intercept-50k"],
    [CIRCUIT.stage4kY, "intercept-4k"],
  ] as const) {
    const clamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.12, 16),
      material("goldCopper"),
    );
    clamp.position.set(x, y, 0);
    clamp.name = id;
    group.add(clamp);
  }

  // The condenser, where ³He gas becomes liquid against the 4 K stage.
  const condenser = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.3, 20),
    material("copper"),
  );
  condenser.position.set(x, CIRCUIT.condenserY, 0);
  tagPart(condenser, "condenser-4k", true);
  group.add(condenser);

  // The main flow impedance: a deliberate constriction. Everything downstream
  // depends on the pressure this holds up behind it.
  const impedance = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.36, 12),
    material("steel"),
  );
  impedance.position.set(x, CIRCUIT.impedanceY, 0);
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.1, 16),
    material("darkSteel"),
  );
  const impedanceGroup = new THREE.Group();
  impedanceGroup.add(impedance, collar);
  collar.position.set(x, CIRCUIT.impedanceY, 0);
  tagPart(impedanceGroup, "flow-impedance", true);
  group.add(impedanceGroup);

  // The still heat exchanger: the last precool before the counterflow stack.
  const stillExchanger = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.24, 18),
    material("sinteredSilver"),
  );
  stillExchanger.position.set(x, CIRCUIT.stillY - 0.18, 0);
  tagPart(stillExchanger, "still-heat-exchanger", true);
  group.add(stillExchanger);

  return group;
}

/**
 * The counterflow exchangers.
 *
 * Incoming ³He runs against outgoing ³He, in opposite directions, separated by
 * as much surface area as can be packed into the space. Drawn as two adjacent
 * runs through a stack of blocks because the counterflow is the whole trick:
 * the ³He on its way out is colder than the ³He on its way in, and is used to
 * cool it. Without this the incoming stream arrives warm and the T² cooling
 * power is spent on it rather than on the payload.
 */
function buildExchangers(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "counterflow-exchangers", true);

  const span = EXCHANGERS.top - EXCHANGERS.bottom;
  for (let i = 0; i < EXCHANGERS.count; i += 1) {
    const y = EXCHANGERS.top - (i / (EXCHANGERS.count - 1)) * span;
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.2, 0.4),
      material("copper"),
    );
    block.position.y = y;
    block.name = `exchanger-${i}`;
    outline(block, { opacity: 0.35 });
    group.add(block);

    // The sintered silver packed inside, which is where the surface area is.
    const sinter = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.11, 0.3),
      material("sinteredSilver"),
    );
    sinter.position.y = y;
    if (i === Math.floor(EXCHANGERS.count / 2)) {
      tagPart(sinter, "sintered-silver", true);
    } else {
      sinter.name = `sinter-${i}`;
    }
    group.add(sinter);
  }

  return group;
}

/** The still, cut open: liquid below, vapour above, pumping line out of the top. */
function buildStillVessel(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "still-vessel", true);
  group.position.y = CIRCUIT.stillY - 0.1;

  const plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(STILL_VESSEL.radius, STILL_VESSEL.radius, STILL_VESSEL.height, 36),
    material("copper"),
  );
  cutaway(shell, plane);
  shell.name = "still-shell";
  group.add(shell);

  const liquidHeight = STILL_VESSEL.height * STILL_VESSEL.liquidFraction;
  const liquid = fluidColumn({
    radius: STILL_VESSEL.radius * 0.93,
    height: liquidHeight,
    material: "he4Superfluid",
    opacity: 0.34,
  });
  liquid.position.y = -STILL_VESSEL.height / 2 + liquidHeight / 2;
  liquid.name = "still-liquid-body";
  group.add(liquid);

  const vapourHeight = STILL_VESSEL.height - liquidHeight;
  const vapour = fluidColumn({
    radius: STILL_VESSEL.radius * 0.93,
    height: vapourHeight,
    material: "he3Concentrated",
    opacity: 0.14,
  });
  vapour.position.y = STILL_VESSEL.height / 2 - vapourHeight / 2;
  vapour.name = "still-vapour-body";
  group.add(vapour);

  return group;
}

/** The mixing chamber, cut open, with the boundary visible even at this rung. */
function buildMixingVessel(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "mixing-chamber-vessel", true);
  group.position.y = CIRCUIT.mixingY + 0.35;

  const plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(
      MIXING_VESSEL.radius,
      MIXING_VESSEL.radius,
      MIXING_VESSEL.height,
      36,
    ),
    material("copper"),
  );
  cutaway(shell, plane);
  shell.name = "mixing-shell";
  group.add(shell);

  // Concentrated phase above, dilute below. It floats because nearly-pure ³He
  // is the less dense of the two — not because it is warmer.
  const upperHeight = MIXING_VESSEL.height * 0.45;
  const upper = fluidColumn({
    radius: MIXING_VESSEL.radius * 0.93,
    height: upperHeight,
    material: "he3Concentrated",
    opacity: 0.4,
  });
  upper.position.y = MIXING_VESSEL.height / 2 - upperHeight / 2;
  upper.name = "mixing-concentrated-body";
  group.add(upper);

  const lowerHeight = MIXING_VESSEL.height - upperHeight;
  const lower = fluidColumn({
    radius: MIXING_VESSEL.radius * 0.93,
    height: lowerHeight,
    material: "he3Dilute",
    opacity: 0.26,
  });
  lower.position.y = -MIXING_VESSEL.height / 2 + lowerHeight / 2;
  lower.name = "mixing-dilute-body";
  group.add(lower);

  const boundary = new THREE.Mesh(
    new THREE.CircleGeometry(MIXING_VESSEL.radius * 0.93, 40),
    material("he4Superfluid"),
  );
  const boundaryMaterial = (boundary.material as THREE.MeshStandardMaterial).clone();
  boundaryMaterial.transparent = true;
  boundaryMaterial.opacity = 0.5;
  boundaryMaterial.side = THREE.DoubleSide;
  boundaryMaterial.userData = { shared: false };
  boundary.material = boundaryMaterial;
  boundary.rotation.x = -Math.PI / 2;
  boundary.position.y = MIXING_VESSEL.height / 2 - upperHeight;
  boundary.name = "mixing-boundary";
  group.add(boundary);

  // The load coming in from below: the cold finger down to the processor.
  const finger = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.6, 18),
    material("copper"),
  );
  finger.position.y = -MIXING_VESSEL.height / 2 - 0.3;
  tagPart(finger, "mxc-cold-finger", true);
  group.add(finger);

  return group;
}

/**
 * The returning leg: ³He dissolved in superfluid ⁴He, climbing to the still.
 *
 * It climbs against gravity, and nothing is pumping it. What moves it is
 * osmotic pressure — the still end is kept ³He-poor by the pumping, the mixing
 * chamber end is saturated, and the gradient between them drives the flow.
 */
function buildDiluteLine(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "dilute-return-line", true);

  const x = CIRCUIT.diluteX;
  const line = coaxRun({
    points: [
      new THREE.Vector3(x, CIRCUIT.mixingY + 0.35, 0),
      new THREE.Vector3(x, EXCHANGERS.bottom, 0),
      new THREE.Vector3(x, EXCHANGERS.top, 0),
      new THREE.Vector3(x, CIRCUIT.stillY - 0.4, 0),
    ],
    radius: CIRCUIT.lineRadius * 1.35,
    material: "he3Dilute",
  });
  line.name = "dilute-line-run";
  group.add(line);
  return group;
}

/** The still pumping line: wide bore, because it carries vapour, not liquid. */
function buildPumpLine(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "still-pump-line", true);

  const height = CIRCUIT.inletY - CIRCUIT.stillY;
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(CIRCUIT.pumpRadius, CIRCUIT.pumpRadius, height, 24, 1, true),
    material("steel"),
  );
  const mat = (tube.material as THREE.MeshStandardMaterial).clone();
  mat.transparent = true;
  mat.opacity = 0.4;
  mat.side = THREE.DoubleSide;
  mat.userData = { shared: false };
  tube.material = mat;
  tube.position.set(CIRCUIT.pumpX, CIRCUIT.stillY + height / 2, 0);
  group.add(tube);

  // The elbow into the still's vapour space.
  const elbow = coaxRun({
    points: [
      new THREE.Vector3(CIRCUIT.pumpX, CIRCUIT.stillY + 0.1, 0),
      new THREE.Vector3(CIRCUIT.pumpX * 0.6, CIRCUIT.stillY + 0.05, 0),
      new THREE.Vector3(0.2, CIRCUIT.stillY + 0.05, 0),
    ],
    radius: CIRCUIT.pumpRadius * 0.8,
    material: "steel",
  });
  elbow.name = "pump-elbow";
  group.add(elbow);

  // Support rods, so the assembly reads as hanging hardware rather than as a
  // floating diagram.
  for (const x of [-1.1, 1.1]) {
    const bar = rod({ radius: 0.03, length: CIRCUIT.stage4kY - CIRCUIT.mixingY, material: "steel" });
    bar.position.set(x, (CIRCUIT.stage4kY + CIRCUIT.mixingY) / 2, -0.9);
    bar.name = "circuit-support";
    group.add(bar);
  }

  return group;
}

/**
 * The establishing view.
 *
 * Framed on the cold end rather than centred on the whole circuit. The
 * assembly is about seven units tall and the console occupies the lower half
 * of the screen, so centring it would leave the two vessels this rung exists
 * to reach — the still and the mixing chamber — hidden behind the controls,
 * with the empty upper run of pipe getting the space. The lines continuing off
 * the top of frame read correctly anyway: that is where they go, up and out to
 * room temperature.
 */
export function COLD_CIRCUIT_HOME() {
  return {
    position: new THREE.Vector3(5.8, -0.7, 14.2),
    target: new THREE.Vector3(0, -2.1, 0),
  };
}
