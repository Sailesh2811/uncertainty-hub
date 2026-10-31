/**
 * NIST Standards in Use: the teaching module behind the last lesson of the
 * Post-Quantum Cryptography elective.
 *
 * Four things live here, each read by the chapter, its figures and the lab:
 *
 *  - SCHEMES: the standardised and candidate schemes with their NIST
 *    security category and their sizes in bytes, each row carrying the
 *    document it comes from and its date. Sizes are the raw values from the
 *    standards (no ASN.1 or certificate encoding).
 *  - The bytes a TLS 1.3 handshake carries for a chosen key exchange and
 *    signature scheme: key shares each way, and the server's authentication
 *    (a certificate chain plus the handshake signature), counted as public
 *    keys and signatures. Real certificates also carry names, dates and
 *    extensions; only the cryptographic material is counted here.
 *  - A migration planner on Mosca's inequality (lib/crypto/lwe.js) over an
 *    illustrative inventory of systems.
 *  - A toy timing side channel: a comparison that stops at the first
 *    mismatching character leaks how many characters matched, and a seeded
 *    attacker recovers the secret one character at a time. The constant-time
 *    comparison closes the leak.
 *
 * Every number the chapter, the lab and the quiz quote comes from here, and
 * NistStandardsChapter.test.jsx / PqcDeploymentLab.test.jsx pin them.
 * Dates and sizes are as of mid-2026 and are listed for checking in the
 * builder's report; they are data, not derivations.
 */
import { seededRng, mosca, SIZES, handshakeBytes } from '../crypto/lwe.js'

export { mosca, handshakeBytes }

/*
 * The sizes the Post-Quantum Cryptography lesson already quotes come from
 * lib/crypto/lwe.js, so the two lessons cannot drift apart. This module reads
 * them from there and adds the parameter sets and schemes that lesson does
 * not cover.
 */
const lweBytes = (id) => [...SIZES.kem, ...SIZES.sig].find((r) => r.id === id).bytes
const X25519 = lweBytes('x25519')
const MLKEM768_EK = lweBytes('mlkem768-ek')
const MLKEM768_CT = lweBytes('mlkem768-ct')
const MLDSA65_PK = lweBytes('mldsa65-pk')
const MLDSA65_SIG = lweBytes('mldsa65-sig')
const SLH128S_SIG = lweBytes('slhdsa-sig')
const ED25519_SIG = lweBytes('ed25519')
const RSA2048_SIG = lweBytes('rsa2048')

// ── the schemes ─────────────────────────────────────────────────────────────

/**
 * kind: 'kem' (key establishment) or 'sig' (signature).
 * For a KEM: pk = encapsulation key, sk = decapsulation key, ct = ciphertext.
 * For a signature: pk, sk and sig.
 * status: 'standard', 'draft', 'selected' or 'classical'.
 */
