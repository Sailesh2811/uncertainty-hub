/**
 * The research chapter "Fault Tolerant Quantum Computing": its arithmetic.
 *
 * Two earlier chapters have already built the code. The quantum error
 * correction chapter (figures/qec.js) showed that an error can be detected
 * without being looked at, and the surface code chapter (figures/surfaceCode.js)
 * showed a code whose checks stay local and whose logical error rate falls
 * with distance. Both of them assume something neither of them earns: that
 * the correction machinery itself works.
 *
 * It does not. The circuit that measures a stabiliser is made of the same
 * noisy gates as everything else, and a single fault inside it can turn into
 * an error on several data qubits at once. This module computes that, exactly,
 * by propagating a Pauli frame through the actual CNOTs. That is the whole
 * distinction between error correction and fault tolerance, and it is the
 * first thing here.
 *
 * What each section computes, and what it takes on trust:
 *
 *  - Fault propagation is exact. A CNOT's action on a Pauli is a two-line
 *    rule, applied gate by gate, so the weight numbers below are derived and
 *    not quoted. The one thing assumed is the cat state itself: preparing it
 *    fault-tolerantly needs a verification step this module does not model,
 *    and the chapter says so where it matters.
 *  - Concatenation is the standard recursion p -> p_th (p/p_th)^(2^L), which
 *    is the threshold theorem's own scaling, with 7^L physical qubits per
 *    logical qubit for the Steane code.
 *  - The transversal gate table is data, checked for the one property that
 *    matters: no code in it has a universal transversal set, and two of them
 *    have complementary holes. That is Eastin-Knill made visible rather than
 *    quoted.
 *  - Distillation is the Bravyi-Kitaev 15-to-1 recursion p -> 35 p^3, with
 *    15 input states per output state per round.
 *  - The resource model is the standard surface code one: a logical error
 *    rate of 0.1 (p/p_th)^((d+1)/2) per patch per cycle, a failure budget
 *    over the whole space-time volume, and 2d^2 physical qubits per logical
 *    qubit. Its inputs are published logical-level counts. Its check on
 *    itself is that it independently reproduces the code distance and the
 *    order of magnitude of the physical qubit count in the paper those counts
 *    come from.
 */

/* -- Part 1: what one fault does ---------------------------- */

/**
 * A Pauli frame over named wires. Each wire carries two bits in the symplectic
 * representation: `x` for an X component, `z` for a Z component. Y is both.
 */
function emptyFrame(wires) {
  const frame = {}
  for (const w of wires) frame[w] = { x: false, z: false }
  return frame
}

/**
 * Push a Pauli frame through one CNOT.
 *
 * X on the control copies onto the target; Z on the target copies back onto
 * the control. Everything else passes through. Those two lines are the entire
 * reason a shared ancilla is dangerous, and they are exact.
 */
function throughCnot(frame, { c, t }) {
  if (frame[c].x) frame[t].x = !frame[t].x
  if (frame[t].z) frame[c].z = !frame[c].z
}

/** A Pauli letter for one wire's two bits. */
function letter({ x, z }) {
  if (x && z) return 'Y'
  if (x) return 'X'
  if (z) return 'Z'
  return 'I'
}

/**
 * Run one single-fault experiment.
 *
 * `after` is the index of the last gate that has already run when the fault
 * happens, so `after = -1` is a fault before the circuit starts and
 * `after = gates.length - 1` is one at the very end. The return says which
 * wires are left carrying an error and how many of the data wires are among
 * them, which is the number the code has to survive.
 */
export function propagateFault(circuit, { wire, pauli, after }) {
  const frame = emptyFrame(circuit.wires)
  frame[wire] = { x: pauli === 'X' || pauli === 'Y', z: pauli === 'Z' || pauli === 'Y' }

  for (let i = after + 1; i < circuit.gates.length; i += 1) {
    throughCnot(frame, circuit.gates[i])
  }

  const result = circuit.wires.map((w) => ({ wire: w, pauli: letter(frame[w]) }))
  const dataErrors = result.filter((r) => circuit.data.includes(r.wire) && r.pauli !== 'I')
  return { result, dataErrors, dataWeight: dataErrors.length }
}

