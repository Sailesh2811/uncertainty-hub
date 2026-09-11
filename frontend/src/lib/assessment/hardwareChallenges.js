// Hardware-design challenge: an abstract quantum-stack diagram, built by
// placing components into a fixed set of labeled slots.
//
// Deliberately abstract, not a physically detailed chip or ion-trap model —
// the goal is to check whether a learner knows what role each part of a real
// quantum computer plays (cooling, the qubits themselves, control, readout),
// not to teach dilution-refrigerator engineering. See components/cryostat/
// for what a physically detailed version of this would actually cost: a
// decorative hero scene with its own material library and texture set,
// built for a fixed camera angle, not for an interactive per-part score.
//
// Same data/scoring split as lib/quantum/challenges.js: this file holds no
// JSX, and scoreHardwareStack() is a pure function of a placement map.

export const HARDWARE_COMPONENTS = [
  {
    id: 'dilution-fridge',
    name: 'Dilution refrigerator',
    category: 'cooling',
    blurb: 'Cools the chip to millikelvin temperatures — thermal noise at room temperature would randomize every qubit before it could be read.',
  },
  {
    id: 'qubit-chip',
    name: 'Superconducting qubit chip',
    category: 'qubit',
    blurb: 'The device itself: a lattice of superconducting circuits, each one a qubit, patterned on a chip at the coldest stage.',
  },
  {
    id: 'awg-drive',
    name: 'Arbitrary waveform generator',
    category: 'control',
    blurb: 'Generates the microwave pulses that implement gates — each pulse shape and timing corresponds to a specific rotation on a specific qubit.',
  },
  {
    id: 'parametric-amp',
    name: 'Parametric amplifier + digitizer',
    category: 'readout',
    blurb: 'Amplifies the faint signal reflected off a qubit\'s readout resonator so a room-temperature digitizer can tell |0⟩ from |1⟩.',
  },
  // Distractors: real equipment, wrong stack — placing one costs the slot it
  // sits in, the same way a wrong gate costs par in the circuit challenges.
  {
    id: 'gpu-cluster',
    name: 'GPU cluster',
    category: null,
    blurb: 'Classical compute, used for control-software and error-correction decoding — not part of the physical qubit stack itself.',
  },
  {
    id: 'hard-drive',
    name: 'Spinning hard drive',
    category: null,
    blurb: 'Ordinary classical storage. No role in the physical control or readout chain.',
  },
  {
    id: 'case-fan',
    name: 'Case fan',
    category: null,
    blurb: 'Room-temperature air cooling — nowhere near cold enough for a superconducting qubit, which needs millikelvin temperatures.',
  },

  // ── A single transmon's own parts, for design-a-transmon-qubit below.
  // category matches the id of the slot each one belongs in — the same
  // convention the stack components above use, which is what lets
  // HardwareStackBuilder.jsx's `armedRole = componentById(armedId)?.category`
  // work unmodified for either challenge.
  {
    id: 'interdigitated-capacitor',
    name: 'Shunt capacitor',
    category: 'capacitor',
    blurb: 'Two interleaved comb-shaped islands. Their size sets the charging energy EC — bigger islands, more capacitance, smaller EC.',
  },
  {
    id: 'josephson-junction',
    name: 'Josephson junction',
    category: 'junction',
    blurb: 'A nanometre-scale insulating break bridging the two islands. Its nonlinear inductance sets EJ — EJ/EC ≫ 1 is what makes this a transmon rather than a Cooper-pair box.',
  },
  {
    id: 'readout-coupling-cap',
    name: 'Readout coupling capacitor',
    category: 'readout-coupler',
    blurb: 'A small capacitor from the island to a readout resonator — weak enough not to load the qubit, strong enough for a dispersive-shift readout to see it.',
  },
  {
    id: 'ground-plane',
    name: 'Ground plane',
    category: 'ground',
    blurb: 'The reference conductor the whole structure sits in, with a cutout around each island — every coplanar-waveguide element on the chip needs one.',
  },
  {
    id: 'flux-bias-line',
    name: 'Flux bias line',
    category: 'flux-line',
    blurb: 'A control line inductively coupled next to the junction, present when the junction is actually a SQUID loop — a current through it tunes the qubit frequency.',
  },
  {
    id: 'airbridge',
    name: 'Airbridge',
    category: null,
    blurb: 'A crossover that ties separated ground-plane islands to the same potential elsewhere on the chip — real layout hardware, but not part of a single qubit cell.',
  },
  {
    id: 'through-silicon-via',
    name: 'Through-silicon via',
    category: null,
    blurb: 'A vertical connection through the substrate to a backside ground or routing layer — a 3D-integration technique, not something one qubit cell needs on its own.',
  },
  {
    id: 'dc-block',
    name: 'DC block',
    category: null,
    blurb: 'An inline capacitor that passes RF while blocking a DC path on a cable — bench/wiring hardware, not part of the chip itself.',
  },
]