export const SCHEMES = [
  // Classical, for comparison.
  { id: 'x25519', name: 'X25519', family: 'Elliptic curve', kind: 'kem', category: null, pk: X25519, sk: 32, ct: X25519, status: 'classical', source: 'RFC 7748 (2016)', speed: 'fast' },
  { id: 'ed25519', name: 'Ed25519', family: 'Elliptic curve', kind: 'sig', category: null, pk: 32, sk: 32, sig: ED25519_SIG, status: 'classical', source: 'RFC 8032 (2017)', speed: 'fast' },
  { id: 'ecdsa-p256', name: 'ECDSA P-256', family: 'Elliptic curve', kind: 'sig', category: null, pk: 64, sk: 32, sig: 64, status: 'classical', source: 'FIPS 186-5 (2023)', speed: 'fast' },
  { id: 'rsa2048', name: 'RSA-2048', family: 'Factoring', kind: 'sig', category: null, pk: 256, sk: 256, sig: RSA2048_SIG, status: 'classical', source: 'FIPS 186-5 (2023)', speed: 'slow to sign' },
  // FIPS 203, August 2024.
  { id: 'mlkem512', name: 'ML-KEM-512', family: 'Module lattice', kind: 'kem', category: 1, pk: 800, sk: 1632, ct: 768, status: 'standard', source: 'FIPS 203 (August 2024)', speed: 'fast' },
  { id: 'mlkem768', name: 'ML-KEM-768', family: 'Module lattice', kind: 'kem', category: 3, pk: MLKEM768_EK, sk: 2400, ct: MLKEM768_CT, status: 'standard', source: 'FIPS 203 (August 2024)', speed: 'fast' },
  { id: 'mlkem1024', name: 'ML-KEM-1024', family: 'Module lattice', kind: 'kem', category: 5, pk: 1568, sk: 3168, ct: 1568, status: 'standard', source: 'FIPS 203 (August 2024)', speed: 'fast' },
  // FIPS 204, August 2024.
  { id: 'mldsa44', name: 'ML-DSA-44', family: 'Module lattice', kind: 'sig', category: 2, pk: 1312, sk: 2560, sig: 2420, status: 'standard', source: 'FIPS 204 (August 2024)', speed: 'fast' },
  { id: 'mldsa65', name: 'ML-DSA-65', family: 'Module lattice', kind: 'sig', category: 3, pk: MLDSA65_PK, sk: 4032, sig: MLDSA65_SIG, status: 'standard', source: 'FIPS 204 (August 2024)', speed: 'fast' },
  { id: 'mldsa87', name: 'ML-DSA-87', family: 'Module lattice', kind: 'sig', category: 5, pk: 2592, sk: 4896, sig: 4627, status: 'standard', source: 'FIPS 204 (August 2024)', speed: 'fast' },
  // FIPS 205, August 2024 (two of its twelve parameter sets).
  { id: 'slh128s', name: 'SLH-DSA-SHA2-128s', family: 'Hash', kind: 'sig', category: 1, pk: 32, sk: 64, sig: SLH128S_SIG, status: 'standard', source: 'FIPS 205 (August 2024)', speed: 'slow to sign' },
  { id: 'slh128f', name: 'SLH-DSA-SHA2-128f', family: 'Hash', kind: 'sig', category: 1, pk: 32, sk: 64, sig: 17088, status: 'standard', source: 'FIPS 205 (August 2024)', speed: 'moderate' },
  // FN-DSA (Falcon): FIPS 206, still a draft in mid-2026. Signature sizes vary; the typical size is shown.
  { id: 'fndsa512', name: 'FN-DSA-512', family: 'NTRU lattice', kind: 'sig', category: 1, pk: 897, sk: 1281, sig: 666, status: 'draft', source: 'Falcon specification; FIPS 206 draft', speed: 'fast to verify' },
  // HQC: selected March 2025 as a backup KEM; standard expected around 2027.
  { id: 'hqc128', name: 'HQC-128', family: 'Code', kind: 'kem', category: 1, pk: 2249, sk: 2305, ct: 4433, status: 'selected', source: 'HQC specification; NIST selection (March 2025)', speed: 'moderate' },
]

export const schemeById = (id) => SCHEMES.find((s) => s.id === id)

/** NIST's security categories: what an attack must cost, measured against AES and SHA. */
export const CATEGORIES = [
  { level: 1, like: 'AES-128 key search' },
  { level: 2, like: 'SHA-256 collision search' },
  { level: 3, like: 'AES-192 key search' },
  { level: 4, like: 'SHA-384 collision search' },
  { level: 5, like: 'AES-256 key search' },
]

/** Bytes both ways for one KEM exchange: the encapsulation key out, the ciphertext back. */
export const kemExchangeBytes = (s) => s.pk + s.ct

// ── the NIST process ────────────────────────────────────────────────────────

/** Milestones of the NIST process, each with its date. `count` is candidates left. */
export const TIMELINE = [
  { year: 2016.9, label: 'Call for proposals', count: null },
  { year: 2017.95, label: 'Round 1', count: 69 },
  { year: 2019.08, label: 'Round 2', count: 26 },
  { year: 2020.55, label: 'Round 3', count: 15 },
  { year: 2022.15, label: 'Rainbow broken', count: null, broken: 'Rainbow' },
  { year: 2022.52, label: 'First selections', count: 4 },
  { year: 2022.58, label: 'SIKE broken', count: null, broken: 'SIKE' },
  { year: 2024.62, label: 'FIPS 203, 204, 205', count: 3 },
  { year: 2025.2, label: 'HQC selected', count: null },
]

// ── security analysis ───────────────────────────────────────────────────────

/**
 * The best known attacks on lattice schemes reduce a basis with BKZ, whose
 * cost is dominated by sieving in dimension β: about 2^(0.292 β) operations
 * classically and 2^(0.265 β) with a quantum search inside the sieve
 * (Becker, Ducas, Gama and Laarhoven 2016; Laarhoven 2015).
 */
