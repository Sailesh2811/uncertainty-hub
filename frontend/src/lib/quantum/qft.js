// The Quantum Fourier Transform as a circuit, not as a closed form.
//
// The QFT lab used to draw its phase dials straight from the analytic formula,
// which meant the one thing the lesson is actually about — that H gates plus
// controlled phase rotations plus a final reversal *build* that formula — never
// appeared anywhere on screen. These operations run through the same simulator
// as every other lab, so what the dials show is what the circuit produced.
//
// Convention: little-endian, matching simulator.js. The register label is
// q_{n-1} … q_0 read as a binary integer, so qubit n-1 is the most significant
// bit and is therefore the first one processed.

/** Prepare the computational basis state |x⟩ on an n-qubit register. */
export function prepareBasisState(x, n) {
  const ops = []
  for (let q = 0; q < n; q += 1) {
    if ((x >> q) & 1) ops.push({ gate: 'X', target: q, label: 'X' })
  }
  return ops
}

/**
 * The n-qubit QFT: for each qubit from the most significant down, one Hadamard
 * followed by a controlled rotation from every less significant qubit, then
 * swaps to undo the bit reversal the construction leaves behind.
 *
 * `label` names the rotation the way the lesson does — R2 is π/2, R3 is π/4,
 * R_k is π/2^(k-1) — while `gate`/`angle` stay in the form the simulator wants.
 */
export function qftOps(n) {
  const ops = []

  for (let target = n - 1; target >= 0; target -= 1) {
    ops.push({ gate: 'H', target, label: 'H' })
    for (let control = target - 1; control >= 0; control -= 1) {
      const k = target - control + 1
      ops.push({
        gate: 'CP',
        control,
        target,
        angle: `π/${2 ** (k - 1)}`,
        label: `R${k}`,
      })
    }
  }

  for (let a = 0; a < Math.floor(n / 2); a += 1) {
    ops.push({ gate: 'SWAP', targets: [a, n - 1 - a], label: 'SW' })
  }

  return ops
}

/**
 * The inverse transform: every operation reversed and every rotation negated.
 * Phase estimation is a QFT run backwards over the counting register, so it
 * needs this rather than its own hand-written circuit.
 */
export function inverseQftOps(n) {
  return qftOps(n)
    .slice()
    .reverse()
    .map(op => (op.gate === 'CP'
      ? { ...op, angle: `-${op.angle}`, label: `${op.label}†` }
      : op))
}

/** Gate count, which is what makes the O((log N)²) claim concrete. */
export function qftGateCount(n) {
  return {
    hadamards: n,
    rotations: (n * (n - 1)) / 2,
    swaps: Math.floor(n / 2),
    total: n + (n * (n - 1)) / 2 + Math.floor(n / 2),
  }
}
