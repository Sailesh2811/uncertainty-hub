// OpenQASM 2 -> Circuit. The inverse of generateQASM in codegen.js.
//
// Export has always been one-way, which meant a circuit from a paper or from
// the Compiler could not come back into the sandbox. This closes that loop.
//
// It is deliberately not a general QASM front end: it accepts the gate set the
// sandbox can actually represent and *reports* everything else rather than
// dropping it, because a silently shorter circuit is worse than a refused one.

import { autoArrange, emptyCircuit, newId, normalizeCondition, MAX_QUBITS } from './circuitModel.js'
import { INIT_ORDER } from './gates.js'

// qasm name -> how the sandbox spells it. Controls come first in the arg list.
const GATE_MAP = {
  h: { type: 'H' }, x: { type: 'X' }, y: { type: 'Y' }, z: { type: 'Z' },
  s: { type: 'S' }, sdg: { type: 'Sdg' }, t: { type: 'T' }, tdg: { type: 'Tdg' },
  id: { type: 'I' },
  rx: { type: 'RX', param: true }, ry: { type: 'RY', param: true }, rz: { type: 'RZ', param: true },
  cx: { type: 'CX', controls: 1 }, cnot: { type: 'CX', controls: 1 },
  cy: { type: 'CY', controls: 1 }, cz: { type: 'CZ', controls: 1 },
  cp: { type: 'CP', controls: 1, param: true },
  cu1: { type: 'CP', controls: 1, param: true },
  cphase: { type: 'CP', controls: 1, param: true },
  ccx: { type: 'CCX', controls: 2 }, toffoli: { type: 'CCX', controls: 2 },
  swap: { type: 'SWAP', targets: 2 },
  barrier: { type: 'BARRIER' },
}

// ── Angle expressions ───────────────────────────────────────────────────────
// A tiny recursive-descent evaluator over + - * / and parentheses. Pasted text
// is untrusted, so this never reaches for Function or eval.

export function evalAngle(text) {
  const tokens = String(text).match(/(\d+\.?\d*(?:[eE][+-]?\d+)?|pi|[+\-*/()])/g)
  if (!tokens) throw new Error(`Cannot read the angle "${text}".`)
  let i = 0
  const peek = () => tokens[i]
  const eat = t => { if (tokens[i] === t) { i += 1; return true } return false }

  function primary() {
    if (eat('(')) {
      const v = expr()
      if (!eat(')')) throw new Error(`Unbalanced parentheses in "${text}".`)
      return v
    }
    if (eat('-')) return -primary()
    if (eat('+')) return primary()
    const tok = tokens[i]
    i += 1
    if (tok === 'pi') return Math.PI
    const n = Number(tok)
    if (tok === undefined || Number.isNaN(n)) throw new Error(`Cannot read the angle "${text}".`)
    return n
  }
  function term() {
    let v = primary()
    while (peek() === '*' || peek() === '/') {
      const op = tokens[i]; i += 1
      const rhs = primary()
      v = op === '*' ? v * rhs : v / rhs
    }
    return v
  }
  function expr() {
    let v = term()
    while (peek() === '+' || peek() === '-') {
      const op = tokens[i]; i += 1
      const rhs = term()
      v = op === '+' ? v + rhs : v - rhs
    }
    return v
  }
  const value = expr()
  if (i !== tokens.length) throw new Error(`Cannot read the angle "${text}".`)
  return value
}

// ── Parsing ─────────────────────────────────────────────────────────────────

const QUBIT_REF = /^[A-Za-z][A-Za-z0-9_]*\[(\d+)\]$/

function qubitIndex(ref) {
  const m = QUBIT_REF.exec(ref.trim())
  if (!m) throw new Error(`Cannot read the qubit "${ref.trim()}".`)
  return Number(m[1])
}

/**
 * Parse OpenQASM 2 source into { circuit, warnings }.
 *
 * Throws only when there is no circuit to build at all (no qreg, or a register
 * wider than the simulator). Anything else it cannot represent becomes a
 * warning naming the line, so the caller can tell the user what did not come
 * across rather than handing back a quietly shorter circuit.
 */
