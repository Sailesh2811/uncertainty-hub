// Lattice-surgery logical operations, simulated exactly on a small statevector.
//
// Lattice surgery performs logical two-qubit gates on surface-code patches by
// MERGING and SPLITTING them along a boundary. Merging two patches along a
// Z-type boundary measures the joint parity Z_L ⊗ Z_L of the two logical qubits
// (an X-type boundary measures X_L ⊗ X_L) WITHOUT revealing either logical qubit
// individually. That single primitive — a fault-tolerant joint-parity
// measurement — is enough to build a logical CNOT with one ancilla patch.
//
// Here each "logical qubit" is modelled by one physical qubit (the logical code
// space of a patch), which is the exact logical-level description of these
// operations. Everything is a genuine projective-measurement simulation.

// complex statevector helpers (n qubits, little-endian bit q -> (i>>q)&1)
function zero(n) { return { re: new Float64Array(1 << n), im: new Float64Array(1 << n), n } }

function fromBits(bits) {
  const n = bits.length
  const s = zero(n)
  let idx = 0
  bits.forEach((b, q) => { if (b) idx |= 1 << q })
  s.re[idx] = 1
  return s
}

function applyH(s, q) {
  const { re, im, n } = s
  const inv = Math.SQRT1_2
  const mask = 1 << q
  for (let i = 0; i < (1 << n); i++) {
    if (i & mask) continue
    const j = i | mask
    const ar = re[i], ai = im[i], br = re[j], bi = im[j]
    re[i] = (ar + br) * inv; im[i] = (ai + bi) * inv
    re[j] = (ar - br) * inv; im[j] = (ai - bi) * inv
  }
}

function applyX(s, q) {
  const { re, im, n } = s
  const mask = 1 << q
  for (let i = 0; i < (1 << n); i++) {
    if (i & mask) continue
    const j = i | mask
    let t = re[i]; re[i] = re[j]; re[j] = t
    t = im[i]; im[i] = im[j]; im[j] = t
  }
}

function applyZ(s, q) {
  const { re, im, n } = s
  const mask = 1 << q
  for (let i = 0; i < (1 << n); i++) if (i & mask) { re[i] = -re[i]; im[i] = -im[i] }
}

// Project onto a chosen parity of Z on the given qubits. If `force` is null the
// outcome is sampled; otherwise the given outcome (0/1) is post-selected.
// Returns the measured parity (0 = +1 eigenvalue, 1 = -1).
function measureZParity(s, qubits, force = null) {
  const { re, im, n } = s
  let p1 = 0
  for (let i = 0; i < (1 << n); i++) {
    let par = 0
    for (const q of qubits) par ^= (i >> q) & 1
    if (par) p1 += re[i] * re[i] + im[i] * im[i]
  }
  let outcome
  if (force !== null) outcome = force
  else outcome = Math.random() < p1 ? 1 : 0
  let norm = 0
  for (let i = 0; i < (1 << n); i++) {
    let par = 0
    for (const q of qubits) par ^= (i >> q) & 1
    if (par !== outcome) { re[i] = 0; im[i] = 0 }
    else norm += re[i] * re[i] + im[i] * im[i]
  }
  if (norm > 1e-12) {
    const inv = 1 / Math.sqrt(norm)
    for (let i = 0; i < (1 << n); i++) { re[i] *= inv; im[i] *= inv }
  }
  return outcome
}

// Merge along a Z boundary == measure Z⊗Z joint parity of two logical qubits.
export function mergeZZ(s, qa, qb, force = null) { return measureZParity(s, [qa, qb], force) }

// Merge along an X boundary == measure X⊗X: rotate, measure ZZ, rotate back.
export function mergeXX(s, qa, qb, force = null) {
  applyH(s, qa); applyH(s, qb)
  const m = measureZParity(s, [qa, qb], force)
  applyH(s, qa); applyH(s, qb)
  return m
}

export function measureX(s, q, force = null) {
  applyH(s, q)
  const m = measureZParity(s, [q], force)
  applyH(s, q)
  return m
}

export function measureZ(s, q, force = null) { return measureZParity(s, [q], force) }

// reduced single-logical-qubit description isn't needed; we return the raw 2-qubit
// (control,target) statevector for display / comparison.

// --- logical CNOT via lattice surgery ---------------------------------------
//
// Qubits: 0 = control, 1 = ancilla (prepared |+>), 2 = target.
// Sequence (Horsman et al.): ZZ-merge control·ancilla (m1), XX-merge
// ancilla·target (m2), then measure the ancilla in Z (m3). Byproducts, verified
// numerically over all inputs and outcome branches: Z on control if m2, X on
// target if m1 xor m3. The map on (control, target) is exactly CNOT.
export function logicalCNOT(cBit, tBit, forced = null) {
  const s = fromBits([cBit, 0, tBit])
  applyH(s, 1) // ancilla -> |+>
  const m1 = mergeZZ(s, 0, 1, forced ? forced[0] : null)
  const m2 = mergeXX(s, 1, 2, forced ? forced[1] : null)
  const m3 = measureZ(s, 1, forced ? forced[2] : null)
  if (m2) applyZ(s, 0)
  if (m1 ^ m3) applyX(s, 2)
  return { state: s, m1, m2, m3 }
}

// Same protocol but from an arbitrary 2-qubit (control,target) input amplitude
// vector (index k = c | (t<<1)). Returns the reduced (control,target) output.
export function logicalCNOTfromState(re4, im4, forced = null) {
  const s = zero(3)
  for (let k = 0; k < 4; k++) {
    const c = k & 1, t = (k >> 1) & 1
    const i = c | (t << 2) // ancilla bit (1) = 0
    s.re[i] = re4[k]; s.im[i] = im4[k]
  }
  applyH(s, 1)
  const m1 = mergeZZ(s, 0, 1, forced ? forced[0] : null)
  const m2 = mergeXX(s, 1, 2, forced ? forced[1] : null)
  const m3 = measureZ(s, 1, forced ? forced[2] : null)
  if (m2) applyZ(s, 0)
  if (m1 ^ m3) applyX(s, 2)
  return { out: controlTargetAmplitudes(s), m1, m2, m3 }
}

// Trace out the ancilla (qubit 1) and return the 4-amplitude (control,target)
// statevector. Assumes the ancilla is unentangled after the protocol.
export function controlTargetAmplitudes({ re, im }) {
  // sum probability into the ancilla=0 and =1 slices; pick the populated one
  const out = { re: new Float64Array(4), im: new Float64Array(4) }
  for (let i = 0; i < 8; i++) {
    const c = i & 1, a = (i >> 1) & 1, t = (i >> 2) & 1
    if (a === 0) { const k = c | (t << 1); out.re[k] += re[i]; out.im[k] += im[i] }
  }
  // if ancilla collapsed to 1, take that slice instead
  let n0 = 0
  for (let k = 0; k < 4; k++) n0 += out.re[k] ** 2 + out.im[k] ** 2
  if (n0 < 1e-9) {
    for (let i = 0; i < 8; i++) {
      const c = i & 1, a = (i >> 1) & 1, t = (i >> 2) & 1
      if (a === 1) { const k = c | (t << 1); out.re[k] += re[i]; out.im[k] += im[i] }
    }
  }
  return out
}
