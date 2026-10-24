/**
 * Superconducting qubits, trapped ions and neutral atoms, side by side: the
 * one comparison table on the site. The /labs page draws it, and each of the
 * three 3D labs re-exports it from its data/compare.ts (through the `@site`
 * alias), so the page and the labs cannot disagree about a number.
 *
 * Neutral by design: each row gives the typical figures of the three
 * platforms and says what the trade is. Numbers are typical of published
 * devices, not of any product, and every one carries a class
 * (typical, approximate, architecture-dependent). Ranges are written
 * "x to y", never with a dash. Plain data, no JSX, so it can be read anywhere.
 */

/** The three platforms with a lab, in the order the /labs page shows them. */
export const PLATFORMS = [
  { id: 'sc', name: 'Superconducting', lab: 'superconducting' },
  { id: 'ion', name: 'Trapped ion', lab: 'trapped-ion' },
  { id: 'atom', name: 'Neutral atom', lab: 'neutral-atom' },
]

/** The value classes a side may carry. */
export const VALUE_CLASSES = ['computed', 'typical', 'approximate', 'architecture-dependent', 'illustrative']

export const COMPARE_ROWS = [
  {
    id: "gate-time",
    label: "Two-qubit gate time",
    atom: { value: "0.2 to 1 µs", class: "typical", note: "A Rydberg CZ pulse. Moving atoms into position adds hundreds of microseconds per layer." },
    ion: { value: "10 to 200 µs", class: "typical", note: "Set by the motional frequencies, a few hundred kHz to a few MHz." },
    sc: { value: "20 to 100 ns", class: "typical" },
    tradeoff: "The raw gate is fastest on a superconducting chip and slowest with ions, with atoms between them. Neutral atoms give up much of the advantage by moving, so a full layer takes hundreds of microseconds.",
  },
  {
    id: "coherence",
    label: "Qubit coherence time",
    atom: { value: "milliseconds to seconds", class: "typical", note: "T2* of a few ms from the tweezer light shift, echoed T2 near a second, longer for nuclear spins and optical clock states." },
    ion: { value: "seconds to minutes", class: "typical", note: "Clock states in a shielded field; an hour has been shown with dynamical decoupling." },
    sc: { value: "50 to 500 µs", class: "typical" },
    tradeoff: "Atoms and ions are natural objects with no fabrication variation. Superconducting qubits are made objects that couple to their environment through the chip, so their coherence is orders of magnitude shorter, and their gates are shorter by about the same factor.",
  },
  {
    id: "fidelity",
    label: "Best two-qubit fidelity",
    atom: { value: "about 99.5 %", class: "typical", note: "Parallel CZ gates on many pairs.", },
    ion: { value: "above 99.9 %", class: "typical", note: "Demonstrated on small numbers of ions." },
    sc: { value: "99.5 to 99.9 %", class: "typical" },
    tradeoff: "The best ion results are higher, on small systems. Neutral atoms have improved quickly and report high fidelity across many parallel gates. Numbers for large processors are lower on all sides and vary between devices.",
  },
  {
    id: "connectivity",
    label: "Connectivity",
    atom: { value: "reconfigurable, nonlocal", class: "architecture-dependent", note: "Any two atoms can be brought together by moving them, and many pairs gate at once." },
    ion: { value: "all-to-all in a chain", class: "architecture-dependent", note: "Any pair of ions couples through shared motion; large machines shuttle between zones." },
    sc: { value: "nearest neighbor", class: "architecture-dependent", note: "Typically a square or heavy-hex lattice." },
    tradeoff: "Neutral atoms and ions both avoid the SWAP gates a fixed lattice needs for distant pairs. The atom machine pays in move time, and the ion chain in crowded motional modes.",
  },
  {
    id: "counts",
    label: "Qubits demonstrated",
    atom: { value: "hundreds in gate-based machines; arrays of 6000 atoms", class: "approximate", note: "Trapped arrays are larger than the arrays used for computation." },
    ion: { value: "tens in one machine", class: "approximate", note: "A few tens of ions entangled in one trap." },
    sc: { value: "hundreds to over a thousand", class: "approximate", note: "On a single chip, with lower fidelity at the largest sizes." },
    tradeoff: "Counts depend on what is counted: trapped atoms, atoms in a defect-free array, or qubits that run a full circuit. The usable numbers are lower than the headline numbers on all three platforms.",
  },
  {
    id: "qec-cycle",
    label: "Error-correction cycle",
    atom: { value: "milliseconds", class: "approximate", note: "Dominated by imaging, rearrangement and moves." },
    ion: { value: "milliseconds", class: "approximate", note: "Slow gates and slow readout." },
    sc: { value: "about 1 µs", class: "typical" },
    tradeoff: "A faster cycle means errors are caught before they build up, which is the strength of superconducting hardware. Atoms and ions compensate with much longer coherence, so the number of cycles per coherence time is similar or higher.",
  },
  {
    id: "readout",
    label: "Readout",
    atom: { value: "1 to 20 ms", class: "typical", note: "Fluorescence imaging of presence or absence." },
    ion: { value: "100 µs to 1 ms", class: "typical", note: "Fluorescence counting, 99.9 % range." },
    sc: { value: "0.3 to 2 µs", class: "typical" },
    tradeoff: "Atom and ion readout are slow but very accurate and need no amplifier chains. Neutral atom readout also destroys or moves the atom unless survival imaging is used.",
  },
  {
    id: "temperature",
    label: "Operating temperature and infrastructure",
    atom: { value: "room-temperature cell in UHV, atoms at about 10 µK", class: "typical", note: "Some cells are cooled to 4 K for longer lifetimes." },
    ion: { value: "room-temperature trap in UHV", class: "typical", note: "Some traps are cooled to about 4 to 10 K to cut heating." },
    sc: { value: "about 10 mK", class: "typical", note: "In a dilution refrigerator, with cabling through its stages." },
    tradeoff: "Atoms and ions need ultra-high vacuum and many lasers but no cold chip. Superconducting chips need a refrigerator and wiring. Neutral atom machines are mostly optical tables.",
  },
  {
    id: "scaling",
    label: "Main scaling bottlenecks",
    atom: { value: "laser power per tweezer, atom loss, rearrangement time, vacuum lifetime", class: "approximate" },
    ion: { value: "shuttling speed, wiring and DACs, laser delivery, trap fabrication", class: "approximate" },
    sc: { value: "wiring into the refrigerator, cryogenic control, fabrication yield, crosstalk and frequency crowding", class: "approximate" },
    tradeoff: "None of the three has a settled route to millions of qubits. Atoms need power and parallel control of light; ions need many zones with electrodes; superconducting chips need many cold lines. All are active engineering problems.",
  },
  {
    id: "size",
    label: "Qubit size and density",
    atom: { value: "2 to 10 µm between atoms", class: "typical", note: "A few hundred atoms fit in a field of view of a few hundred micrometers." },
    ion: { value: "about 5 µm between ions", class: "typical" },
    sc: { value: "100 µm to 1 mm per qubit", class: "typical" },
    tradeoff: "Atoms and ions are small, but the apparatus around them (vacuum, optics) is large. A superconducting chip is compact but needs a refrigerator.",
  },
];
