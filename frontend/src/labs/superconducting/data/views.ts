import type { CameraPose } from "./schema";

/**
 * Named viewpoints on the machine, for getting around quickly.
 *
 * Orbiting a two-metre installation to find the cold end is slow; these are
 * the places a visitor standing in the room would actually walk to. Each is
 * in the machine stage's space, and choosing one from deeper in the scale
 * ladder climbs back out first.
 */
export type MachineView = {
  id: string;
  label: string;
  /** Keyboard shortcut, a digit. */
  key: string;
  hint: string;
  pose: CameraPose;
};

export const MACHINE_VIEWS: MachineView[] = [
  {
    id: "overview",
    label: "Whole room",
    key: "1",
    hint: "The full installation",
    pose: { position: [8.4, 3.6, 17.6], target: [-2.2, 0.1, -0.6] },
  },
  {
    id: "fridge",
    label: "Refrigerator",
    key: "2",
    hint: "The stack of temperature stages",
    pose: { position: [5.6, 1.8, 9.2], target: [0, 0.2, 0] },
  },
  {
    id: "top",
    label: "Top deck",
    key: "3",
    hint: "Feedthroughs, pulse-tube head and pumping lines",
    pose: { position: [3.4, 6.4, 4.6], target: [0, 3.1, 0] },
  },
  {
    id: "cold",
    label: "Cold end",
    key: "4",
    hint: "Mixing chamber, isolators and the processor",
    pose: { position: [2.6, -1.0, 3.9], target: [0, -1.95, 0] },
  },
  {
    id: "racks",
    label: "Electronics",
    key: "5",
    hint: "Control, readout and compute racks",
    pose: { position: [1.0, 1.6, 6.2], target: [-5.2, -0.4, 0] },
  },
  {
    id: "helium",
    label: "Helium plant",
    key: "6",
    hint: "Gas handling, storage tanks and the compressor",
    pose: { position: [9.8, 1.8, 6.6], target: [4.6, -1.2, -1.2] },
  },
];
