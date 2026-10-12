import * as THREE from "three";
import { tagPart } from "@lab-sc/engine/PartRegistry";
import { coaxRun, inlineBlock, member, outline, plate, ringArray, rod, shieldCan, slab } from "../primitives";
import { material, type MaterialKey } from "../materials";
import {
  CRYOSTAT_PLATES,
  DILUTION_UNIT,
  FLOOR_Y,
  FRAME,
  HEMT,
  ISOLATORS,
  PULSE_TUBE,
  QPU_MOUNT,
  SHIELDS,
  WIRING,
  spanRadius,
  type LineBundle,
} from "../specs/cryostat.spec";

/**
 * Builds the dilution refrigerator from its spec.
 *
 * Every object the user can select, highlight, isolate or explode is tagged
 * with its component id here, which is what gives the registry, and therefore
 * the whole interaction model, something to address. Structural wrappers that
 * exist only to group children are tagged non-selectable so a click resolves
 * to the part a user actually means.
 *
 * Connection is the rule throughout: every post ends in a clamp on a plate,
 * every cable ends in a connector or a clamp, every line that leaves the top
 * flange lands on a port. Nothing floats.
 */
export function buildCryostat(): THREE.Group {
  const root = new THREE.Group();
  tagPart(root, "cryostat", false);

  root.add(buildFrame());
  root.add(buildPulseTube());

  for (let i = 0; i < CRYOSTAT_PLATES.length; i += 1) {
    const spec = CRYOSTAT_PLATES[i]!;
    const next = CRYOSTAT_PLATES[i + 1];

    const stage = new THREE.Group();
    tagPart(stage, spec.id, true);
    stage.position.y = spec.y;

    const disc = plate({
      radius: spec.radius,
      thickness: spec.thickness,
      material: spec.id === "top-flange" ? "steel" : "goldCopper",
    });
    disc.name = `${spec.id}-plate`;
    stage.add(disc);

    // The perimeter bolt circle.
    for (const bolt of ringArray(spec.id === "top-flange" ? 24 : 16, spec.radius * 0.94, () => {
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.022, 6), material("steel"));
      head.position.y = spec.thickness / 2 + 0.011;
      return head;
    })) {
      stage.add(bolt);
    }

    if (next && spec.rods) stage.add(buildSupports(spec, next));
    if (spec.id === "top-flange") stage.add(buildTopDeckHardware(spec.thickness));

    root.add(stage);
  }

  root.add(buildDilutionUnit());
  root.add(buildWiring());
  root.add(buildQpuMount());
  root.add(buildShields());

  return root;
}

// ------------------------------------------------------------------- frame

/**
 * The frame the whole refrigerator hangs from: four extrusion legs on
 * vibration isolators, a deck of beams the top flange bolts to, and low
 * stretchers on three sides. The front is left open, as it is on a real
 * frame, so the cans can be lowered and the stages reached.
 */
function buildFrame(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, FRAME.id, true);

  const { half, leg, beam, deckY } = FRAME;
  const top = deckY;
  const beamY = top - beam / 2;
  const footY = FLOOR_Y;
  const corners: [number, number][] = [
    [-half, -half],
    [half, -half],
    [half, half],
    [-half, half],
  ];

  for (const [x, z] of corners) {
    // Isolator pad and levelling foot.
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.12, 20), material("rubber"));
    pad.position.set(x, footY + 0.06, z);
    group.add(pad);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 16), material("steel"));
    foot.position.set(x, footY + 0.17, z);
    group.add(foot);

    const post = member(
      new THREE.Vector3(x, footY + 0.22, z),
      new THREE.Vector3(x, top, z),
      { size: leg, material: "extrusion" },
    );
    group.add(post);
    // A gusset plate at the head of each leg, where it meets the deck.
    const gusset = slab({ width: 0.3, depth: 0.3, height: 0.03, material: "extrusion" });
    gusset.position.set(x, top + 0.015, z);
    group.add(gusset);
  }

  // Deck perimeter: the flange's overhang rests on all four beams.
  for (let i = 0; i < 4; i += 1) {
    const [ax, az] = corners[i]!;
    const [bx, bz] = corners[(i + 1) % 4]!;
    group.add(
      member(new THREE.Vector3(ax, beamY, az), new THREE.Vector3(bx, beamY, bz), {
        size: beam,
        material: "extrusion",
      }),
    );
  }
  // Low stretchers on the back and both sides; the front stays open.
  const lowY = footY + 0.55;
  for (const [a, b] of [
    [corners[0]!, corners[1]!],
    [corners[1]!, corners[2]!],
    [corners[3]!, corners[0]!],
  ] as const) {
    group.add(
      member(new THREE.Vector3(a[0], lowY, a[1]), new THREE.Vector3(b[0], lowY, b[1]), {
        size: leg * 0.85,
        material: "extrusion",
      }),
    );
  }

  return group;
}

