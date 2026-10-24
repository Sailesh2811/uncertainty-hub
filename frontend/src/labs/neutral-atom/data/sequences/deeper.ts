import type { Sequence } from "./types";

/** Go deeper: six rungs from the lab to a single Rydberg atom. */
export const DEEPER: Sequence = {
  id: "deeper",
  title: "Go deeper: from the lab to one atom",
  shortTitle: "Go deeper",
  subtitle: "Six rungs of the scale ladder",
  steps: [
    {
      id: "01",
      stage: "lab",
      component: "glass-cell",
      title: "The installation, about 3 meters",
      body: "A room of optical tables and racks. The one object that holds qubits is a glass cell about the size of a fist. Click it, and descend.",
    },
    {
      id: "02",
      stage: "vacuum",
      component: "mot-region",
      title: "Inside the cell, about 5 centimeters",
      body: "The cell is cut open. Pumps, a dispenser and a gauge sit on the pumping cross beyond the glass seal, and the atoms are at the center, in a region of a few millimeters.",
    },
    {
      id: "03",
      stage: "mot",
      component: "tweezer-focus",
      title: "The cold cloud, about a centimeter of beams",
      body: "Six beams cross in a cloud of ten million atoms. A tweezer is focused at its center, a point you cannot see at this scale.",
    },
    {
      id: "04",
      stage: "array",
      component: "tweezer-array",
      title: "The tweezer array, tens of micrometers",
      body: "Now each tweezer is a Gaussian beam focused to under a micrometer, and each holds one atom. The blockade radius is a sphere about 2 spacings across.",
    },
    {
      id: "05",
      stage: "zones",
      component: "zoned-array",
      title: "The zoned machine, half a millimeter",
      body: "Zoom out sideways: the same atoms arranged in storage, entangling and readout zones, with AOD tweezers moving them between.",
    },
    {
      id: "06",
      stage: "atom",
      component: "rydberg-state",
      title: "One atom, a nanometer",
      body: "A single rubidium atom is a set of levels. The ground state is 0.3 nanometers across, and the Rydberg state the lasers lift it to is 1300 times larger.",
    },
  ],
};