/**
 * Every place a single fault can happen: one wire, one moment, one Pauli.
 *
 * A real fault model would also place faults on the two-qubit gates
 * themselves, which can produce a correlated pair. Restricting to single-wire
 * faults understates the danger, so any weight this function finds is a lower
 * bound on the real one, which is the safe direction for the argument the
 * chapter is making.
 */
export function faultLocations(circuit, pauli = 'X') {
  const spots = []
  for (const wire of circuit.wires) {
    for (let after = -1; after < circuit.gates.length; after += 1) {
      spots.push({ wire, pauli, after })
    }
  }
  return spots
}

/** The worst a single fault of this type can do to the data block. */
export function worstSingleFault(circuit, pauli = 'X') {
  let worst = { dataWeight: -1 }
  for (const spot of faultLocations(circuit, pauli)) {
    const out = propagateFault(circuit, spot)
    if (out.dataWeight > worst.dataWeight) worst = { ...spot, ...out }
  }
  return worst
}

/**
 * Measuring one weight-4 X stabiliser with a single shared ancilla.
 *
 * The ancilla starts in |+> and is the control of one CNOT into each data
 * qubit, which is the textbook circuit and the one a reader who has just met
 * stabilisers would write. It is also the circuit that makes the code useless:
 * an X fault on the ancilla before the first CNOT rides down every CNOT still
 * to come.
 */
export const SHARED_ANCILLA = {
  id: 'shared',
  name: 'One shared ancilla',
  wires: ['a', 'd0', 'd1', 'd2', 'd3'],
  data: ['d0', 'd1', 'd2', 'd3'],
  ancillas: ['a'],
  gates: [
    { c: 'a', t: 'd0' },
    { c: 'a', t: 'd1' },
    { c: 'a', t: 'd2' },
    { c: 'a', t: 'd3' },
  ],
}

/**
 * The same measurement with Shor's cat state ancilla.
 *
 * Four ancillas in the state (|0000> + |1111>)/sqrt(2) carry the same parity
 * between them, and each one controls exactly one data qubit. An X fault on
 * one ancilla therefore reaches exactly one data qubit, whenever it happens.
 *
 * The honest caveat, which the chapter states in the prose rather than hiding
 * here: preparing the cat state is itself a circuit that can fail, and making
 * that step fault-tolerant needs a verification measurement this model does
 * not include. What is computed here is the propagation, which is the part
 * the reader needs to see.
 */
export const CAT_ANCILLA = {
  id: 'cat',
  name: 'A cat state ancilla',
  wires: ['a0', 'a1', 'a2', 'a3', 'd0', 'd1', 'd2', 'd3'],
  data: ['d0', 'd1', 'd2', 'd3'],
  ancillas: ['a0', 'a1', 'a2', 'a3'],
  gates: [
    { c: 'a0', t: 'd0' },
    { c: 'a1', t: 'd1' },
    { c: 'a2', t: 'd2' },
    { c: 'a3', t: 'd3' },
  ],
}

export const EXTRACTION_CIRCUITS = [SHARED_ANCILLA, CAT_ANCILLA]

/** The distance of the code these circuits are protecting, for context. */
export const CODE_DISTANCE = 3

/** How many errors a distance d code can correct. */
export function correctableWeight(d = CODE_DISTANCE) {
  return Math.floor((d - 1) / 2)
}

/* -- Part 2: concatenation and the threshold ---------------- */

/**
 * The concatenation threshold, and why it is not the surface code's.
 *
 * Concatenating the Steane code is the setting the original threshold
 * theorem was proved in, and the thresholds it gives are in the region of
 * 10^-4: every level of encoding adds gates, and those gates can fail too.
 * The surface code's roughly 10^-2 is a hundred times more forgiving, which
 * is the single biggest reason the field switched to it.
 */
export const CONCAT_THRESHOLD = 1e-4
export const STEANE_BLOCK = 7

/**
 * The threshold theorem's scaling, stated as a recursion.
 *
 * One level of encoding turns a physical error rate p into roughly p^2 / p_th,
 * because a level-1 logical block only fails when two of its components do.
 * Applying that L times gives p_th (p / p_th)^(2^L): the exponent doubles
 * with every level, so the logical error rate falls doubly exponentially
 * while the qubit count only grows exponentially. That gap is the theorem.
 */
