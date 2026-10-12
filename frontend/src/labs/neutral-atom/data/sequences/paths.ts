import type { SignalPathSpec } from "@lab-na/engine/SignalRunner";
import { laser } from "@lab-na/data/lasers";

/**
 * Routes a signal takes through real parts of the lab. A route is a list of
 * component ids, so if a part moves in the strip-down view the route moves
 * with it.
 */
const part = (partId: string) => ({ kind: "part" as const, partId });

export const SIGNAL_PATHS: Record<string, SignalPathSpec> = {
  /** From the circuit on the control computer to the Rydberg light on the atoms. */
  "gate-command": {
    id: "gate-command",
    direction: "inbound",
    colour: laser("ryd-480").color,
    waypoints: [part("control-computer"), part("fpga-control"), part("aom-bank"), part("laser-rydberg-upper"), part("beam-optics"), part("glass-cell")],
    radius: 0.03,
    speed: 0.22,
  },
  /** From the waveform generator through the AODs to the tweezer objective. */
  "aod-drive": {
    id: "aod-drive",
    direction: "inbound",
    colour: laser("rf-aod").color,
    waypoints: [part("awg"), part("rf-drivers"), part("aod-unit"), part("beam-optics"), part("tweezer-objective")],
    radius: 0.03,
    speed: 0.25,
  },
  /** From the atoms' fluorescence back to the answer on the computer. */
  readout: {
    id: "readout",
    direction: "outbound",
    colour: laser("cool-780").color,
    waypoints: [part("glass-cell"), part("tweezer-objective"), part("imaging-path"), part("scmos-camera"), part("fpga-control"), part("control-computer")],
    radius: 0.03,
    speed: 0.22,
  },
};
