// Circuit persistence: localStorage projects, JSON import/export, share links.
// A circuit is plain data ({ numQubits, gates, inits }); we store a compact,
// id-free "portable" form and regenerate ids on load.

import { newId, MIN_QUBITS, MAX_QUBITS } from './circuitModel.js'
import { GATE_DEFS, INIT_ORDER } from './gates.js'

const STORE_KEY = 'qcb.sandbox.projects'

function toPortable(circuit) {
  return {
    n: circuit.numQubits,
    i: circuit.inits,
    g: circuit.gates.map(g => ({ t: g.type, tg: g.targets, c: g.controls || [], p: g.params, col: g.column })),
  }
}

function fromPortable(p) {
  const numQubits = Math.max(MIN_QUBITS, Math.min(MAX_QUBITS, p.n | 0))
  const inits = Array.from({ length: numQubits }, (_, i) => p.i?.[i] || INIT_ORDER[0])
  const gates = (p.g || [])
    .filter(g => GATE_DEFS[g.t] && Array.isArray(g.tg))
    .map(g => ({
      id: newId(),
      type: g.t,
      targets: g.tg,
      controls: g.c || [],
      ...(g.p ? { params: g.p } : {}),
      column: g.col | 0,
    }))
  return { numQubits, inits, gates }
}

// Portable form is the `qcircuit.json@1` interchange contract used by the
// notebook: it embeds a circuit inline without ids so it stays self-contained.
export function circuitToPortable(circuit) {
  return toPortable(circuit)
}
export function portableToCircuit(portable) {
  return fromPortable(portable)
}

// ── JSON file import/export ───────────────────────────────────────────────────

export function circuitToJSON(circuit) {
  return JSON.stringify(toPortable(circuit), null, 2)
}

export function circuitFromJSON(text) {
  const parsed = JSON.parse(text)
  if (parsed == null || typeof parsed.n !== 'number') throw new Error('Not a valid circuit file.')
  return fromPortable(parsed)
}

export function downloadCircuit(circuit, name = 'circuit') {
  const blob = new Blob([circuitToJSON(circuit)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${name}.json`
  a.click()
  URL.revokeObjectURL(url)
}

// ── Share links (circuit encoded in URL) ─────────────────────────────────────

const b64url = {
  encode: s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  decode: s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))),
}

export function encodeShare(circuit) {
  return b64url.encode(JSON.stringify(toPortable(circuit)))
}

export function decodeShare(code) {
  return fromPortable(JSON.parse(b64url.decode(code)))
}

export function shareURL(circuit) {
  const base = `${window.location.origin}${window.location.pathname}`
  return `${base}?c=${encodeShare(circuit)}`
}

// Read a shared circuit from the current URL (?c=...), or null.
export function readSharedCircuit() {
  try {
    const code = new URLSearchParams(window.location.search).get('c')
    return code ? decodeShare(code) : null
  } catch { return null }
}

// ── localStorage projects ─────────────────────────────────────────────────────

function readStore() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {} } catch { return {} }
}
function writeStore(obj) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(obj)) } catch { /* quota / disabled */ }
}

export function listProjects() {
  return Object.keys(readStore()).sort()
}
export function saveProject(name, circuit) {
  const store = readStore()
  store[name] = toPortable(circuit)
  writeStore(store)
}
export function loadProject(name) {
  const store = readStore()
  return store[name] ? fromPortable(store[name]) : null
}
export function deleteProject(name) {
  const store = readStore()
  delete store[name]
  writeStore(store)
}