export function concatLogicalRate(p, level, pTh = CONCAT_THRESHOLD) {
  if (p <= 0) return 0
  const ratio = p / pTh
  return pTh * ratio ** 2 ** level
}

/** Physical qubits per logical qubit after L levels of the Steane code. */
export function concatQubits(level) {
  return STEANE_BLOCK ** level
}

/**
 * The smallest number of levels that gets below a target logical error rate,
 * or null when p is at or above threshold and no number of levels works.
 */
export function levelsNeeded(p, target, pTh = CONCAT_THRESHOLD, maxLevel = 8) {
  if (p >= pTh) return null
  for (let level = 0; level <= maxLevel; level += 1) {
    if (concatLogicalRate(p, level, pTh) <= target) return level
  }
  return null
}

/** One row per level, for the figure to draw. */
export function concatLadder(p, maxLevel = 5, pTh = CONCAT_THRESHOLD) {
  const rows = []
  for (let level = 0; level <= maxLevel; level += 1) {
    rows.push({
      level,
      rate: concatLogicalRate(p, level, pTh),
      qubits: concatQubits(level),
    })
  }
  return rows
}

/* -- Part 3: transversal gates and the hole in every set ---- */

/**
 * Which gates are transversal in which code.
 *
 * Transversal means the logical gate is the physical gate applied bitwise,
 * one physical gate per physical qubit, with no physical qubit in a block
 * ever touching another qubit in the same block. That is the property that
 * makes a gate automatically fault-tolerant: a fault on one physical qubit
 * stays on one physical qubit, exactly as in the cat state circuit above.
 *
 * The three codes here are chosen to make Eastin-Knill visible. The Steane
 * code has the whole Clifford group transversally and no T. The 15-qubit
 * Reed-Muller code has T transversally and no Hadamard. The surface code has
 * neither H nor T transversally in a single patch, and gets its Cliffords by
 * lattice surgery instead. No row is universal, and the two rows whose holes
 * are complementary are the reason code switching exists.
 */
export const TRANSVERSAL_GATES = ['X', 'Z', 'CNOT', 'H', 'S', 'T']

export const CODE_GATE_SETS = [
  {
    id: 'steane',
    name: 'Steane [[7,1,3]]',
    note: 'Seven physical qubits per logical qubit. The whole Clifford group is bitwise, which covers everything except the one gate that makes the machine universal.',
    transversal: { X: true, Z: true, CNOT: true, H: true, S: true, T: false },
  },
  {
    id: 'reedmuller',
    name: 'Reed-Muller [[15,1,3]]',
    note: 'Fifteen physical qubits per logical qubit. It has T bitwise, which is the gate Steane is missing, and it loses the Hadamard in exchange.',
    transversal: { X: true, Z: true, CNOT: true, H: false, S: true, T: true },
  },
  {
    id: 'surface',
    name: 'Surface code, one patch',
    note: 'The code that is actually being built. Its Cliffords come from lattice surgery and patch deformation rather than from bitwise gates, and T is out of reach either way.',
    transversal: { X: true, Z: true, CNOT: true, H: false, S: false, T: false },
  },
]

/** A gate set is universal only if it has a Clifford generating set and T. */
export function isUniversal(transversal) {
  return Boolean(transversal.H && transversal.S && transversal.CNOT && transversal.T)
}

/** Which gates a code is missing, in TRANSVERSAL_GATES order. */
export function missingGates(transversal) {
  return TRANSVERSAL_GATES.filter((g) => !transversal[g])
}

/**
 * Eastin-Knill, checked against the table rather than asserted next to it.
 * True when no listed code has a universal transversal set.
 */
export function noCodeIsUniversal(codes = CODE_GATE_SETS) {
  return codes.every((c) => !isUniversal(c.transversal))
}

/* -- Part 4: buying the missing gate ------------------------ */