export const SIEVE_EXPONENT = { classical: 0.292, quantum: 0.265 }

/** log2 of the sieving cost at block size β. */
export const sieveLog2 = (beta, kind = 'classical') => SIEVE_EXPONENT[kind] * beta

/** Block size needed for a given log2 cost. */
export const betaFor = (log2cost, kind = 'classical') => log2cost / SIEVE_EXPONENT[kind]

/** The same block size, costed with the quantum exponent instead. */
export const quantumOf = (classicalLog2) => (classicalLog2 * SIEVE_EXPONENT.quantum) / SIEVE_EXPONENT.classical

/**
 * NIST's estimates (round 3 call for proposals) of the classical gate count
 * to break AES by key search: the bar each category is set against.
 */
export const AES_GATES_LOG2 = { 1: 143, 3: 207, 5: 272 }

/**
 * ML-KEM's decryption failure probabilities, log2, from FIPS 203. A
 * failure depends on the secret, so failures an attacker can trigger would
 * leak it; these rates put that out of reach.
 */
export const FAILURE_LOG2 = { mlkem512: -138.8, mlkem768: -164.8, mlkem1024: -174.8 }

// ── the TLS 1.3 handshake ───────────────────────────────────────────────────

/** Key exchange options as TLS groups: what the client sends and what the server sends back. */
export const KEX = [
  { id: 'x25519', name: 'X25519', client: X25519, server: X25519 },
  { id: 'hybrid768', name: 'X25519MLKEM768', client: X25519 + MLKEM768_EK, server: X25519 + MLKEM768_CT },
  { id: 'mlkem768', name: 'ML-KEM-768', client: MLKEM768_EK, server: MLKEM768_CT },
  { id: 'mlkem1024', name: 'ML-KEM-1024', client: 1568, server: 1568 },
]

export const SIGNERS = ['ecdsa-p256', 'rsa2048', 'mldsa44', 'mldsa65', 'fndsa512', 'slh128s']

/**
 * What the server sends to prove who it is, in a typical web handshake: the
 * leaf and one intermediate certificate (the root is already on the client),
 * so two public keys, and the signatures on both certificates, the handshake
 * signature (CertificateVerify) and two signed certificate timestamps from
 * Certificate Transparency logs embedded in the leaf: five signatures.
 * Without the timestamps, three.
 */
export function chainCounts({ scts = true } = {}) {
  return { publicKeys: 2, signatures: scts ? 5 : 3 }
}

/** Bytes of public keys and signatures in that chain, for one signature scheme throughout. */
export function authBytes(sigId, opts) {
  const s = schemeById(sigId)
  const { publicKeys, signatures } = chainCounts(opts)
  return publicKeys * s.pk + signatures * s.sig
}

/**
 * A new TCP connection may send about ten full segments before the first
 * acknowledgement returns (RFC 6928): 10 × 1,460 bytes. A server flight
 * larger than that waits one more round trip.
 */
export const INITIAL_WINDOW = 10 * 1460

/** Bytes each way for one handshake, counting only the cryptographic material. */
export function handshake({ kex, sig, scts = true }) {
  const k = KEX.find((x) => x.id === kex)
  const auth = authBytes(sig, { scts })
  const client = k.client
  const server = k.server + auth
  return { client, server, auth, total: client + server, extraRoundTrip: server > INITIAL_WINDOW }
}

// ── a toy timing side channel ───────────────────────────────────────────────

/** Hex characters: the alphabet of the toy secret. */
export const ALPHABET = '0123456789abcdef'

/** The toy secret the figure and the lab attack: six hex characters. */
export const SECRET = '3f9a1c'

/** Time units a comparison spends on each character it examines, and the base cost. */
export const STEP = 1
export const BASE = 20

/**
 * Time to compare a guess with the secret. The leaky version stops at the
 * first mismatch, so it examines (matching prefix + 1) characters. The
 * constant-time version always examines every character.
 */
export function compareTime(guess, secret, mode) {
  if (mode === 'constant') return BASE + STEP * secret.length
  let i = 0
  while (i < secret.length && guess[i] === secret[i]) i += 1
  return BASE + STEP * Math.min(secret.length, i + 1)
}

