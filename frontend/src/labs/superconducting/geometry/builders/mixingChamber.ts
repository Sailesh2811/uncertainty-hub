import * as THREE from "three";
import { tagPart } from "@lab-sc/engine/PartRegistry";
import { cutaway, fluidColumn, outline } from "../primitives";
import { material } from "../materials";
import { MIXING_STAGE as S } from "../specs/dilution.spec";

/**
 * Inside the mixing chamber.
 *
 * This is the one place in the whole machine where the cooling actually
 * happens, and it happens at a surface you can point at. Below about 867 mK the
 * mixture separates into two phases: nearly-pure ³He floating on ³He dissolved
 * in superfluid ⁴He. A ³He atom crossing downward through that surface moves
 * into a state of higher enthalpy, and the energy for that comes out of the
 * surroundings. It is evaporation, with the dilute phase playing the part of
 * the vapour.
 *
 * The geometry here is deliberately empty. The vessel is a shell, the two
 * phases are barely-tinted volumes, and the boundary is a disc — because the
 * subject of this stage is not an object, it is a population, and the
 * population is supplied by `ParticleField` at runtime so it can move, thin
 * out, and dissolve when the chamber is driven above the tricritical point.
 */
export function buildMixingChamber(): THREE.Group {
  const root = new THREE.Group();
  tagPart(root, "mixing-chamber-assembly", false);

  // Removes the near half of every vessel: the wall between the camera and the
  // contents, and nothing else. A plane through the origin with its normal
  // pointing away from the viewer keeps the far side, which is the side that
  // has to stay — without it you would be looking at an empty room rather than
  // into a pot.
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);

  // The pot itself, sectioned.
  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(S.vessel.radius, S.vessel.radius, S.vessel.height, 48),
    material("copper"),
  );
  cutaway(shell, plane);
  shell.name = "mixing-chamber-shell";
  root.add(shell);

  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(S.vessel.radius * 1.06, S.vessel.radius * 1.06, 0.22, 48),
    material("goldCopper"),
  );
  lid.position.y = S.vessel.height / 2 + 0.11;
  cutaway(lid, plane, { liner: false });
  lid.name = "mixing-chamber-lid";
  root.add(lid);

  const base = lid.clone();
  base.position.y = -S.vessel.height / 2 - 0.11;
  base.name = "mixing-chamber-base";
  root.add(base);

  // The two phases, barely tinted: they are the stage on which the particles
  // act, and an opaque volume would hide the thing worth watching.
  //
  // The tints are deliberately unequal, and the concentrated phase is the
  // stronger one. Both volumes are the same size on screen, so matching their
  // opacity would make the dilute phase read as the more substantial of the
  // two — which is the exact opposite of what a reader has to take away. The
  // dilute phase is thin, and it has to look thin.
  const upperHeight = S.vessel.height * 0.45;
  const concentrated = fluidColumn({
    radius: S.vessel.radius * 0.94,
    height: upperHeight,
    material: "he3Concentrated",
    opacity: 0.2,
  });
  concentrated.position.y = S.vessel.height / 2 - upperHeight / 2;
  tagPart(concentrated, "concentrated-phase", true);
  root.add(concentrated);

  const lowerHeight = S.vessel.height - upperHeight;
  const dilute = fluidColumn({
    radius: S.vessel.radius * 0.94,
    height: lowerHeight,
    material: "he3Dilute",
    opacity: 0.07,
  });
  dilute.position.y = -S.vessel.height / 2 + lowerHeight / 2;
  tagPart(dilute, "dilute-phase", true);
  root.add(dilute);

  // The boundary. Selectable, because it is the subject — but drawn thin,
  // because it really is a surface and not a membrane. `ParticleField` renders
  // the moving one on top of this; this disc is what a click resolves to and
  // what survives if motion is switched off.
  const boundary = new THREE.Mesh(
    new THREE.CylinderGeometry(S.vessel.radius * 0.94, S.vessel.radius * 0.94, 0.05, 48),
    material("he4Superfluid"),
  );
  const boundaryMaterial = (boundary.material as THREE.MeshStandardMaterial).clone();
  boundaryMaterial.transparent = true;
  boundaryMaterial.opacity = 0.45;
  boundaryMaterial.depthWrite = false;
  boundaryMaterial.side = THREE.DoubleSide;
  boundaryMaterial.userData = { shared: false };
  boundary.material = boundaryMaterial;
  boundary.position.y = S.vessel.height / 2 - upperHeight;
  outline(boundary, { opacity: 0.5 });
  tagPart(boundary, "phase-boundary", true);
  root.add(boundary);

  root.add(buildInlet());
  root.add(buildOutlet());
  root.add(buildColdFinger());

  return root;
}

