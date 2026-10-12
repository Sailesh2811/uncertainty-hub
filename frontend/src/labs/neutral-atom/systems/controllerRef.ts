import type { MachineController } from "./MachineController";

/**
 * The live controller, for panels that need to ask the 3D layer for
 * something (rebuild a stage, play a schedule). Panels otherwise talk to the
 * simulation store only, so they stay usable if the canvas fails to start.
 */
let current: MachineController | null = null;

export const setController = (controller: MachineController | null) => {
  current = controller;
};
export const getController = () => current;