/**
 * The 15-to-1 distillation recursion.
 *
 * Bravyi and Kitaev's protocol takes fifteen noisy magic states, runs a
 * Clifford circuit on them (which every code above can do fault-tolerantly),
 * and outputs one state whose error rate is 35 p^3. The cube is the point:
 * the output only fails when three of the fifteen inputs conspire, so a
 * modest input error becomes a tiny output error in one round.
 */
export const DISTILL_INPUTS = 15

export function distillOnce(p) {
  return 35 * p ** 3
}

/**
 * One row per round: the error rate after that round, and how many raw noisy
 * states one output has cost so far. The cost is 15 to the power of the round
 * count, because every input to round r is itself an output of round r-1.
 */
export function distillLadder(p, rounds = 4) {
  const rows = [{ round: 0, rate: p, cost: 1 }]
  let rate = p
  for (let r = 1; r <= rounds; r += 1) {
    rate = distillOnce(rate)
    rows.push({ round: r, rate, cost: DISTILL_INPUTS ** r })
  }
  return rows
}

/**
 * The rounds needed to get below a target, or null when distillation makes
 * things worse rather than better. That happens above the protocol's own
 * fixed point: 35 p^3 < p only when p < 1/sqrt(35), about 0.169, so a raw
 * state noisier than that cannot be cleaned up by this protocol at all.
 */
export const DISTILL_FIXED_POINT = 1 / Math.sqrt(35)

export function distillRoundsNeeded(p, target, maxRounds = 8) {
  if (p >= DISTILL_FIXED_POINT) return null
  let rate = p
  for (let r = 0; r <= maxRounds; r += 1) {
    if (rate <= target) return r
    rate = distillOnce(rate)
  }
  return null
}

/* -- Part 5: the bill --------------------------------------- */

/**
 * The standard surface code resource model.
 *
 * Per patch per code cycle the logical error rate is about
 * 0.1 (p / p_th)^((d+1)/2), the same near-threshold ansatz the surface code
 * chapter plotted. A computation occupies a space-time volume of
 * (logical qubits) x (code cycles), each unit of which is one chance to fail,
 * so the distance has to be large enough that the whole volume fits inside a
 * chosen failure budget.
 */
export const SURFACE_THRESHOLD = 1e-2
export const CYCLE_SECONDS = 1e-6
export const FAILURE_BUDGET = 0.5

export function patchErrorRate(p, d, pTh = SURFACE_THRESHOLD) {
  return 0.1 * (p / pTh) ** ((d + 1) / 2)
}

/**
 * Physical qubits for one logical qubit at distance d.
 *
 * A rotated patch is d^2 data qubits and d^2 - 1 ancillas, which is very
 * nearly 2d^2, and the usual convention keeps the round number because the
 * routing space between patches costs about as much again. This model uses
 * 2d^2 and undercounts, which the chapter says out loud when it compares
 * against the published totals.
 */
export function patchQubits(d) {
  return 2 * d * d
}

/**
 * Choose the smallest odd distance whose whole space-time volume fits in the
 * failure budget, or null if no distance up to `maxD` does.
 *
 * A computation running `toffolis` non-Clifford operations takes about d code
 * cycles per operation, since consuming one magic state costs a round of
 * measurement at the code distance.
 *
 * Returning null is a real answer rather than a cap being hit too early. The
 * volume grows linearly in d while the suppression only improves as
 * (p/p_th)^((d+1)/2), so once p is close enough to threshold there is no
 * distance at which the two cross, and the figure says so instead of quoting
 * an implausible number.
 */
export function chooseDistance(logicalQubits, toffolis, p, maxD = 151) {
  for (let d = 3; d <= maxD; d += 2) {
    const cycles = toffolis * d
    const volume = logicalQubits * cycles
    if (volume * patchErrorRate(p, d) < FAILURE_BUDGET) return d
  }
  return null
}

/**
 * Published logical-level counts for five computations, priced by the model.
 *
 * Only the first two columns are looked up. The distance, the physical qubit
 * count and the runtime are computed here, and where a paper also states a
 * physical total it is carried alongside so the two can be compared.
 */
