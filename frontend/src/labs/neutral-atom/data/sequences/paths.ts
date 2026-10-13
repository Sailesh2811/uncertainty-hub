import * as THREE from "three";
import type { SignalPathSpec } from "@lab-na/engine/SignalRunner";
import type { SignalWaypoint } from "@lab-na/engine/route";
import { laser } from "@lab-na/data/lasers";
import {
  AOD_INPUT,
  BEAM_Y,
  CABLE_RUNS,
  CELL,
  DICHROIC,
  LANES,
  LANE_X,
  OPTIC_Y,
  SCMOS,
  SCMOS_BACK,
  SPLITTER,
  TWEEZER,
  TWEEZER_Z,
  couplerPoint,
  fibrePath,
  rydbergLauncher,
  tweezerPath,
} from "@lab-na/geometry/specs/lab.spec";

/**
 * Routes a signal takes through the lab.
 *
 * The routes are built from the same cable runs and fibre paths the builder
 * draws (`geometry/specs/lab.spec.ts`), so the pulse rides the cable rather
 * than a line near it, and moving a rack or a collimator moves the route.
 */
const points = (list: THREE.Vector3[]): SignalWaypoint[] =>
  list.map((p) => ({ kind: "point" as const, position: [p.x, p.y, p.z] as [number, number, number] }));

/** Joins legs into one route, dropping points that repeat the one before (a spline cannot take a zero-length span). */
function route(...legs: SignalWaypoint[][]): SignalWaypoint[] {
  const out: SignalWaypoint[] = [];
  for (const waypoint of legs.flat()) {
    const last = out[out.length - 1];
    if (last?.kind === "point" && waypoint.kind === "point") {
      const [ax, ay, az] = last.position;
      const [bx, by, bz] = waypoint.position;
      if (Math.hypot(ax - bx, ay - by, az - bz) < 0.02) continue;
    }
    out.push(waypoint);
  }
  return out;
}

const upper = LANES.find((lane) => lane.id === "rydbergUpper")!;
const centre = CELL.centre;

/** Desk to the control rack, up the tray to the modulator drivers, then the 480 nm light to the atoms. */
function gateCommand(): SignalWaypoint[] {
  const aom = upper.aom!;
  const lane = [
    new THREE.Vector3(aom, BEAM_Y + 0.14, upper.z),
    new THREE.Vector3(aom, BEAM_Y, upper.z),
    new THREE.Vector3(LANE_X.mirrorA, BEAM_Y, upper.z),
    new THREE.Vector3(LANE_X.mirrorA, BEAM_Y, upper.z + LANE_X.walk),
    couplerPoint(upper),
  ];
  return route(points(CABLE_RUNS.desk().reverse()), points(CABLE_RUNS.aom()), points(lane), points(fibrePath(upper)), points([rydbergLauncher(1), centre]));
}

/** The AOD drivers' RF to the deflectors, then the tweezer light up the periscope to the atoms. */
function aodDrive(): SignalWaypoint[] {
  const light = tweezerPath().slice(3);
  return route(points(CABLE_RUNS.aod()), points([new THREE.Vector3(AOD_INPUT.x, BEAM_Y, TWEEZER_Z), TWEEZER.periscope]), points(light));
}

/** Fluorescence up the objective to the sCMOS, its frames to the rack, then to the desk. */
function readout(): SignalWaypoint[] {
  return route(
    points([centre, DICHROIC, SPLITTER, new THREE.Vector3(SCMOS.x + 0.2, OPTIC_Y, SCMOS.z), SCMOS_BACK]),
    points(CABLE_RUNS.camera()),
    points(CABLE_RUNS.desk()),
  );
}

export const SIGNAL_PATHS: Record<string, SignalPathSpec> = {
  /** From the circuit on the control computer to the Rydberg light on the atoms. */
  "gate-command": {
    id: "gate-command",
    direction: "inbound",
    colour: laser("ryd-480").color,
    waypoints: gateCommand(),
    radius: 0.035,
    speed: 0.12,
  },
  /** From the waveform generator through the AODs to the tweezer objective. */
  "aod-drive": {
    id: "aod-drive",
    direction: "inbound",
    colour: laser("rf-aod").color,
    waypoints: aodDrive(),
    radius: 0.035,
    speed: 0.16,
  },
  /** From the atoms' fluorescence back to the answer on the computer. */
  readout: {
    id: "readout",
    direction: "outbound",
    colour: laser("cool-780").color,
    waypoints: readout(),
    radius: 0.035,
    speed: 0.14,
  },
};
