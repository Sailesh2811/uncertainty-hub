import type { StageId } from "./schema";

/**
 * The simulation tabs, as data: which stages each belongs to and what it is
 * called. The dock shows the tabs of the current stage; search, deep links
 * and sequences refer to a tab by id. The numbers behind every tab come from
 * the hardware chapters' own physics (src/components/chapters/figures, through
 * `@site`), so the lab and the lessons compute the same thing.
 */
export type SimTab = {
  id: string;
  label: string;
  /** One line shown under the tab when it is open. */
  blurb: string;
  stages: StageId[];
};

export const SIM_TABS: SimTab[] = [
  { id: "heat", label: "Wiring heat", blurb: "How many qubits the refrigerator can wire before a stage runs out of cooling power.", stages: ["machine", "cryostat"] },
  { id: "photons", label: "Thermal photons", blurb: "Room-temperature noise coming down a drive line, and the attenuators that stop it.", stages: ["machine", "cryostat", "package"] },
  { id: "fridge", label: "Refrigerator", blurb: "Run the dilution refrigerator: still heater and heat load against base temperature.", stages: ["cryostat", "mixing-chamber", "still"] },
  { id: "pulse", label: "Pulses", blurb: "A microwave pulse as a rotation, and the leakage a fast pulse causes without DRAG.", stages: ["machine", "chip", "transmon"] },
  { id: "readout", label: "Readout", blurb: "Dispersive shift, Purcell decay and the readout error for an integration time.", stages: ["package", "chip", "transmon"] },
  { id: "coherence", label: "T1 budget", blurb: "Dielectric loss, Purcell decay and other channels combined into one T1.", stages: ["package", "chip", "transmon"] },
  { id: "collisions", label: "Frequency plan", blurb: "Fabrication spread against frequency collisions on a heavy-hex and a square lattice.", stages: ["chip"] },
  { id: "transmon", label: "Transmon", blurb: "From junction current and shunt capacitance to EJ, EC, frequency and charge noise.", stages: ["chip", "transmon", "junction"] },
  { id: "junction", label: "Junction", blurb: "Junction size and resistance to critical current, the number fabrication has to hit.", stages: ["transmon", "junction"] },
];

export const simTab = (id: string | null) => SIM_TABS.find((t) => t.id === id) ?? null;

/** The tab a stage opens on. */
export const defaultTab = (stage: StageId): string => {
  switch (stage) {
    case "machine":
      return "heat";
    case "package":
      return "readout";
    case "chip":
      return "collisions";
    case "transmon":
      return "transmon";
    case "junction":
      return "junction";
    case "cryostat":
    case "mixing-chamber":
    case "still":
      return "fridge";
  }
};
