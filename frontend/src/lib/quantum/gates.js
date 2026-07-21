// Gate metadata + 2x2 complex matrices for the client-side simulator.
// Convention: little-endian (Qiskit). Qubit q corresponds to bit q of the
// state index; basis labels print qubit n-1 leftmost ... qubit 0 rightmost.

const c = (re, im = 0) => ({ re, im })
const SQRT1_2 = Math.SQRT1_2

// Static 2x2 matrices for non-parameterized gates: [[a, b], [c, d]]
export const STATIC_MATRICES = {
  H: [[c(SQRT1_2), c(SQRT1_2)], [c(SQRT1_2), c(-SQRT1_2)]],
  X: [[c(0), c(1)], [c(1), c(0)]],
  Y: [[c(0), c(0, -1)], [c(0, 1), c(0)]],
  Z: [[c(1), c(0)], [c(0), c(-1)]],
  S: [[c(1), c(0)], [c(0), c(0, 1)]],
  Sdg: [[c(1), c(0)], [c(0), c(0, -1)]],
  T: [[c(1), c(0)], [c(0), c(Math.cos(Math.PI / 4), Math.sin(Math.PI / 4))]],
  Tdg: [[c(1), c(0)], [c(0), c(Math.cos(Math.PI / 4), -Math.sin(Math.PI / 4))]],
  I: [[c(1), c(0)], [c(0), c(1)]],
}

// Parameterized rotation matrices
export function rotationMatrix(type, theta) {
  const co = Math.cos(theta / 2)
  const si = Math.sin(theta / 2)
  if (type === 'RX') return [[c(co), c(0, -si)], [c(0, -si), c(co)]]
  if (type === 'RY') return [[c(co), c(-si)], [c(si), c(co)]]
  // RZ
  return [[c(co, -si), c(0)], [c(0), c(co, si)]]
}

// Per-qubit initial states (single-qubit amplitude pairs [a0, a1])
export const INIT_PRESETS = {
  '|0>': [c(1), c(0)],
  '|1>': [c(0), c(1)],
  '|+>': [c(SQRT1_2), c(SQRT1_2)],
  '|->': [c(SQRT1_2), c(-SQRT1_2)],
  '|i>': [c(SQRT1_2), c(0, SQRT1_2)],
  '|-i>': [c(SQRT1_2), c(0, -SQRT1_2)],
}

export const INIT_ORDER = ['|0>', '|1>', '|+>', '|->', '|i>', '|-i>']

