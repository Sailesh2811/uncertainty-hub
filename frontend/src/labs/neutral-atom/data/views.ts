import type { CameraPose } from "./schema";

/**
 * Named viewpoints on the lab, for getting around quickly.
 *
 * Orbiting a room of tables to find the glass cell is slow; these are the places
 * a visitor would actually walk to. Each is in the lab stage's space, and
 * choosing one from deeper in the scale ladder climbs back out first.
 */
export type LabView = {
  id: string;
  label: string;
  /** Keyboard shortcut, a digit. */
  key: string;
  hint: string;
  pose: CameraPose;
};

export const LAB_VIEWS: LabView[] = [
  {
    id: "overview",
    label: "Whole lab",
    key: "1",
    hint: "Both tables, the racks and the desk",
    pose: { position: [3.0, 6.6, 19.5], target: [-1.5, -0.5, -1.3] },
  },
  {
    id: "lasers",
    label: "Laser table",
    key: "2",
    hint: "Lasers, modulators, the cavity and the fiber couplers",
    pose: { position: [-2.0, 4.0, 7.4], target: [-4.6, -0.75, -0.4] },
  },
  {
    id: "cell",
    label: "Glass cell",
    key: "3",
    hint: "The cell, its coils, pumps and MOT optics",
    pose: { position: [5.1, 1.0, 3.7], target: [2.6, -0.3, -0.3] },
  },
  {
    id: "tweezers",
    label: "Tweezer optics",
    key: "4",
    hint: "The SLM, the crossed deflectors and the periscope",
    pose: { position: [0.0, 2.1, 2.3], target: [1.6, -0.55, -1.2] },
  },
  {
    id: "imaging",
    label: "Imaging breadboard",
    key: "5",
    hint: "Objective, dichroic and the two cameras",
    pose: { position: [4.7, 2.7, 3.1], target: [2.25, 0.8, -0.35] },
  },
  {
    id: "racks",
    label: "Electronics racks",
    key: "6",
    hint: "Coil supplies, RF drivers and real-time control",
    pose: { position: [9.4, 2.6, 2.4], target: [2.85, -0.1, -4.2] },
  },
  {
    id: "desk",
    label: "Control desk",
    key: "7",
    hint: "Where circuits go in and answers come out",
    pose: { position: [5.0, 1.0, 4.4], target: [7.2, -0.9, 0.2] },
  },
];