// ------------------------------------------------------------- pulse tube

/**
 * A two-stage pulse tube: the room-temperature head and rotary valve above
 * the flange; regenerator and pulse tube side by side down to a copper first
 * stage on the 50 K plate; a narrower pair down to the second stage on the
 * 4 K plate. Copper braids carry the heat from each cold head into its plate.
 */
function buildPulseTube(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, PULSE_TUBE.id, true);
  group.position.set(PULSE_TUBE.x, 0, PULSE_TUBE.z);

  const flangeTop = CRYOSTAT_PLATES[0]!.y + CRYOSTAT_PLATES[0]!.thickness / 2;
  const r = PULSE_TUBE.radius;

  // Room-temperature head: mounting flange, body, then the rotary valve.
  const mount = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.45, r * 1.45, 0.05, 28), material("steel"));
  mount.position.y = flangeTop + 0.025;
  group.add(mount);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.15, 0.36, 28), material("aluminium"));
  head.position.y = flangeTop + 0.05 + 0.18;
  group.add(head);
  const valve = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r * 0.85, 0.2, 24), material("darkSteel"));
  valve.position.y = flangeTop + 0.41 + 0.1;
  group.add(valve);
  const motor = slab({ width: 0.2, depth: 0.16, height: 0.16, material: "cabinetDark" });
  motor.position.set(0.2, flangeTop + 0.52, 0);
  group.add(motor);
  // Supply and return ports on the valve, where the compressor hoses land.
  for (const side of [-1, 1]) {
    const port = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 12), material("steel"));
    port.rotation.x = Math.PI / 2;
    port.position.set(0, PULSE_TUBE_PORT_Y, side * (r * 0.85 + 0.04));
    group.add(port);
  }

  // First stage: regenerator (wide) beside the pulse tube (narrow).
  const firstTop = flangeTop;
  const firstBottom = PULSE_TUBE.firstStageY + 0.035 + 0.1;
  addColumn(group, -0.06, 0, firstTop, firstBottom, r * 0.55, "steel");
  addColumn(group, 0.11, 0, firstTop, firstBottom, r * 0.3, "steel");
  const coldHead1 = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.05, 0.1, 24), material("copper"));
  coldHead1.position.y = PULSE_TUBE.firstStageY + 0.035 + 0.05;
  group.add(coldHead1);

  // Second stage, narrower, down to the 4 K cold head.
  const secondTop = PULSE_TUBE.firstStageY - 0.035;
  const secondBottom = PULSE_TUBE.bottom + 0.035 + 0.09;
  addColumn(group, -0.04, 0, secondTop, secondBottom, r * 0.36, "steel");
  addColumn(group, 0.08, 0, secondTop, secondBottom, r * 0.2, "steel");
  const coldHead2 = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.75, r * 0.75, 0.09, 22), material("copper"));
  coldHead2.position.y = PULSE_TUBE.bottom + 0.035 + 0.045;
  group.add(coldHead2);

  // Flexible copper braids from each cold head to its plate: they take the
  // heat and stop the pulse tube's vibration reaching the stage.
  for (const [y, reach] of [
    [PULSE_TUBE.firstStageY + 0.08, 0.26],
    [PULSE_TUBE.bottom + 0.08, 0.2],
  ] as const) {
    for (const side of [-1, 1]) {
      const braid = coaxRun({
        points: [
          new THREE.Vector3(0.02, y, side * r * 0.9),
          new THREE.Vector3(-0.04, y + 0.07, side * (r + reach * 0.5)),
          new THREE.Vector3(-0.02, y - 0.03, side * (r + reach)),
        ],
        radius: 0.022,
        material: "copper",
        segments: 14,
      });
      group.add(braid);
    }
  }

  return group;
}

