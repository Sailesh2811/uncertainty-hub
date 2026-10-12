import type { Sequence } from "./types";

/** The scale ladder as a guided descent, including the multi-zone branch. */
export const DEEPER: Sequence = {
  id: "deeper",
  title: "Go deeper",
  shortTitle: "Go deeper",
  subtitle: "Nine orders of magnitude, one rung at a time",
  steps: [
    {
      id: "01",
      stage: "lab",
      component: "vacuum-chamber",
      title: "A few meters",
      body: "The lab. Tables, racks and a chamber the size of a football. Everything else in this story happens inside it.",
    },
    {
      id: "02",
      stage: "vacuum",
      component: "trap-assembly",
      title: "Thirty centimeters",
      body: "Inside the chamber, cut open. The trap sits at the center on a mount, surrounded by pumps, windows and feedthroughs.",
    },
    {
      id: "03",
      stage: "trap",
      component: "trap-body",
      title: "A couple of millimeters of electrodes",
      body: "The trap itself. The magnification is about 2000 times. The electrodes shown are drawn from the same geometry that the potentials are computed from.",
    },
    {
      id: "04",
      stage: "qccd",
      component: "qccd-chip",
      title: "One branch: a chip with many zones",
      body: "A larger trap chip with loading, storage and gate zones joined by junctions. Ions are moved between zones by changing the voltages on the electrodes in sequence.",
    },
    {
      id: "05",
      stage: "chain",
      component: "ion-chain",
      title: "Another branch: a chain of ions",
      body: "Back up and into the crystal itself. A few micrometers separate neighbors, and the whole chain is about fifty micrometers long. The scale readout says the magnification is about seventy thousand.",
    },
    {
      id: "06",
      stage: "atom",
      component: "ion-atom",
      title: "One atom, about a nanometer",
      body: "Seventy thousand times closer is a single ion. At this scale the ion's own structure matters: the energy levels the lasers connect, and the electron cloud that changes shape with the level. The magnification is more than two billion.",
    },
  ],
};