/** One standard normal draw from a uniform generator (Box-Muller). */
function gaussian(rng) {
  const u = Math.max(rng(), 1e-12)
  const v = rng()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

/** Default timing noise: the spread of one measurement, in time units. */
export const NOISE = 3

/**
 * The attacker: for each position but the last, try all 16 characters, time
 * each guess `samples` times, and keep the character with the largest mean
 * time. The rest of the guess is filled with '0'. At the last position a
 * right and a wrong character take the same time, but the right one is
 * accepted, so the attacker tries the 16 and watches which one opens: one
 * query each. Returns the recovered secret, how many characters are right,
 * and how many queries it took.
 */
export function timingAttack({ secret = SECRET, mode = 'leaky', samples = 100, noise = NOISE, seed = 1 } = {}) {
  const rng = seededRng(seed)
  let known = ''
  const steps = []
  let queries = 0
  for (let pos = 0; pos < secret.length - 1; pos += 1) {
    let best = null
    const means = []
    for (const c of ALPHABET) {
      const guess = (known + c).padEnd(secret.length, '0')
      let sum = 0
      for (let k = 0; k < samples; k += 1) sum += compareTime(guess, secret, mode) + noise * gaussian(rng)
      queries += samples
      const mean = sum / samples
      means.push(mean)
      if (best === null || mean > best.mean) best = { c, mean }
    }
    known += best.c
    steps.push({ pos, chosen: best.c, means })
  }
  // The last character: the guess that is accepted, if the prefix is right.
  let last = ALPHABET[0]
  for (const c of ALPHABET) {
    queries += 1
    if (known + c === secret) { last = c; break }
  }
  known += last
  const right = [...known].filter((c, i) => c === secret[i]).length
  return { recovered: known, right, success: known === secret, queries, steps }
}

/** The share of seeded runs (seeds 1 to `trials`) that recover the whole secret. */
export function successRate({ mode = 'leaky', samples = 100, noise = NOISE, trials = 50 } = {}) {
  let ok = 0
  for (let seed = 1; seed <= trials; seed += 1) if (timingAttack({ mode, samples, noise, seed }).success) ok += 1
  return ok / trials
}

/** Queries the attack spends: 16 × samples for each position but the last, and up to 16 for the last. */
export const attackQueries = (samples, length = SECRET.length) => (length - 1) * ALPHABET.length * samples + ALPHABET.length

/** Guesses to search the whole space, and the expected number (half of it). */
export const bruteForce = (length = SECRET.length) => ({ all: ALPHABET.length ** length, expected: ALPHABET.length ** length / 2 })

/** Mean time for each candidate at one position, with no noise: the signal the attacker averages towards. */
export function signalAt(pos, { secret = SECRET, mode = 'leaky' } = {}) {
  const prefix = secret.slice(0, pos)
  return [...ALPHABET].map((c) => compareTime((prefix + c).padEnd(secret.length, '0'), secret, mode))
}

// ── migration ───────────────────────────────────────────────────────────────

/**
 * An illustrative inventory. For confidentiality, x is how long the data
 * must stay secret. For authentication, x is how long a deployed device or
 * root key must go on being trusted: a forged signature only matters once a
 * quantum computer exists, but a device in the field cannot change the key
 * it checks updates against. y is the time to migrate the system.
 */
export const INVENTORY = [
  { id: 'records', name: 'Hospital records archive', protects: 'Confidentiality', x: 25, y: 5 },
  { id: 'rootca', name: 'Code-signing root key', protects: 'Authentication', x: 20, y: 6 },
  { id: 'meters', name: 'Smart meter firmware signing', protects: 'Authentication', x: 15, y: 4 },
  { id: 'vpn', name: 'Site-to-site VPN', protects: 'Confidentiality', x: 10, y: 3 },
  { id: 'terminals', name: 'Payment terminal fleet', protects: 'Authentication', x: 7, y: 5 },
  { id: 'chat', name: 'Messaging app', protects: 'Confidentiality', x: 5, y: 2 },
  { id: 'shop', name: 'Web shop TLS', protects: 'Confidentiality', x: 1, y: 2 },
]

/** Mosca on every system for a given z, most urgent first (largest x + y − z). */
export function migrationPlan(z, inventory = INVENTORY) {
  return inventory
    .map((s) => ({ ...s, ...mosca({ x: s.x, y: s.y, z }) }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name))
}

/** Systems already late at a given z. */
export const lateAt = (z, inventory = INVENTORY) => migrationPlan(z, inventory).filter((s) => s.late)