/** Height of the rotary valve's hose ports, shared with the compressor hoses. */
export const PULSE_TUBE_PORT_Y =
  CRYOSTAT_PLATES[0]!.y + CRYOSTAT_PLATES[0]!.thickness / 2 + 0.51;

function addColumn(
  group: THREE.Object3D,
  x: number,
  z: number,
  top: number,
  bottom: number,
  radius: number,
  key: MaterialKey,
) {
  const height = top - bottom;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 20), material(key));
  tube.position.set(x, bottom + height / 2, z);
  group.add(tube);
}

// ---------------------------------------------------------------- supports

/**
 * Posts from one plate down to the next, each with a clamp block at both
 * ends. They belong to the upper stage, because that is what they hang from:
 * strip the machine down and they travel with it.
 */
function buildSupports(spec: (typeof CRYOSTAT_PLATES)[number], next: (typeof CRYOSTAT_PLATES)[number]) {
  const group = new THREE.Group();
  group.name = `${spec.id}-supports`;
  const span = spec.y - next.y;
  const top = -spec.thickness / 2;
  const bottom = -span + next.thickness / 2;
  const radius = Math.min(spec.radius, next.radius) * 0.84;
  const isG10 = spec.rodMaterial === "g10";
  const postRadius = isG10 ? 0.032 : 0.024;

  for (const post of ringArray(
    spec.rods ?? 6,
    radius,
    () => {
      const holder = new THREE.Group();
      const length = top - bottom - 0.08;
      const bar = rod({ radius: postRadius, length, material: isG10 ? "g10" : "steel" });
      bar.position.y = (top + bottom) / 2;
      holder.add(bar);
      for (const y of [top - 0.03, bottom + 0.03]) {
        const clamp = new THREE.Mesh(new THREE.CylinderGeometry(postRadius * 2.1, postRadius * 2.1, 0.06, 12), material("copper"));
        clamp.position.y = y;
        holder.add(clamp);
      }
      return holder;
    },
    0,
  )) {
    group.add(post);
  }
  return group;
}

/**
 * What sits on top of the room-temperature flange: hermetic coax
 * feedthroughs where the room-temperature cables plug in, and the KF ports
 * for gauges, the vacuum pump-out and spare line-of-sight access.
 */
function buildTopDeckHardware(thickness: number): THREE.Object3D {
  const group = new THREE.Group();
  group.name = "top-deck-hardware";
  const surface = thickness / 2;

  for (const bundle of WIRING.bundles) {
    const radius = spanRadius(0);
    const box = slab({ width: 0.26, depth: 0.15, height: 0.1, material: "aluminium" });
    box.position.set(Math.cos(bundle.angle) * radius, surface + 0.05, Math.sin(bundle.angle) * radius);
    box.rotation.y = -bundle.angle + Math.PI / 2;
    outline(box, { opacity: 0.28 });
    // SMA bulkheads in a row on the feedthrough's lid.
    for (let i = 0; i < 5; i += 1) {
      const sma = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.04, 8), material("attenuator"));
      sma.position.set(-0.09 + i * 0.045, 0.07, 0);
      box.add(sma);
    }
    box.name = `feedthrough-${bundle.id}`;
    group.add(box);
  }

  // KF ports: a stub, a clamp ring, and a blank.
  for (const [x, z, r] of [
    [0.2, -1.05, 0.06],
    [-1.0, -0.5, 0.05],
    [0.05, 1.12, 0.07],
  ] as const) {
    const stub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r * 0.7, 0.14, 16), material("steel"));
    stub.position.set(x, surface + 0.07, z);
    group.add(stub);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.22, 8, 20), material("aluminium"));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, surface + 0.15, z);
    group.add(ring);
  }

  // The lifting eyes the whole insert is craned by.
  for (const angle of [0.3, 0.3 + (2 * Math.PI) / 3, 0.3 + (4 * Math.PI) / 3]) {
    const eye = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 8, 16), material("steel"));
    eye.position.set(Math.cos(angle) * 1.3, surface + 0.06, Math.sin(angle) * 1.3);
    eye.rotation.y = -angle;
    group.add(eye);
  }
  return group;
}

