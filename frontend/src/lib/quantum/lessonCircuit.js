// Bridge between lesson content and the client-side statevector simulator.
//
// Lesson JSON describes a circuit as a flat list of operations —
// `{ gate, target }`, plus `control` for two-qubit gates and `angle` for
// rotations. The simulator in ./simulator.js wants the sandbox circuit shape:
// `{ numQubits, gates: [{ type, targets, controls, column, params }] }`.
//
// Lessons whose operations translate cleanly can run entirely in the browser,
// with no backend round-trip. A handful of lessons use placeholder gate names
// that stand for whole subroutines (`CONTROLLED-U`, `QFT†`, `SHIFT_RIGHT`) and
// have no 2x2 matrix here; for those `toCircuit` returns null and the caller
// falls back to the server simulator.

import { STATIC_MATRICES } from './gates.js'
import { simulate } from './simulator.js'

// Names lesson content uses that differ from the simulator's gate types.
const GATE_ALIASES = {
  CNOT: 'CX',
  'C-NOT': 'CX',
  NOT: 'X',
  CX: 'CX',
  CY: 'CY',
  CZ: 'CZ',
  SWAP: 'SWAP',
  MEASURE: 'MEASURE',
  // Controlled phase. The QFT is built from these, so without the alias the
  // one circuit the QFT lesson most needs could not run in the browser.
  // CPHASE/CU1 are the OpenQASM spellings lesson JSON already uses.
  CP: 'CP',
  CPHASE: 'CP',
  CU1: 'CP',
}

const ROTATIONS = new Set(['RX', 'RY', 'RZ'])
// Gates whose matrix comes from an angle rather than STATIC_MATRICES.
const PARAMETERIZED = new Set(['RX', 'RY', 'RZ', 'CP'])

/**
 * Angles in lesson JSON are written the way the textbook writes them —
 * "π/2", "-pi/4", "2π/3" — not as float literals. Anything already numeric
 * passes straight through.
 */
function parseAngle(value) {
  if (value === undefined || value === null || value === '') return undefined
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined

  const text = String(value).trim().replace(/pi/gi, 'π')
  const match = text.match(/^([+-]?)\s*(\d*(?:\.\d+)?)\s*π\s*(?:\/\s*(\d*(?:\.\d+)?))?$/)
  if (!match) {
    const plain = Number(text)
    return Number.isFinite(plain) ? plain : undefined
  }

  const [, sign, numerator, denominator] = match
  const scale = numerator === '' ? 1 : Number(numerator)
  const divisor = denominator === undefined || denominator === '' ? 1 : Number(denominator)
  if (!Number.isFinite(scale) || !Number.isFinite(divisor) || divisor === 0) return undefined

  return (sign === '-' ? -1 : 1) * (scale * Math.PI) / divisor
}

function resolveType(gate) {
  if (typeof gate !== 'string') return null
  const name = gate.trim().toUpperCase()
  if (GATE_ALIASES[name]) return GATE_ALIASES[name]
  if (ROTATIONS.has(name)) return name
  if (STATIC_MATRICES[name]) return name
  // Sdg/Tdg keep their mixed case in STATIC_MATRICES.
  if (name === 'SDG') return 'Sdg'
  if (name === 'TDG') return 'Tdg'
  return null
}

/**
 * Translate lesson operations into a simulator circuit.
 * Returns null when any operation names a gate the client simulator cannot
 * apply, so the caller can fall back to the backend simulator.
 */