// ── Gate catalogue ──────────────────────────────────────────────────────────
// category: single | rotation | two | multi | meas
// controls: number of control qubits, targets: number of target qubits
// purpose: one-line what-it-does · example: a representative transformation
export const GATE_DEFS = {
  H: { type: 'H', label: 'Hadamard', glyph: 'H', category: 'single', controls: 0, targets: 1, color: 'unitary',
    purpose: 'Creates an equal superposition of |0⟩ and |1⟩.', example: '|0⟩ → (|0⟩ + |1⟩)/√2' },
  X: { type: 'X', label: 'Pauli-X', glyph: 'X', category: 'single', controls: 0, targets: 1, color: 'unitary',
    purpose: 'Bit flip — the quantum NOT gate.', example: '|0⟩ → |1⟩,  |1⟩ → |0⟩' },
  Y: { type: 'Y', label: 'Pauli-Y', glyph: 'Y', category: 'single', controls: 0, targets: 1, color: 'unitary',
    purpose: 'Combined bit + phase flip about the Y axis.', example: '|0⟩ → i|1⟩,  |1⟩ → −i|0⟩' },
  Z: { type: 'Z', label: 'Pauli-Z', glyph: 'Z', category: 'single', controls: 0, targets: 1, color: 'unitary',
    purpose: 'Phase flip — negates the |1⟩ amplitude.', example: '|1⟩ → −|1⟩' },
  S: { type: 'S', label: 'Phase S', glyph: 'S', category: 'single', controls: 0, targets: 1, color: 'phase',
    purpose: 'Quarter turn (90°) phase gate, √Z.', example: '|1⟩ → i|1⟩' },
  T: { type: 'T', label: 'Phase T', glyph: 'T', category: 'single', controls: 0, targets: 1, color: 'phase',
    purpose: 'Eighth turn (45°) phase gate, √S.', example: '|1⟩ → e^{iπ/4}|1⟩' },
  RX: { type: 'RX', label: 'X-Rotation', glyph: 'RX', category: 'rotation', controls: 0, targets: 1, color: 'rotation', param: true,
    purpose: 'Rotates the state by θ around the X axis.', example: 'RX(π) = X (up to phase)' },
  RY: { type: 'RY', label: 'Y-Rotation', glyph: 'RY', category: 'rotation', controls: 0, targets: 1, color: 'rotation', param: true,
    purpose: 'Rotates the state by θ around the Y axis.', example: 'RY(π/2)|0⟩ = (|0⟩+|1⟩)/√2' },
  RZ: { type: 'RZ', label: 'Z-Rotation', glyph: 'RZ', category: 'rotation', controls: 0, targets: 1, color: 'rotation', param: true,
    purpose: 'Rotates the state by θ around the Z axis.', example: 'Adds relative phase e^{iθ}' },
  CX: { type: 'CX', label: 'CNOT', glyph: '⊕', category: 'two', controls: 1, targets: 1, color: 'controlled',
    purpose: 'Flips the target iff the control is |1⟩. Key entangler.', example: '|10⟩ → |11⟩' },
  CY: { type: 'CY', label: 'Controlled-Y', glyph: 'Y', category: 'two', controls: 1, targets: 1, color: 'controlled',
    purpose: 'Applies Y to the target iff the control is |1⟩.', example: '|11⟩ → −i|10⟩' },
  CZ: { type: 'CZ', label: 'Controlled-Z', glyph: 'Z', category: 'two', controls: 1, targets: 1, color: 'controlled',
    purpose: 'Phase-flips |11⟩. Symmetric in control/target.', example: '|11⟩ → −|11⟩' },
  SWAP: { type: 'SWAP', label: 'Swap', glyph: '×', category: 'two', controls: 0, targets: 2, color: 'controlled',
    purpose: 'Exchanges the states of two qubits.', example: '|01⟩ → |10⟩' },
  CCX: { type: 'CCX', label: 'Toffoli', glyph: '⊕', category: 'multi', controls: 2, targets: 1, color: 'controlled',
    purpose: 'Flips the target iff both controls are |1⟩. Universal for classical logic.', example: '|110⟩ → |111⟩' },
  MEASURE: { type: 'MEASURE', label: 'Measure', glyph: 'M', category: 'meas', controls: 0, targets: 1, color: 'measure',
    purpose: 'Collapses the qubit to |0⟩ or |1⟩ and records the bit.', example: '(|0⟩+|1⟩)/√2 → 0 or 1' },
}

export const PALETTE_GROUPS = [
  { label: 'Single Qubit', gates: ['H', 'X', 'Y', 'Z'] },
  { label: 'Phase Gates', gates: ['S', 'T'] },
  { label: 'Rotations', gates: ['RX', 'RY', 'RZ'] },
  { label: 'Controlled Gates', gates: ['CX', 'CY', 'CZ', 'SWAP'] },
  { label: 'Advanced Gates', gates: ['CCX', 'MEASURE'] },
]

// Tailwind class fragments per role (kept static so JIT preserves them).
//
// Gates used to carry eleven unrelated hues, which made the palette read as a
// colour chart and told the learner nothing: violet-vs-rose says nothing about
// what H does differently from X. Colour now encodes the one thing that is
// actually shared within a group — what kind of operation it is — and the
// glyph does the identifying. Measurement is the only non-unitary gate here,
// the only one that destroys the state, so it is the only one in pink.
export const GATE_COLORS = {
  unitary:    { box: 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200',    dot: 'bg-cyan-400',  stroke: 'border-cyan-400',  accent: '#22D3EE' },
  phase:      { box: 'border-cyan-600/60 bg-cyan-700/20 text-cyan-300',    dot: 'bg-cyan-600',  stroke: 'border-cyan-600',  accent: '#0891B2' },
  rotation:   { box: 'border-cyan-300/50 bg-cyan-400/10 text-cyan-100',    dot: 'bg-cyan-300',  stroke: 'border-cyan-300',  accent: '#67E8F9' },
  controlled: { box: 'border-slate-400/60 bg-slate-500/15 text-slate-200', dot: 'bg-slate-400', stroke: 'border-slate-400', accent: '#94A3B8' },
  measure:    { box: 'border-pink-400/60 bg-pink-500/15 text-pink-200',    dot: 'bg-pink-400',  stroke: 'border-pink-400',  accent: '#EC4899' },
}

export function gateColor(type) {
  const def = GATE_DEFS[type]
  return GATE_COLORS[def?.color] || GATE_COLORS.controlled
}