// ---------------------------------------------------------- dilution unit

/**
 * The dilution unit: still pot, the counterflow heat exchangers, and the
 * mixing chamber pot where the ³He crosses the phase boundary. Off axis, as
 * on a real insert, so the experimental space below the mixing chamber plate
 * is left clear for the processor.
 */
function buildDilutionUnit(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, DILUTION_UNIT.id, false);
  group.position.set(DILUTION_UNIT.x, 0, DILUTION_UNIT.z);
  const r = DILUTION_UNIT.radius;

  const still = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, DILUTION_UNIT.stillPotHeight, 24),
    material("copper"),
  );
  still.position.y = DILUTION_UNIT.stillPotY;
  tagPart(still, "still-pot", true);
  // A still heater wound round the pot, and a flange top and bottom.
  for (const dy of [-1, 1]) {
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.12, r * 1.12, 0.025, 24), material("copper"));
    lip.position.y = (dy * DILUTION_UNIT.stillPotHeight) / 2;
    still.add(lip);
  }
  group.add(still);

  // Counterflow exchangers: a continuous coil, then a stack of step
  // exchangers standing in for the sintered silver blocks.
  const exchangers = new THREE.Group();
  tagPart(exchangers, "heat-exchangers", true);
  const top = DILUTION_UNIT.heatExchangerTop;
  const bottom = DILUTION_UNIT.heatExchangerBottom;
  const span = top - bottom;
  const coilPoints: THREE.Vector3[] = [];
  const turns = 9;
  for (let i = 0; i <= turns * 16; i += 1) {
    const t = i / (turns * 16);
    const angle = t * turns * Math.PI * 2;
    coilPoints.push(new THREE.Vector3(Math.cos(angle) * r * 0.55, top - t * span * 0.45, Math.sin(angle) * r * 0.55));
  }
  exchangers.add(coaxRun({ points: coilPoints, radius: 0.012, material: "copper", segments: 220 }));
  const steps = 4;
  for (let i = 0; i < steps; i += 1) {
    const block = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.78, r * 0.78, 0.07, 20), material("sinteredSilver"));
    block.position.y = top - span * 0.55 - (i / (steps - 1)) * span * 0.4;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.82, r * 0.82, 0.02, 20), material("copper"));
    block.add(band);
    exchangers.add(block);
  }
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, span, 12), material("steel"));
  spine.position.y = top - span / 2;
  exchangers.add(spine);
  group.add(exchangers);

  const mixing = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 1.2, r * 1.2, DILUTION_UNIT.mixingChamberHeight, 26),
    material("copper"),
  );
  mixing.position.y = DILUTION_UNIT.mixingChamberPotY;
  tagPart(mixing, "mixing-chamber-pot", true);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.32, r * 1.32, 0.03, 26), material("goldCopper"));
  lid.position.y = DILUTION_UNIT.mixingChamberHeight / 2;
  mixing.add(lid);
  group.add(mixing);

  // Short connecting tubes so the three parts read as one plumbed unit.
  const stillBottom = DILUTION_UNIT.stillPotY - DILUTION_UNIT.stillPotHeight / 2;
  const mixTop = DILUTION_UNIT.mixingChamberPotY + DILUTION_UNIT.mixingChamberHeight / 2;
  for (const dx of [-0.07, 0.07]) {
    group.add(member(new THREE.Vector3(dx, stillBottom, 0.06), new THREE.Vector3(dx, top, 0.06), { size: 0.022, material: "steel", round: true }));
    group.add(member(new THREE.Vector3(dx, bottom, 0.06), new THREE.Vector3(dx, mixTop, 0.06), { size: 0.022, material: "steel", round: true }));
  }

  // The still's pumping line, rising to the top flange where the gas
  // handling system's return line lands. Wide bore, because it carries
  // low-pressure vapour.
  const flangeBottom = CRYOSTAT_PLATES[0]!.y - CRYOSTAT_PLATES[0]!.thickness / 2;
  const stillTop = DILUTION_UNIT.stillPotY + DILUTION_UNIT.stillPotHeight / 2;
  const pumping = member(new THREE.Vector3(0, stillTop, 0), new THREE.Vector3(0, flangeBottom, 0), {
    size: 0.11,
    material: "steel",
    round: true,
  });
  pumping.name = "still-pumping-line";
  group.add(pumping);
  // Radiation baffles where the line passes each plate.
  for (const spec of CRYOSTAT_PLATES.slice(1, 4)) {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 16), material("copper"));
    collar.position.y = spec.y;
    group.add(collar);
  }
  // The condensing capillary, the ³He coming back down, beside it.
  const capillary = coaxRun({
    points: [
      new THREE.Vector3(0.16, flangeBottom, 0.1),
      new THREE.Vector3(0.16, CRYOSTAT_PLATES[2]!.y, 0.1),
      new THREE.Vector3(0.14, stillTop + 0.05, 0.06),
      new THREE.Vector3(0.1, stillTop, 0.02),
    ],
    radius: 0.012,
    material: "steel",
    segments: 40,
  });
  capillary.name = "condensing-capillary";
  group.add(capillary);

  return group;
}