export function toCircuit(operations = [], { minQubits = 1 } = {}) {
  if (!Array.isArray(operations) || operations.length === 0) return null

  const gates = []
  // The register can be wider than the gates placed on it — a builder set to
  // three qubits with one gate on q0 is still a three-qubit register, and
  // sizing purely from the operations reported it as one qubit.
  let maxQubit = Math.max(0, minQubits - 1)

  for (let index = 0; index < operations.length; index += 1) {
    const operation = operations[index]
    if (!operation) continue

    const type = resolveType(operation.gate)
    if (!type) return null

    // `target1`/`target2` is the shape the circuit builders emit for SWAP, and
    // CircuitRenderer already understands it; without it here a swapped pair
    // silently failed the two-target check and fell through to the backend.
    const targets = Array.isArray(operation.targets)
      ? operation.targets.map(Number)
      : operation.target1 !== undefined && operation.target2 !== undefined
        ? [Number(operation.target1), Number(operation.target2)]
        : [Number(operation.target ?? 0)]
    const controls = operation.control === undefined || operation.control === null
      ? []
      : [Number(operation.control)]

    if (targets.some(q => !Number.isInteger(q) || q < 0)) return null
    if (controls.some(q => !Number.isInteger(q) || q < 0)) return null
    // SWAP is the only gate here that genuinely needs two targets.
    if (type === 'SWAP' && targets.length < 2) return null

    for (const qubit of [...targets, ...controls]) {
      if (qubit > maxQubit) maxQubit = qubit
    }

    const angle = parseAngle(operation.angle)
    // A parameterized gate with an unreadable angle would silently fall back to
    // the simulator's default, which is a wrong circuit rendered as a right
    // one. Send it to the backend instead.
    if (PARAMETERIZED.has(type) && operation.angle !== undefined && angle === undefined) return null

    gates.push({
      id: `op-${index}`,
      type,
      targets,
      controls,
      column: index,
      params: angle === undefined ? undefined : [angle],
    })
  }

  if (gates.length === 0) return null

  return { numQubits: maxQubit + 1, gates }
}

/** True when this operation list can run in the browser. */
export function canSimulateLocally(operations) {
  return toCircuit(operations) !== null
}

/** The same circuit with every measurement removed — the state before collapse. */
export function stripMeasurements(operations = []) {
  return operations.filter(op => resolveType(op?.gate) !== 'MEASURE')
}

/**
 * Run a lesson circuit in the browser and return the same result shape the
 * backend `/api/simulate/custom` endpoint produces, so callers can treat the
 * two interchangeably. Returns null when the circuit needs the server.
 *
 * When the circuit contains a measurement, `shots` independent runs build the
 * counts, `amplitudes` is the collapsed state of one representative shot, and
 * `pre_measurement_state` holds the superposition that collapse destroyed.
 */
export function runLocalSimulation(operations, { shots = 1000, rng = Math.random, minQubits = 1 } = {}) {
  const circuit = toCircuit(operations, { minQubits })
  if (!circuit) return null

  const measured = operations.some(op => resolveType(op?.gate) === 'MEASURE')

  if (!measured) {
    const { amplitudes, probs } = simulate(circuit, { rng })
    return { result: { amplitudes, probabilities: probs, counts: {} } }
  }

  // The state the measurement acts on — every gate except the measurements.
  const preCircuit = toCircuit(stripMeasurements(operations), { minQubits })
  const preMeasurement = preCircuit ? simulate(preCircuit, { rng }) : null

  const counts = {}
  let representative = null
  for (let shot = 0; shot < shots; shot += 1) {
    const run = simulate(circuit, { rng })
    // Label the outcome by the bits that were actually measured, in the order
    // the circuit measures them, rather than by the full register — a lesson
    // that measures one qubit of two should read "0"/"1", not "00"/"01".
    const key = run.measurements.map(m => m.outcome).join('')
    counts[key] = (counts[key] || 0) + 1
    if (shot === 0) representative = run
  }

  const probabilities = Object.fromEntries(
    Object.entries(counts).map(([outcome, count]) => [outcome, count / shots]),
  )

  return {
    result: {
      amplitudes: representative?.amplitudes || {},
      probabilities,
      counts,
      pre_measurement_state: preMeasurement
        ? { amplitudes: preMeasurement.amplitudes, probabilities: preMeasurement.probs }
        : undefined,
    },
  }
}

export { resolveType as resolveGateType }
