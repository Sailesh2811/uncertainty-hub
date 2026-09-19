/**
 * The qubit platforms this chapter compares (seven; the last two are the ones
 * defined by what they have not yet shown), with order-of-magnitude figures
 * for devices published 2023 to 2026. These are ranges, not specifications:
 * a platform's best paper and its shipped product can differ by 10×, and the
 * point of the figures is where each platform sits on a log axis, not the
 * third digit. Times in seconds.
 */
export const MODALITIES = [
  {
    key: 'transmon', name: 'Superconducting transmon', short: 'Transmon',
    qubit: 'Two lowest levels of a nonlinear LC circuit, on a chip at 15 mK.',
    control: 'Microwave pulses, 20 to 50 ns.', readout: 'A resonator whose frequency shifts with the qubit state.',
    gate1: 30e-9, gate2: 300e-9, t1: 200e-6, t2: 150e-6, fid2: 0.995,
    scale: '100 to 1000+ on a chip', connectivity: 'Fixed nearest neighbour lattice',
    who: 'IBM, Google, Rigetti, IQM',
    plus: 'Fast gates, lithographic fabrication, mature control stack.',
    minus: 'Short coherence, fixed wiring, one dilution refrigerator per processor.',
  },
  {
    key: 'ion', name: 'Trapped ion', short: 'Ion',
    qubit: 'Two electronic or hyperfine levels of one atom held in an electric trap.',
    control: 'Laser or microwave pulses, 1 to 100 µs.', readout: 'Fluorescence: the ion glows in one state and stays dark in the other.',
    gate1: 5e-6, gate2: 50e-6, t1: 3600, t2: 1, fid2: 0.999,
    scale: '30 to 50 per trap', connectivity: 'All to all within a chain',
    who: 'Quantinuum, IonQ, Oxford Ionics',
    plus: 'Identical qubits, very long coherence, best two qubit fidelities.',
    minus: 'Slow gates, and a chain stops working well past a few dozen ions.',
  },
  {
    key: 'atom', name: 'Neutral atom', short: 'Atom',
    qubit: 'Two ground states of an atom held by a focused laser beam.',
    control: 'Lasers; a Rydberg excitation for two qubit gates, under 1 µs.', readout: 'Fluorescence imaging of the whole array at once.',
    gate1: 1e-6, gate2: 500e-9, t1: 10, t2: 1, fid2: 0.995,
    scale: '1000+ atoms in one array', connectivity: 'Rearrangeable: atoms can be moved mid circuit',
    who: 'QuEra, Pasqal, Atom Computing',
    plus: 'Thousands of identical qubits, connectivity you can change.',
    minus: 'Atoms are occasionally lost; readout is slow and destructive.',
  },
  {
    key: 'photon', name: 'Photonic', short: 'Photon',
    qubit: 'One photon in one of two paths, or two time slots.',
    control: 'Beam splitters and phase shifters; two qubit gates need measurement.', readout: 'Single photon detectors.',
    gate1: 1e-10, gate2: null, t1: null, t2: null, fid2: null,
    scale: 'Millions of modes in fibre and silicon', connectivity: 'Whatever the optical circuit routes',
    who: 'PsiQuantum, Xanadu, Quandela',
    plus: 'Room temperature, natural for networking, no idle decoherence.',
    minus: 'Photons get lost, and deterministic two qubit gates do not exist.',
  },
  {
    key: 'spin', name: 'Spin in silicon', short: 'Spin',
    qubit: 'The spin of one electron trapped in a quantum dot.',
    control: 'Microwave or electric pulses, ~100 ns.', readout: 'Spin to charge conversion, sensed by a nearby transistor.',
    gate1: 100e-9, gate2: 200e-9, t1: 1, t2: 1e-3, fid2: 0.99,
    scale: 'A dozen so far', connectivity: 'Nearest neighbour',
    who: 'Intel, Diraq, Quantum Motion',
    plus: 'Nanometre footprint, can be made in a CMOS fab.',
    minus: 'Every dot is slightly different; scaling the count is the open problem.',
  },
  {
    key: 'nv', name: 'NV centre in diamond', short: 'Diamond',
    qubit: 'The electron spin of a nitrogen atom sitting next to a missing carbon in the diamond lattice.',
    control: 'Microwaves for the electron spin, radio waves for nearby nuclear spins; a green laser resets it.', readout: 'Red fluorescence: bright in one spin state, dimmer in the other.',
    gate1: 20e-9, gate2: 5e-6, t1: 1e-3, t2: 1e-3, fid2: 0.99,
    scale: 'A handful per diamond; 10 nodes in a network', connectivity: 'Local nuclear spins plus photons between diamonds',
    who: 'Delft QuTech, Quantum Brilliance, Harvard',
    plus: 'Works at room temperature, senses magnetic fields at the nanoscale, links to photons for networking.',
    minus: 'Every defect sits somewhere slightly different; scaling the count on one chip is unsolved.',
  },
  {
    key: 'topo', name: 'Topological (Majorana)', short: 'Topological',
    qubit: 'Proposed: a pair of Majorana modes at the ends of a superconducting nanowire, storing one bit non-locally.',
    control: 'Braiding the modes by moving them past each other; measurement based schemes instead in current designs.', readout: 'Parity measurement of the wire with a quantum dot or a resonator.',
    gate1: null, gate2: null, t1: null, t2: null, fid2: null,
    scale: 'No qubit demonstrated yet', connectivity: 'Designed for a 2D array of wires',
    who: 'Microsoft, with Delft and Copenhagen',
    plus: 'If it works, errors are suppressed by the physics rather than corrected by software.',
    minus: 'The signatures reported so far have other explanations; the field is still arguing about the evidence.',
  },
]

export const MODALITY_BY_KEY = Object.fromEntries(MODALITIES.map((m) => [m.key, m]))

/** Coherent operations per lifetime, the one number that compares platforms fairly. */
export const opsPerLifetime = (m) => (m.t2 && m.gate2 ? m.t2 / m.gate2 : null)
