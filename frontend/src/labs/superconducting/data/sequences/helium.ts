import type { Sequence } from "./types";

/**
 * "Follow the ³He" — one atom, all the way round the loop.
 *
 * The sibling of "Follow the signal", and it exists for the same reason. A
 * signal is not an abstraction that happens somewhere unspecified; neither is
 * cooling. It is a specific atom of a specific isotope crossing a specific
 * surface, and everything else in the machine is there to keep that happening.
 *
 * The route is deliberately a circle rather than a descent. It starts and ends
 * in the same rack at room temperature, because the single most common
 * misunderstanding about a dilution refrigerator is that the helium is consumed
 * — and the only way to settle that is to go all the way round and arrive back
 * where you began.
 */
export const HELIUM: Sequence = {
  id: "helium",
  title: "Follow the ³He",
  subtitle: "One closed loop, from a room-temperature gas bottle to 10 mK and back",
  steps: [
    {
      id: "h1",
      stage: "machine",
      component: "gas-handling-system",
      title: "It starts at room temperature",
      body: "Not in the cryostat. Most of the helium-3 in a running refrigerator is a gas at 300 K, in this rack of pumps and valves beside the machine. The cold part of the circuit is the short part.",
    },
    {
      id: "h2",
      stage: "machine",
      component: "storage-dumps",
      title: "The whole charge lives here",
      body: "Helium-3 is about one part in ten million of natural helium. Essentially all of it comes from tritium decay in weapons stockpiles, and a machine's charge is worth a serious fraction of the machine. That is why this loop is sealed rather than vented.",
    },
    {
      id: "h3",
      stage: "machine",
      component: "he3-circulation-pump",
      title: "Pushed back into the circuit",
      body: "The circulation pump takes helium-3 that the still pump has drawn off, sends it through a liquid-nitrogen trap to remove anything that would freeze downstream, and returns it to the top of the cryostat under pressure.",
    },
    {
      id: "h4",
      stage: "cryostat",
      component: "condenser-4k",
      title: "It becomes a liquid",
      body: "Inside now, seen without the shields and the vacuum can. The gas has been cooled against each stage on the way down, and here, against the coldest thing the pulse tube can reach, it condenses. From this point on it is liquid.",
    },
    {
      id: "h5",
      stage: "cryostat",
      component: "flow-impedance",
      title: "A constriction that keeps it liquid",
      body: "A capillary a few tens of micrometres across. It restricts the flow enough to hold the pressure up behind it, and that pressure is what stops the helium-3 flashing back to vapour as it cools further. It is also the narrowest passage in the machine, and the thing a speck of frozen air blocks.",
    },
    {
      id: "h6",
      stage: "cryostat",
      component: "still-heat-exchanger",
      title: "Down to 0.7 K",
      body: "Precooled against the still itself. The layout of this whole machine follows one rule (do each job at the warmest stage that can still do it), because cooling power is vastly cheaper up here than it is at the bottom.",
    },
    {
      id: "h7",
      stage: "cryostat",
      component: "counterflow-exchangers",
      title: "Cooled by helium on its way out",
      body: "The incoming stream runs against the outgoing one through a stack packed with sintered silver. Helium-3 arriving at the mixing chamber even slightly too warm costs cooling power that the T² law makes ruinously expensive, so the outgoing stream is spent cooling the incoming one.",
      explode: 0.25,
    },
    {
      id: "h8",
      stage: "mixing-chamber",
      component: "concentrated-phase",
      title: "It arrives in the concentrated phase",
      body: "Inside the mixing chamber. Nearly pure helium-3, floating on top. It floats because it is the lighter of the two, not because it is warmer. Both phases here are at the lowest temperature in the machine.",
    },
    {
      id: "h9",
      stage: "mixing-chamber",
      component: "phase-boundary",
      title: "It crosses. This is the cooling.",
      body: "A helium-3 atom moving down through this surface into the dilute phase gains enthalpy, and takes that energy from its surroundings. It is evaporation, with the dilute phase as the vapour, and because helium-3 stays 6.6 % soluble in helium-4 even at absolute zero, this vapour never runs out. That one number is why the method works at all.",
    },
    {
      id: "h10",
      stage: "mixing-chamber",
      component: "dilute-phase",
      title: "Now dissolved in a superfluid",
      body: "Below the boundary it is sparse (six atoms in every hundred) in a background of superfluid helium-4 that has no viscosity, carries no entropy, and does none of the work. It behaves as a mechanical vacuum, and the helium-3 moves through it almost as a gas would.",
    },
    {
      id: "h11",
      stage: "cryostat",
      component: "dilute-return-line",
      title: "It climbs, with nothing pushing it",
      body: "Back out to the cold circuit. No pump touches the mixing chamber. What moves this stream upward is osmotic pressure: the still end is kept helium-3-poor by the pumping, the mixing chamber end is saturated, and the gradient between them does the work.",
    },
    {
      id: "h12",
      stage: "still",
      component: "still-liquid",
      title: "It arrives in a pot of helium-4",
      body: "Inside the still, at about 0.7 K. The liquid here is roughly 99 % helium-4, because it came from the dilute phase. Look at the colours, then look up.",
    },
    {
      id: "h13",
      stage: "still",
      component: "still-vapour",
      title: "Only it evaporates",
      body: "The vapour above that liquid is over 90 % helium-3. At this temperature helium-4's vapour pressure has collapsed and helium-3's has not, so pumping the vapour space strips helium-3 out and leaves the helium-4 behind. No membrane, no filter: just two isotopes with very different vapour pressures.",
    },
    {
      id: "h14",
      stage: "machine",
      component: "gas-handling-system",
      title: "And back to where it started",
      body: "Pumped up the wide return line, out of the cryostat, and into the same rack it left. Nothing has been used up and nothing has been lost: the same atoms go round again, continuously, for as long as the machine runs. That continuity is why a quantum processor can sit at 10 mK for months.",
    },
  ],
};