/** Concentrated ³He arriving from the counterflow exchangers, into the top. */
function buildInlet(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "mxc-inlet", true);

  const x = -S.vessel.radius * 0.5;
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(S.inletBore, S.inletBore, 1.5, 20),
    material("he3Concentrated"),
  );
  tube.position.set(x, S.vessel.height / 2 + 0.6, 0);
  group.add(tube);

  // It discharges into the concentrated phase, above the boundary — incoming
  // ³He joins the phase it is already part of and works its way down.
  const nozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(S.inletBore * 1.25, S.inletBore, 0.26, 20),
    material("copper"),
  );
  nozzle.position.set(x, S.vessel.height / 2 - 0.3, 0);
  group.add(nozzle);
  return group;
}

/**
 * The dilute phase leaving from BELOW the boundary.
 *
 * The height of this outlet is not incidental. It draws from the dilute side,
 * so what leaves the chamber is ³He that has already crossed and already done
 * its cooling. An outlet above the boundary would short the circuit — the ³He
 * would go straight round again without ever changing phase.
 */
function buildOutlet(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "mxc-outlet", true);

  const x = S.vessel.radius * 0.5;
  const riser = new THREE.Mesh(
    new THREE.CylinderGeometry(S.outletBore, S.outletBore, S.vessel.height * 0.75, 20),
    material("he3Dilute"),
  );
  riser.position.set(x, -S.vessel.height * 0.1, 0);
  group.add(riser);

  const up = new THREE.Mesh(
    new THREE.CylinderGeometry(S.outletBore, S.outletBore, 1.5, 20),
    material("he3Dilute"),
  );
  up.position.set(x, S.vessel.height / 2 + 0.6, 0);
  group.add(up);

  // The intake mouth, sitting low in the dilute phase.
  const mouth = new THREE.Mesh(
    new THREE.CylinderGeometry(S.outletBore * 1.4, S.outletBore * 1.4, 0.2, 20),
    material("copper"),
  );
  mouth.position.set(x, -S.vessel.height / 2 + 0.35, 0);
  group.add(mouth);
  return group;
}

/**
 * The load path.
 *
 * Everything this refrigerator is for arrives through here: the processor hangs
 * below, and every milliwatt it and its wiring dissipate has to be carried up
 * this finger and across that boundary.
 */
function buildColdFinger(): THREE.Object3D {
  const group = new THREE.Group();
  tagPart(group, "mxc-cold-finger", true);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(S.coldFinger.radius, S.coldFinger.radius, S.coldFinger.length, 24),
    material("goldCopper"),
  );
  stem.position.y = -S.vessel.height / 2 - S.coldFinger.length / 2 - 0.22;
  outline(stem, { opacity: 0.4 });
  group.add(stem);

  const flange = new THREE.Mesh(
    new THREE.CylinderGeometry(S.coldFinger.radius * 1.8, S.coldFinger.radius * 1.8, 0.16, 28),
    material("goldCopper"),
  );
  flange.position.y = -S.vessel.height / 2 - S.coldFinger.length - 0.3;
  group.add(flange);
  return group;
}

/**
 * The establishing view.
 *
 * Aimed below the pot rather than at it. The console occupies the lower half
 * of the screen on this stage, so a centred subject would have its boundary —
 * the one thing this rung exists to show — sitting behind the controls that
 * move it. Dropping the orbit target lifts the whole vessel into the free
 * half of the frame.
 */
export function MIXING_CHAMBER_HOME() {
  return {
    position: new THREE.Vector3(4.8, -0.7, 16.2),
    target: new THREE.Vector3(0, -2.4, 0),
  };
}
