import type { CameraPose } from "./schema";

/**
 * Named viewpoints on the lab, for getting around quickly.
 *
 * Orbiting a room of tables to find the chamber is slow; these are the places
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
    hint: "Lasers, modulators and the fibre couplers",
    pose: { position: [-2.4, 3.4, 6.2], target: [-4.9, -0.75, -0.4] },
  },
  {
    id: "chamber",
    label: "Vacuum chamber",
    key: "3",
    hint: "The chamber, its coils, pumps and optics",
    pose: { position: [5.0, 1.0, 3.4], target: [2.7, -0.25, -0.3] },
  },
  {
    id: "imaging",
    label: "Imaging column",
    key: "4",
    hint: "Objective, beam splitter, PMT and camera",
    pose: { position: [4.8, 2.6, 2.8], target: [2.7, 0.7, -0.3] },
  },
  {
    id: "racks",
    label: "Electronics racks",
    key: "5",
    hint: "DC, RF and real-time control",
    pose: { position: [9.2, 1.7, 0.6], target: [2.8, -0.3, -4.4] },
  },
  {
    id: "desk",
    label: "Control desk",
    key: "6",
    hint: "Where circuits go in and answers come out",
    pose: { position: [5.0, 1.0, 4.4], target: [7.2, -0.9, 0.2] },
  },
];