// A challenge names its slots bottom-to-top, matching the physical stack: the
// coldest stage at the bottom, the room-temperature control and readout
// electronics above it.
export const HARDWARE_CHALLENGES = [
  {
    id: 'build-a-qpu-stack',
    name: 'Build a QPU stack',
    level: 'Intermediate',
    layout: 'stack',
    brief:
      'Four roles make up a working superconducting quantum processor: something has to '
      + 'cool it, something has to be the qubits, something has to drive gates, and something '
      + 'has to read the result back out. Place the right component in each slot — the pool '
      + 'below includes a few that do not belong in the stack at all.',
    slots: [
      { id: 'cooling', label: 'Coldest stage', hint: 'What gets the chip cold enough to work?', correctComponent: 'dilution-fridge' },
      { id: 'qubit', label: 'Qubit layer', hint: 'What is the device itself?', correctComponent: 'qubit-chip' },
      { id: 'control', label: 'Control layer', hint: 'What generates the pulses that implement gates?', correctComponent: 'awg-drive' },
      { id: 'readout', label: 'Readout chain', hint: 'What turns a faint reflected signal into a bit?', correctComponent: 'parametric-amp' },
    ],
    componentPool: [
      'dilution-fridge', 'qubit-chip', 'awg-drive', 'parametric-amp',
      'gpu-cluster', 'hard-drive', 'case-fan',
    ],
  },
  {
    id: 'design-a-transmon-qubit',
    name: 'Design a transmon qubit',
    level: 'Advanced',
    layout: 'transmon',
    brief:
      'One qubit, at the chip-layout level. A transmon is a shunt capacitor in parallel with '
      + 'a Josephson junction, sitting in a ground plane, weakly coupled to a readout '
      + 'resonator — place the part that plays each role, including the flux line a '
      + 'SQUID-loop junction needs to be frequency-tunable. The pool includes real layout '
      + 'hardware that has no place in a single qubit cell.',
    slots: [
      { id: 'capacitor', label: 'Shunt capacitor', hint: 'What sets the charging energy EC?', correctComponent: 'interdigitated-capacitor' },
      { id: 'junction', label: 'Josephson junction', hint: 'What sets EJ, and makes this nonlinear?', correctComponent: 'josephson-junction' },
      { id: 'readout-coupler', label: 'Readout coupler', hint: 'What couples the island to the readout resonator?', correctComponent: 'readout-coupling-cap' },
      { id: 'ground', label: 'Ground plane', hint: 'What every coplanar-waveguide element on the chip needs?', correctComponent: 'ground-plane' },
      { id: 'flux-line', label: 'Flux bias line', hint: 'What tunes the frequency, if the junction is a SQUID loop?', correctComponent: 'flux-bias-line' },
    ],
    componentPool: [
      'interdigitated-capacitor', 'josephson-junction', 'readout-coupling-cap', 'ground-plane', 'flux-bias-line',
      'airbridge', 'through-silicon-via', 'dc-block',
    ],
  },
]

export function findHardwareChallenge(id) {
  return HARDWARE_CHALLENGES.find(c => c.id === id) || null
}

export function componentById(id) {
  return HARDWARE_COMPONENTS.find(c => c.id === id) || null
}

/**
 * Score a placement (`{ slotId: componentId }`) against a hardware challenge.
 *
 * A slot with nothing placed, or the wrong component, simply does not count —
 * there is no partial credit within a slot, the same all-or-nothing shape
 * scoreChallenge() uses for whether a target basis state was reached.
 */
export function scoreHardwareStack(placements, challenge) {
  const total = challenge.slots.length
  let correct = 0
  for (const slot of challenge.slots) {
    if (placements[slot.id] === slot.correctComponent) correct += 1
  }
  const score = total > 0 ? correct / total : 0
  return { score, correct, total, passed: correct === total }
}
