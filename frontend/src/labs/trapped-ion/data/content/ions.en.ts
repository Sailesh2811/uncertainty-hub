import { ION_IDS } from "../components/ion";
import type { ContentRecord } from "../schema";

/**
 * One generic card per possible ion. The panel for an ion also embeds a live
 * widget with that ion's species, state and motion, so this text stays about
 * what any ion in the chain is and the numbers come from the simulation.
 */
export const IONS_CONTENT: Record<string, ContentRecord> = Object.fromEntries(
  ION_IDS.map((id, i) => [
    id,
    {
      tagline: `Ion ${i + 1} of the chain, a single trapped atom holding one qubit.`,
      summary:
        "A single charged atom, held in place by the trap fields and by the push of its neighbors. It holds one qubit in two internal levels. When light at the detection wavelength shines on it, it glows if the qubit is in the bright state and stays dark in the other.",
      why: "Every qubit in the machine is one of these. The ion is the memory, the computation happens by changing its internal state and its coupling to the shared motion of the chain, and the answer is read by looking at whether it glows.",
      whatBreaks:
        "If the ion is lost from the chain by a collision or a bad laser setting, the qubit is gone and the chain reorders or must be reloaded. If it is shelved in a level the lasers do not address, it appears dark and a readout error follows.",
      engineering:
        "Each ion sits on the trap axis a few micrometers from its neighbors. It is addressed by a tightly focused beam steered to its position, and imaged onto a detector pixel or a photomultiplier channel. The default species is 171Yb+, which has a hyperfine clock qubit; other species are available from the species switch.",
      physics:
        "The ion's position is set by the balance of the axial trap force and the Coulomb repulsion of the other ions. Its qubit lives in two long-lived internal levels. Its motion is part of the chain's shared normal modes, which is what lets lasers entangle it with any other ion.",
      quantities: [
        { label: "Spacing to neighbor", value: "3 to 6", unit: "µm", class: "typical", note: "Set by the axial frequency and the number of ions." },
        { label: "Lifetime in the trap", value: "hours to days", class: "typical", note: "Limited by collisions with background gas at ultra-high vacuum." },
      ],
    } satisfies ContentRecord,
  ]),
);