export const ALGORITHMS = [
  {
    id: 'h2',
    name: 'H2 ground state, phase estimation',
    source: 'The molecule this course\'s chemistry chapter builds',
    logicalQubits: 10,
    toffolis: 1e4,
    published: null,
  },
  {
    id: 'rsa',
    name: 'RSA-2048 factoring',
    source: 'Gidney and Ekera, 2019',
    logicalQubits: 6190,
    toffolis: 2.7e9,
    published: { qubits: 2e7, seconds: 8 * 3600, distance: 27 },
  },
  {
    id: 'ecc',
    name: 'ECC-256 discrete logarithm',
    source: 'Roetteler and others, 2017',
    logicalQubits: 2330,
    toffolis: 1.26e11,
    published: null,
  },
  {
    id: 'femoco',
    name: 'FeMoco ground state',
    source: 'Lee and others, 2021',
    logicalQubits: 2000,
    toffolis: 1.2e10,
    published: null,
  },
  {
    id: 'aes',
    name: 'AES-128 key search by Grover',
    source: 'Jaques and others, 2020',
    logicalQubits: 3000,
    toffolis: 1.3e24,
    published: null,
  },
]

/** Price one algorithm at a given physical error rate. */
export function priceAlgorithm(algorithm, p) {
  const d = chooseDistance(algorithm.logicalQubits, algorithm.toffolis, p)
  if (d === null) return { ...algorithm, distance: null, qubits: null, seconds: null }
  const qubits = algorithm.logicalQubits * patchQubits(d)
  const seconds = algorithm.toffolis * d * CYCLE_SECONDS
  return { ...algorithm, distance: d, qubits, seconds }
}

/** The whole table at one error rate. */
export function resourceRows(p) {
  return ALGORITHMS.map((a) => priceAlgorithm(a, p))
}

/* -- Part 6: the chapter on one page ------------------------ */

export const FT_CLAIMS = [
  {
    id: 'code',
    claim: 'Once you have an error correcting code, the machine is protected.',
    holds: false,
    why: 'The code is protected only if the circuit that runs it is. This chapter\'s first figure takes the obvious stabiliser measurement circuit and shows a single fault on its ancilla turning into an error on four data qubits at once, which a distance 3 code cannot correct. Fault tolerance is a property of circuits, not of codes.',
  },
  {
    id: 'threshold',
    claim: 'Below the threshold error rate, arbitrarily long computations become possible.',
    holds: true,
    why: 'That is exactly what the threshold theorem says, and the concatenation figure shows the mechanism: each level of encoding squares the effective error rate while multiplying the qubit count by a constant. The logical error rate falls doubly exponentially in the level and the cost only grows exponentially, so any target accuracy is reachable at polylogarithmic overhead.',
  },
  {
    id: 'transversal',
    claim: 'Transversal gates give you fault tolerant computation for free.',
    holds: false,
    why: 'They give you a fault tolerant gate for free, and Eastin-Knill proves no code gives you a universal set of them. The gate table shows the hole: Steane has every Clifford and no T, Reed-Muller has T and no Hadamard. Something outside the code has to supply the missing gate, and that something is the most expensive part of the machine.',
  },
  {
    id: 'magic',
    claim: 'Magic state distillation creates perfect T gates out of nothing.',
    holds: false,
    why: 'It trades quantity for quality. Fifteen states with error p become one with error 35p^3, using only Clifford operations the code already does safely. It cannot start from a state noisier than about 0.17, and its output can never be cleaner than the logical error rate of the Cliffords running the protocol.',
  },
  {
    id: 'qubits',
    claim: 'The main obstacle to fault tolerance is the number of physical qubits.',
    holds: false,
    why: 'It is the obstacle for factoring, where the model here gives about nine million physical qubits. It is not the obstacle for Grover on AES-128, which needs a comparable number of qubits and about 10^12 years of runtime. Space and time are separate budgets, and which one binds depends entirely on the algorithm.',
  },
  {
    id: 'nisq',
    claim: 'Error mitigation on today\'s hardware is a stepping stone to fault tolerance.',
    holds: false,
    why: 'They are different techniques with different scaling. Mitigation removes bias from an estimate by paying an exponentially growing sampling cost, and it does not make a circuit longer. Correction makes the circuit reliable and pays in qubits. Progress in one does not accumulate into the other.',
  },
]