// ------------------------------------------------------------------ wiring

/** World position of a line at angle `angle`, radius `radius`, height `y`. */
function polar(angle: number, radius: number, y: number) {
  return new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
}

/**
 * Coaxial lines, straight down between plates in bundles, stepping inward at
 * each plate. Every line is clamped at every plate (the thermalisation the
 * whole layout exists for), input lines carry an attenuator at the 4 K, still
 * and mixing chamber plates, and the readout output passes isolators below
 * the mixing chamber and a HEMT amplifier at 4 K on its way back up.
 */
function buildWiring(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, WIRING.id, true);
  const plates = CRYOSTAT_PLATES;
  const mxc = plates[plates.length - 1]!;
  const packageTop = QPU_MOUNT.y + QPU_MOUNT.shieldHeight / 2;

  for (const bundle of WIRING.bundles) {
    const dc = bundle.kind === "dc";
    for (let line = 0; line < bundle.lines; line += 1) {
      const angle = bundle.angle + (line - (bundle.lines - 1) / 2) * WIRING.pitch;
      const points: THREE.Vector3[] = [];
      for (let i = 0; i < plates.length - 1; i += 1) {
        const above = plates[i]!;
        const below = plates[i + 1]!;
        const r = spanRadius(i);
        // Through the plate above, straight down, then a short jog just above
        // the plate below where the radius steps in.
        points.push(polar(angle, r, above.y + (i === 0 ? 0.1 : 0)));
        points.push(polar(angle, r, below.y + 0.2));
      }
      const last = spanRadius(plates.length - 2);
      points.push(polar(angle, last, mxc.y));
      if (dc) {
        // DC looms end on a breakout at the mixing chamber plate.
        points.push(polar(angle, last * 0.9, mxc.y - 0.16));
      } else {
        // Microwave lines continue to the package's connectors.
        points.push(polar(angle, last * 0.85, mxc.y - 0.12));
        points.push(polar(angle, 0.3, packageTop + 0.12));
        points.push(polar(angle, 0.2, packageTop + 0.02));
      }
      const run = coaxRun({
        points,
        radius: dc ? 0.008 : 0.011,
        material: dc ? "copper" : "semirigid",
        segments: 120,
      });
      run.name = `coax-${bundle.id}-${line}`;
      group.add(run);

      const inbound = bundle.kind === "drive" || bundle.kind === "flux" || bundle.kind === "readout-in";
      if (inbound) {
        for (const stageId of WIRING.attenuatorStages) {
          const index = plates.findIndex((p) => p.id === stageId);
          const spec = plates[index]!;
          // In the straight run of the line: below the plate where the line
          // continues downward, above it at the mixing chamber, where the
          // line turns in toward the package immediately below.
          const lastPlate = index === plates.length - 1;
          const r = spanRadius(lastPlate ? index - 1 : index);
          const att = inlineBlock({ length: 0.1, radius: 0.02, material: "attenuator" });
          att.position.copy(polar(angle, r, spec.y + (lastPlate ? 0.11 : -0.12)));
          att.name = `attenuator-${spec.id}-${bundle.id}-${line}`;
          group.add(att);
        }
      }
    }

    // A thermalisation clamp across the bundle at every plate.
    for (let i = 1; i < plates.length; i += 1) {
      const spec = plates[i]!;
      const r = spanRadius(Math.min(i, plates.length - 2));
      const width = Math.max(0.08, bundle.lines * WIRING.pitch * r + 0.05);
      const clamp = slab({ width, depth: 0.05, height: 0.04, material: "copper" });
      clamp.position.copy(polar(bundle.angle, r, spec.y + spec.thickness / 2 + 0.02));
      clamp.rotation.y = -bundle.angle + Math.PI / 2;
      group.add(clamp);
    }
  }

  group.add(buildHemt());
  group.add(buildIsolators());
  return group;
}

