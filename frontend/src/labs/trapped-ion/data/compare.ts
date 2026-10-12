import type { ValueClass } from "./schema";

/**
 * Trapped ions against superconducting qubits, side by side. Neutral by
 * design: each row gives both sides' typical numbers and says what the trade
 * is. Numbers are typical of published devices, not of any product, and every
 * one carries a class. Superconducting numbers are here only for comparison.
 */
export type CompareSide = { value: string; class: ValueClass; note?: string };

export type CompareRow = {
  id: string;
  label: string;
  ion: CompareSide;
  sc: CompareSide;
  /** What the difference means in practice. */
  tradeoff: string;
};

export const COMPARE_ROWS: CompareRow[] = [
  {
    id: "gate-time",
    label: "Two-qubit gate time",
    ion: { value: "10 to 200 µs", class: "typical", note: "Set by the motional frequencies, a few hundred kHz to a few MHz." },
    sc: { value: "20 to 100 ns", class: "typical" },
    tradeoff: "Superconducting gates are about a thousand times faster. Ion machines make up some of the gap with much longer coherence and with fewer error-correction rounds per useful operation, but raw clock speed favors superconducting hardware.",
  },
  {
    id: "coherence",
    label: "Qubit coherence time",
    ion: { value: "seconds to minutes", class: "typical", note: "Clock states in a shielded field; an hour has been shown with dynamical decoupling." },
    sc: { value: "50 to 500 µs", class: "typical" },
    tradeoff: "Ion qubits are natural atoms with no fabrication variation and almost no loss. Superconducting qubits are made objects that couple to their environment through the chip.",
  },
  {
    id: "fidelity",
    label: "Best two-qubit fidelity",
    ion: { value: "above 99.9 %", class: "typical", note: "Demonstrated on small numbers of ions." },
    sc: { value: "99.5 to 99.9 %", class: "typical" },
    tradeoff: "The best ion results are somewhat higher, on small systems. Numbers for large processors are lower on both sides and vary between devices.",
  },
  {
    id: "connectivity",
    label: "Connectivity",
    ion: { value: "all-to-all in a chain", class: "architecture-dependent", note: "Any pair of ions couples through shared motion." },
    sc: { value: "nearest neighbor", class: "architecture-dependent", note: "Typically a square or heavy-hex lattice." },
    tradeoff: "All-to-all connectivity avoids the SWAP gates a lattice needs for distant pairs, which the composer shows for your circuit. The cost is that long chains have crowded modes, so large machines split into zones.",
  },
  {
    id: "readout",
    label: "Readout",
    ion: { value: "100 µs to 1 ms", class: "typical", note: "Fluorescence counting, 99.9 % range." },
    sc: { value: "0.3 to 2 µs", class: "typical" },
    tradeoff: "Ion readout is slow but very accurate; superconducting readout is fast but needs amplifier chains.",
  },
  {
    id: "temperature",
    label: "Operating temperature",
    ion: { value: "room temperature trap in UHV", class: "typical", note: "Some traps are cooled to about 4 to 10 K to cut heating." },
    sc: { value: "about 10 mK", class: "typical" },
    tradeoff: "An ion trap needs ultra-high vacuum and laser cooling of the ions themselves, but no refrigerator for the chip. Superconducting chips need a dilution refrigerator and cabling through its stages.",
  },
  {
    id: "scaling",
    label: "Main scaling bottlenecks",
    ion: { value: "laser addressing, shuttling speed, wiring and DACs, crosstalk, trap fabrication", class: "approximate" },
    sc: { value: "wiring into the refrigerator, cryogenic control, fabrication yield, crosstalk and frequency crowding", class: "approximate" },
    tradeoff: "Neither path has a settled route to millions of qubits. Ions need optical delivery to many zones; superconducting chips need many cold lines. Both are active engineering problems.",
  },
  {
    id: "size",
    label: "Qubit size and density",
    ion: { value: "about 5 µm between ions; trap a few mm to cm", class: "typical" },
    sc: { value: "100 µm to 1 mm per qubit", class: "typical" },
    tradeoff: "Ions are small, but the apparatus around them (vacuum, optics) is large.",
  },
];
