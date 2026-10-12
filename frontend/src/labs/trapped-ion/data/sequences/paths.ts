import * as THREE from "three";
import type { SignalPathSpec } from "@lab-ti/engine/SignalRunner";
import type { SignalWaypoint } from "@lab-ti/engine/route";
import { laser } from "../lasers";
import {
  BEAM_Y,
  CABLE_RUNS,
  CHAMBER,
  IMAGING,
  LANES,
  LANE_X,
  PORTS,
  RESONATOR_INPUT,
  couplerPoint,
  fibrePath,
  portTip,
} from "@lab-ti/geometry/specs/lab.spec";

/**
 * Routes a signal takes through the lab.
 *
 * The lab routes are built from the same cable runs and fibre paths the
 * builder draws (`geometry/specs/lab.spec.ts`), so the pulse rides the cable
 * rather than a line near it, and moving a rack or a port moves the route.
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

const raman = LANES.find((lane) => lane.id === "raman")!;
const chamberCentre = CHAMBER.centre;

/** Desk to the control rack, then up the tray to the modulator drivers on the shelf. */
function gateCommand(): SignalWaypoint[] {
  const desk = CABLE_RUNS.desk().reverse();
  const aom = CABLE_RUNS.aom();
  // The AOD's RF lead from the drivers, then the Raman light itself.
  const aod = raman.aod!;
  const lane = [
    new THREE.Vector3(aod, BEAM_Y + 0.14, raman.z),
    new THREE.Vector3(aod, BEAM_Y, raman.z),
    new THREE.Vector3(LANE_X.mirrorA, BEAM_Y, raman.z),
    new THREE.Vector3(LANE_X.mirrorA, BEAM_Y, raman.z + LANE_X.walk),
    couplerPoint(raman),
  ];
  return route(points(desk), points(aom), points(lane), points(fibrePath(raman)), points([portTip(PORTS.addressing, 0.02), chamberCentre]));
}

/** Fluorescence up the imaging column, the PMT's counts to the rack, then to the desk. */
function readout(): SignalWaypoint[] {
  const cube = new THREE.Vector3(chamberCentre.x, IMAGING.cubeY, chamberCentre.z);
  const pmtEnd = new THREE.Vector3(chamberCentre.x + 0.92, IMAGING.cubeY, chamberCentre.z);
  return route(points([chamberCentre, cube]), points(CABLE_RUNS.pmt(pmtEnd)), points(CABLE_RUNS.desk()));
}

/** RF source, along the tray, down to the resonator, into the feedthrough. */
function trapRf(): SignalWaypoint[] {
  return route(points(CABLE_RUNS.rf()), points([RESONATOR_INPUT, portTip(PORTS.rf, 0.02), chamberCentre]));
}

export const SIGNAL_PATHS: Record<string, SignalPathSpec> = {
  /** From the circuit on the control computer to the Raman light on the ion. */
  "gate-command": {
    id: "gate-command",
    direction: "inbound",
    colour: laser("raman-355").color,
    waypoints: gateCommand(),
    radius: 0.035,
    speed: 0.12,
  },
  /** From the ion's fluorescence back to the answer on the computer. */
  readout: {
    id: "readout",
    direction: "outbound",
    colour: laser("cool-369").color,
    waypoints: readout(),
    radius: 0.035,
    speed: 0.14,
  },
  /** The RF that makes the trap field. */
  "trap-rf": {
    id: "trap-rf",
    direction: "inbound",
    colour: laser("rf-trap").color,
    waypoints: trapRf(),
    radius: 0.035,
    speed: 0.2,
  },
};