/** The HEMT: a gold box in the output line, bolted under the 4 K plate. */
function buildHemt(): THREE.Object3D {
  const bundle = WIRING.bundles.find((b) => b.kind === "readout-out") as LineBundle;
  const index = CRYOSTAT_PLATES.findIndex((p) => p.id === HEMT.plate);
  const spec = CRYOSTAT_PLATES[index]!;
  const r = spanRadius(index);
  const box = slab({ width: 0.24, depth: 0.12, height: 0.13, material: "goldCopper" });
  tagPart(box, HEMT.id, true);
  box.position.copy(polar(bundle.angle, r - 0.02, spec.y - spec.thickness / 2 - 0.08));
  box.rotation.y = -bundle.angle + Math.PI / 2;
  outline(box, { opacity: 0.3 });
  for (const side of [-1, 1]) {
    const sma = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.05, 10), material("steel"));
    sma.rotation.z = Math.PI / 2;
    sma.position.x = side * 0.14;
    box.add(sma);
  }
  // Bias wires to the room-temperature supply.
  const bias = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 6), material("copper"));
  bias.position.set(0.06, 0.2, 0);
  box.add(bias);
  return box;
}

/**
 * Below the mixing chamber plate, on the readout output: a pair of isolators
 * (the cylinders are their magnets) and a parametric amplifier, all shielding
 * the qubits from noise travelling back down the output line.
 */
function buildIsolators(): THREE.Object3D {
  const bundle = WIRING.bundles.find((b) => b.kind === "readout-out") as LineBundle;
  const group = new THREE.Group();
  tagPart(group, ISOLATORS.id, true);
  const base = polar(bundle.angle, 0.5, ISOLATORS.y);
  group.position.copy(base);
  group.rotation.y = -bundle.angle + Math.PI / 2;

  const bracket = slab({ width: 0.42, depth: 0.04, height: 0.26, material: "copper" });
  bracket.position.set(0, 0, -0.07);
  group.add(bracket);
  for (let i = 0; i < 2; i += 1) {
    const body = slab({ width: 0.11, depth: 0.08, height: 0.09, material: "aluminium" });
    body.position.set(-0.12 + i * 0.13, 0.05, 0);
    outline(body, { opacity: 0.3 });
    const magnet = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16), material("darkSteel"));
    magnet.rotation.x = Math.PI / 2;
    magnet.position.z = 0.055;
    body.add(magnet);
    group.add(body);
  }
  const twpa = slab({ width: 0.16, depth: 0.07, height: 0.07, material: "goldCopper" });
  twpa.position.set(0.11, -0.07, 0);
  outline(twpa, { opacity: 0.3 });
  group.add(twpa);
  // Mounting post up to the mixing chamber plate.
  const mxc = CRYOSTAT_PLATES[CRYOSTAT_PLATES.length - 1]!;
  const postLength = mxc.y - mxc.thickness / 2 - (ISOLATORS.y + 0.13);
  const post = rod({ radius: 0.018, length: postLength, material: "copper" });
  post.position.set(0, 0.13 + postLength / 2, -0.07);
  group.add(post);
  return group;
}

