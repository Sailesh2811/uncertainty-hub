import type { SignalPathSpec, SignalWaypoint } from "@lab-sc/engine/SignalRunner";
import { trunkCablePoints } from "@lab-sc/geometry/builders/electronics";
import { CRYOSTAT_PLATES, WIRING, spanRadius } from "@lab-sc/geometry/specs/cryostat.spec";

/**
 * The trunk cable a route travels, roof to feedthrough, as fixed points: the
 * racks and the tray do not move when the refrigerator is stripped down.
 */
function trunkWaypoints(route: number): SignalWaypoint[] {
  return trunkCablePoints(route).map((point) => ({
    kind: "point" as const,
    position: [point.x, point.y, point.z] as [number, number, number],
  }));
}

/**
 * Down a bundle of coax, one waypoint per plate, on the radius the lines
 * actually run at there. Anchored to the plates, so the route stretches
 * with them in a stripped-down view.
 */
function cryostatWaypoints(bundleId: string): SignalWaypoint[] {
  const bundle = WIRING.bundles.find((entry) => entry.id === bundleId);
  if (!bundle) return [];
  const last = CRYOSTAT_PLATES.length - 1;
  const points: SignalWaypoint[] = CRYOSTAT_PLATES.map((plate, index) => {
    const r = spanRadius(Math.min(index, last - 1));
    return {
      kind: "part" as const,
      partId: plate.id,
      offset: [Math.cos(bundle.angle) * r, 0, Math.sin(bundle.angle) * r] as [number, number, number],
    };
  });
  // The HEMT sits in the readout output just below the 4 K plate.
  if (bundle.kind === "readout-out") {
    points.splice(3, 0, { kind: "part", partId: "hemt-amplifier" });
  }
  return points;
}

/**
 * Signal routes, expressed as the components they pass through.
 *
 * Waypoints name real parts rather than coordinates, so a route follows its
 * hardware: explode the refrigerator and the control path stretches with it.
 * That is the whole argument for anchoring to the registry — the route is not
 * a drawing of the path, it is the path.
 */
export const SIGNAL_PATHS: Record<string, SignalPathSpec> = {
  /** Room-temperature rack down to the processor, on the drive line. */
  "machine-inbound": {
    id: "machine-inbound",
    direction: "inbound",
    colour: "#f06ab4",
    // Room scale: thick enough to read from across the room.
    radius: 0.05,
    waypoints: [
      { kind: "part", partId: "awg-dac", offset: [0, 0, 0.92] },
      ...trunkWaypoints(0),
      ...cryostatWaypoints("drive"),
      { kind: "part", partId: "qpu-package", offset: [0, 0.1, 0] },
    ],
  },

  /** The measurement coming back out, amplified on the way. */
  "machine-outbound": {
    id: "machine-outbound",
    direction: "outbound",
    colour: "#7fe3c0",
    // Room scale: thick enough to read from across the room.
    radius: 0.05,
    waypoints: [
      { kind: "part", partId: "adc-digitiser", offset: [0, 0, 0.92] },
      ...trunkWaypoints(3),
      ...cryostatWaypoints("readout-out"),
      { kind: "part", partId: "cryo-isolators", offset: [0, 0.05, 0.04] },
      { kind: "part", partId: "qpu-package", offset: [0, 0.1, 0] },
    ],
  },

  /** On-chip: the drive line reaching the qubit. */
  drive: {
    id: "drive",
    direction: "inbound",
    colour: "#f06ab4",
    waypoints: [
      { kind: "part", partId: "drive-line", offset: [0, 0.25, -2.4] },
      { kind: "part", partId: "drive-line", offset: [0, 0.25, 0] },
      { kind: "part", partId: "shunt-capacitor", offset: [-1.2, 0.25, 0] },
      { kind: "part", partId: "josephson-junction", offset: [0, 0.25, 0] },
    ],
  },

  /**
   * Cooper pairs crossing the barrier.
   *
   * Short, slow and paired: the point is not that something moves but that
   * charge crosses an insulator in twos, carrying the condensate's phase.
   */
  "junction-tunnelling": {
    id: "junction-tunnelling",
    direction: "inbound",
    colour: "#c9b8ff",
    pulse: "pair",
    radius: 0.012,
    speed: 0.16,
    waypoints: [
      { kind: "part", partId: "junction-electrode-bottom", offset: [0, 0.2, 0] },
      { kind: "part", partId: "tunnel-barrier", offset: [0, 0, 0] },
      { kind: "part", partId: "junction-electrode-top", offset: [0, -0.2, 0] },
    ],
  },

  /** On-chip: the qubit answering through its resonator. */
  readout: {
    id: "readout",
    direction: "outbound",
    colour: "#7fe3c0",
    waypoints: [
      { kind: "part", partId: "readout-resonator", offset: [1.4, 0.25, 2.6] },
      { kind: "part", partId: "readout-resonator", offset: [0.4, 0.25, 0] },
      { kind: "part", partId: "shunt-capacitor", offset: [1.2, 0.25, 0] },
      { kind: "part", partId: "josephson-junction", offset: [0, 0.25, 0] },
    ],
  },
};