export function circuitFromQASM(source) {
  const warnings = []
  let numQubits = 0

  // creg name -> the classical bits it stands for. generateQASM writes that
  // mapping into a trailing comment, which is what lets a multi-bit condition
  // survive the round trip; c0[1]-style registers still resolve on their own.
  const cregBits = new Map()

  // A custom-gate declaration carries a braced body whose statements are
  // written against the declaration's own parameter names, not the register.
  // Skipping just the `gate` line would leak that body in as junk, so the whole
  // block goes. QASM 2 bodies do not nest braces. Any *call* to the gate still
  // warns at its own line, which is where the user can act on it.
  const cleaned = String(source).replace(/\bgate\b[^{;]*\{[^}]*\}/g, '')

  const statements = []
  for (const raw of cleaned.split(/[\r\n]+/)) {
    const commentAt = raw.indexOf('//')
    const comment = commentAt === -1 ? '' : raw.slice(commentAt + 2)
    const code = commentAt === -1 ? raw : raw.slice(0, commentAt)

    const creg = /creg\s+([A-Za-z][A-Za-z0-9_]*)\s*\[(\d+)\]/.exec(code)
    if (creg) {
      const mapped = [...comment.matchAll(/c(\d+)/g)].map(m => Number(m[1]))
      if (mapped.length) cregBits.set(creg[1], mapped)
      else if (/^c\d+$/.test(creg[1])) cregBits.set(creg[1], [Number(creg[1].slice(1))])
    }
    for (const part of code.split(';')) {
      const trimmed = part.trim()
      if (trimmed) statements.push(trimmed)
    }
  }

  const ops = []
  for (const stmt of statements) {
    if (/^(OPENQASM|include|gate\b|opaque\b)/i.test(stmt)) continue

    const qreg = /^qreg\s+[A-Za-z][A-Za-z0-9_]*\s*\[(\d+)\]$/.exec(stmt)
    if (qreg) { numQubits = Math.max(numQubits, Number(qreg[1])); continue }
    if (/^creg\s/.test(stmt)) continue

    // A conditional wraps a statement; resolve the register, then fall through
    // and parse the body exactly as an unconditional one.
    let condition = null
    let body = stmt
    const cond = /^if\s*\(\s*([A-Za-z][A-Za-z0-9_]*)\s*==\s*(\d+)\s*\)\s*(.+)$/i.exec(stmt)
    if (cond) {
      const [, reg, valueText, rest] = cond
      const bits = cregBits.get(reg)
      if (!bits) {
        warnings.push(`Ignored a condition on "${reg}" — no register by that name is declared.`)
        continue
      }
      const value = Number(valueText)
      // Slot j of the register is bit j of the compared integer.
      condition = { bits: bits.map((bit, slot) => ({ bit, value: (value >> slot) & 1 })) }
      body = rest.trim()
    }

    const measure = /^measure\s+(.+?)\s*->\s*(.+)$/i.exec(body)
    if (measure) {
      // A copy into a condition register is bookkeeping, not a second readout.
      const target = /^([A-Za-z][A-Za-z0-9_]*)/.exec(measure[2].trim())
      if (target && cregBits.has(target[1])) continue
      try { ops.push({ type: 'MEASURE', wires: [qubitIndex(measure[1])], controls: 0 }) }
      catch (err) { warnings.push(err.message) }
      continue
    }

    const call = /^([A-Za-z][A-Za-z0-9_]*)\s*(?:\(([^)]*)\))?\s*(.*)$/.exec(body)
    if (!call) { warnings.push(`Skipped an unreadable line: "${stmt}".`); continue }

    const [, nameRaw, params, argText] = call
    const def = GATE_MAP[nameRaw.toLowerCase()]
    if (!def) { warnings.push(`Skipped "${nameRaw}" — the sandbox has no such gate.`); continue }

    const args = argText.split(',').map(a => a.trim()).filter(Boolean)

    // `barrier q;` and a bare `barrier;` both mean the whole register, and a
    // barrier spans it regardless, so neither form needs a qubit list. Note
    // [].every() is true, so the empty case has to be named explicitly.
    if (def.type === 'BARRIER' && (!args.length || !args.every(a => QUBIT_REF.test(a)))) {
      ops.push({ type: 'BARRIER', wires: 'all', controls: 0 })
      continue
    }

    if (!args.length) { warnings.push(`Skipped "${nameRaw}" — it names no qubit.`); continue }

    let wires
    try { wires = args.map(qubitIndex) }
    catch (err) { warnings.push(err.message); continue }

    const expected = (def.controls || 0) + (def.targets || 1)
    if (wires.length !== expected) {
      warnings.push(`Skipped "${nameRaw}" on ${wires.length} qubit(s) — it takes ${expected}.`)
      continue
    }

    let angle
    if (def.param) {
      try { angle = evalAngle(params || '') }
      catch (err) { warnings.push(err.message); continue }
    } else if (params && params.trim()) {
      warnings.push(`Ignored the parameters on "${nameRaw}", which takes none.`)
    }

    ops.push({ type: def.type, wires, controls: def.controls || 0, angle, condition })
  }

  if (!numQubits) throw new Error('No qreg declaration — this does not look like an OpenQASM 2 circuit.')
  if (numQubits > MAX_QUBITS) {
    throw new Error(`This circuit needs ${numQubits} qubits; the sandbox simulates at most ${MAX_QUBITS}.`)
  }

  const allWires = Array.from({ length: numQubits }, (_, i) => i)
  const gates = []
  for (const op of ops) {
    // Resolved here rather than at parse time: the qreg may be declared after
    // the statement that needs its width.
    if (op.wires === 'all') op.wires = allWires
    if (op.type === 'BARRIER') op.wires = allWires

    if (op.wires.some(w => w < 0 || w >= numQubits)) {
      warnings.push(`Skipped a ${op.type} reaching outside the ${numQubits}-qubit register.`)
      continue
    }
    gates.push({
      id: newId(),
      type: op.type,
      controls: op.wires.slice(0, op.controls),
      targets: op.wires.slice(op.controls),
      ...(op.angle == null ? {} : { params: [op.angle] }),
      ...(op.condition ? { condition: normalizeCondition(op.condition.bits, numQubits) } : {}),
      // Source order; autoArrange packs it without reordering any wire.
      column: gates.length,
    })
  }

  const circuit = {
    ...emptyCircuit(numQubits),
    inits: Array.from({ length: numQubits }, () => INIT_ORDER[0]),
    gates,
  }
  return { circuit: autoArrange(circuit), warnings }
}

/** True when the text looks like QASM rather than the sandbox's own JSON. */
export function looksLikeQASM(text) {
  return /OPENQASM|qreg\s/i.test(String(text).slice(0, 2000))
}