// ------------------------------------------------------------------ the QPU

/** The processor package and its shield can, hanging below the mixing chamber. */
function buildQpuMount(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "qpu-mount", false);
  group.position.y = QPU_MOUNT.y;

  const shield = shieldCan({
    radius: QPU_MOUNT.shieldRadius,
    height: QPU_MOUNT.shieldHeight,
    material: "aluminium",
    closedTop: true,
    opacity: 0.24,
  });
  outline(shield, { opacity: 0.25 });
  tagPart(shield, "qpu-shield", true);
  group.add(shield);

  // A stand-in for the package at machine scale. The real package geometry is
  // built only when the user descends into the `package` stage; this proxy is
  // what the descent match-cut grows out of.
  const proxy = slab({ width: 0.3, depth: 0.3, height: 0.06, material: "goldCopper" });
  tagPart(proxy, "qpu-package", true);
  proxy.userData.descentProxy = "package";
  group.add(proxy);

  // The cold finger: three copper rods from the shield's lid up to the
  // underside of the mixing chamber plate, so the package is thermally and
  // mechanically tied to the coldest stage.
  const mxc = CRYOSTAT_PLATES[CRYOSTAT_PLATES.length - 1]!;
  const lidY = QPU_MOUNT.shieldHeight / 2;
  const plateUnderside = mxc.y - mxc.thickness / 2 - QPU_MOUNT.y;
  const length = plateUnderside - lidY;
  for (const bar of ringArray(3, QPU_MOUNT.shieldRadius * 0.7, () => {
    const holder = new THREE.Group();
    const post = rod({ radius: 0.022, length, material: "copper" });
    post.position.y = lidY + length / 2;
    holder.add(post);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.025, 12), material("copper"));
    foot.position.y = plateUnderside - 0.0125;
    holder.add(foot);
    return holder;
  })) {
    group.add(bar);
  }
  return group;
}

// ------------------------------------------------------------------ shields

/**
 * The outer vacuum can and the radiation shields, built hidden. They are
 * what a running machine actually looks like from outside, and the toolbar's
 * Shields control shows them; the strip-down control then lowers them off,
 * outermost first, the way they come off a real machine.
 */
function buildShields(): THREE.Object3D {
  const group = new THREE.Group();
  group.name = "shield-set";
  group.visible = false;

  for (const spec of SHIELDS) {
    const plateSpec = CRYOSTAT_PLATES.find((p) => p.id === spec.from)!;
    const top = plateSpec.y - plateSpec.thickness / 2;
    const height = top - spec.bottom;
    const can = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.radius, spec.radius, height, 64, 1, true),
      material(spec.material).clone(),
    );
    const mat = can.material as THREE.MeshStandardMaterial;
    mat.transparent = true;
    mat.opacity = spec.id === "shield-ovc" ? 0.16 : 0.12;
    mat.depthWrite = false;
    mat.side = THREE.DoubleSide;
    mat.userData = { shared: false, baseOpacity: mat.opacity };
    can.position.y = top - height / 2;
    can.name = spec.id;
    can.userData.restY = can.position.y;
    can.userData.drop = spec.drop;
    can.renderOrder = 2;
    outline(can, { opacity: 0.22, threshold: 30 });
    // The flange ring at the top of each can, where it bolts to its plate.
    const ring = new THREE.Mesh(new THREE.TorusGeometry(spec.radius, 0.025, 6, 64), material("steel"));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = height / 2 - 0.02;
    can.add(ring);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(spec.radius, 64), mat);
    floor.rotation.x = Math.PI / 2;
    floor.position.y = -height / 2;
    can.add(floor);
    group.add(can);
  }
  // The controller owns these materials' opacity; keep highlighting off them.
  group.traverse((node) => {
    node.userData.noHighlight = true;
  });
  return group;
}
