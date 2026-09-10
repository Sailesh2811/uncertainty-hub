/**
 * MultiQubitSimulator
 * Clean drag-and-drop circuit builder for 1–3 qubits.
 * Gates are dragged from the palette or clicked to add, and dropped onto qubit wires.
 */
import { useEffect, useState, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Play, Loader2, RotateCcw, Trash2, Zap, Info } from 'lucide-react'
import ProbabilityChart from '../ProbabilityChart'
import RichMathText from '../RichMathText.jsx'
import { gateColor } from '../../lib/quantum/gates.js'
import { runLocalSimulation } from '../../lib/quantum/lessonCircuit.js'
import GuidedExperiments from './GuidedExperiments.jsx'

// ─── Gate catalog ────────────────────────────────────────────
// Colour comes from the shared catalogue, not from a private table. The table
// this replaced carried eleven hardcoded rgba values picked against the dark
// theme, so in "Quantum Clear" the tiles rendered pastel-on-pastel and their
// captions were unreadable — and X was red, which reads as danger everywhere
// else in the app. `gateColor` returns CSS variable references, so the palette
// now follows whichever theme is active and matches the beginner labs.
const tone = type => {
  const accent = gateColor(type).accent
  return { bg: 'var(--surface-soft)', border: accent, text: accent }
}

const GATE_DEFS = {
  H: {
    label: 'H',
    fullName: 'Hadamard',
    color: tone('H'),
    tip: 'Superposition: |0⟩ → (|0⟩+|1⟩)/√2',
    type: 'single',
  },
  X: {
    label: 'X',
    fullName: 'Pauli-X (NOT)',
    color: tone('X'),
    tip: 'Bit-flip: |0⟩ ↔ |1⟩',
    type: 'single',
  },
  Y: {
    label: 'Y',
    fullName: 'Pauli-Y',
    color: tone('Y'),
    tip: 'Bit+Phase flip: |0⟩→i|1⟩, |1⟩→−i|0⟩',
    type: 'single',
  },
  Z: {
    label: 'Z',
    fullName: 'Pauli-Z',
    color: tone('Z'),
    tip: 'Phase-flip: |1⟩ → −|1⟩',
    type: 'single',
  },
  S: {
    label: 'S',
    fullName: 'S Gate',
    color: tone('S'),
    tip: '90° phase: |1⟩ → i|1⟩',
    type: 'single',
  },
  T: {
    label: 'T',
    fullName: 'T Gate',
    color: tone('T'),
    tip: '45° phase: |1⟩ → e^(iπ/4)|1⟩',
    type: 'single',
  },
  CNOT: {
    label: 'CX',
    fullName: 'CNOT',
    color: tone('CX'),
    tip: 'Flip target if control=|1⟩. Drop on target wire.',
    type: 'multi',
    needsControl: true,
  },
  CZ: {
    label: 'CZ',
    fullName: 'CZ Gate',
    color: tone('CZ'),
    tip: 'Phase-flip |11⟩. Drop on target wire.',
    type: 'multi',
    needsControl: true,
  },
  SWAP: {
    label: 'SW',
    fullName: 'SWAP',
    color: tone('SWAP'),
    tip: 'Exchange two qubits. Drop on first wire.',
    type: 'multi',
    needsSecond: true,
  },
  // Without a measurement the "1000 shots" this lab asks for can never produce
  // a single count, so the whole outcome panel stayed empty no matter what you
  // built.
  MEASURE: {
    label: 'M',
    fullName: 'Measure',
    color: tone('MEASURE'),
    tip: 'Collapse this qubit to 0 or 1 and record the outcome.',
    type: 'single',
  },
}

const SHOTS = 1000

const DEFAULT_ALLOWED = ['H', 'X', 'Z', 'CNOT', 'CZ', 'SWAP', 'MEASURE']

// ─── Circuit layout constants (used for SVG connector overlay) ─
const ROW_H   = 64   // minHeight of each QubitWire
const ROW_GAP = 12   // gap between rows
const LABEL_W = 44   // qubit label column width
const DROP0_W = 24   // initial drop slot (non-dragging)
const GATE_W  = 60   // gate cell width
const SLOT_W  = 24   // subsequent drop slots
const INNER_G = 4    // gap inside the wire flex

// x-center of gate column k (from circuit-rows container left):
function gateColX(k) {
  // layout: [LABEL_W] [DROP0_W + INNER_G] [k * (GATE_W + INNER_G + SLOT_W + INNER_G)]  + GATE_W/2
  return LABEL_W + INNER_G + DROP0_W + INNER_G + k * (GATE_W + INNER_G + SLOT_W + INNER_G) + GATE_W / 2
}

// y-center of qubit row q (from circuit-rows container top):
function qubitRowY(q) {
  return q * (ROW_H + ROW_GAP) + ROW_H / 2
}

// ─── Utility ─────────────────────────────────────────────────
function formatAmplitude(amp) {
  const r = Number(amp?.real ?? 0)
  const i = Number(amp?.imag ?? 0)
  if (Math.abs(i) < 1e-8) return r.toFixed(4)
  if (Math.abs(r) < 1e-8) return `${i.toFixed(4)}i`
  return `${r.toFixed(4)} ${i >= 0 ? '+' : '−'} ${Math.abs(i).toFixed(4)}i`
}
function ampProb(amp) {
  const r = Number(amp?.real ?? 0); const i = Number(amp?.imag ?? 0)
  return r * r + i * i
}

// Find the drop slot under a viewport point (pointer-drag hit-testing). Slots
// opt in via data-mq-slot / data-mq-qubit / data-mq-slotidx.
function hitSlot(x, y) {
  const el = document.elementFromPoint(x, y)
  const slot = el && el.closest ? el.closest('[data-mq-slot]') : null
  if (!slot) return null
  return { qubit: Number(slot.dataset.mqQubit), slotIdx: Number(slot.dataset.mqSlotidx) }
}

// ─── Sub-components ──────────────────────────────────────────

/** Draggable gate tile in the palette (pointer-based: mouse + touch) */
function PaletteTile({ gateId, disabled, onGrab, onClick }) {
  const [hovered, setHovered] = useState(false)
  const def = GATE_DEFS[gateId]
  if (!def) return null

  return (
    <div
      onPointerDown={e => { if (!disabled) onGrab?.(gateId, e) }}
      onClick={() => !disabled && onClick?.(gateId)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      title={disabled ? 'Circuit full' : undefined}
      style={{
        width: 62,
        height: 64,
        borderRadius: 12,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        cursor: disabled ? 'not-allowed' : 'grab',
        userSelect: 'none',
        touchAction: 'none',
        background: def.color.bg,
        border: `2px solid ${hovered && !disabled ? def.color.text : def.color.border}`,
        color: def.color.text,
        fontWeight: 900,
        fontFamily: 'var(--font-mono)',
        fontSize: def.label.length > 2 ? 13 : 20,
        opacity: disabled ? 0.35 : 1,
        transition: 'border-color 0.15s, opacity 0.15s',
        flexShrink: 0,
        position: 'relative',
      }}
    >
      {def.label}
      <span style={{ fontSize: 9, fontFamily: 'sans-serif', fontWeight: 600, opacity: 0.7, letterSpacing: '0.02em' }}>
        {def.fullName.split(' ')[0]}
      </span>
      {hovered && !disabled && (
        <RichMathText
          as="div"
          value={def.tip}
          style={{
            position: 'absolute',
            left: 0,
            bottom: 'calc(100% + 8px)',
            width: 220,
            zIndex: 50,
            padding: '9px 11px',
            borderRadius: 10,
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            boxShadow: '0 12px 28px rgba(0,0,0,0.18)',
            color: 'var(--text-secondary)',
            fontFamily: 'var(--font-sans)',
            fontSize: 12,
            fontWeight: 500,
            lineHeight: 1.5,
            pointerEvents: 'none',
          }}
        />
      )}
    </div>
  )
}

/** A single qubit wire row with drop zones between steps */
function QubitWire({ qubitIdx, ops, activeStep, onRemoveOp, isDragActive, dragTarget }) {
  const isOver = (slotIdx) =>
    !!dragTarget && dragTarget.qubit === qubitIdx && dragTarget.slotIdx === slotIdx
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 0, position: 'relative', minHeight: ROW_H }}>
      {/* Qubit label */}
      <div style={{
        width: LABEL_W, flexShrink: 0, textAlign: 'right', paddingRight: 10,
        fontFamily: 'monospace', fontWeight: 700, fontSize: 13, color: 'var(--text-secondary)',
      }}>
        q{qubitIdx}
      </div>

      {/* Wire + gate cells */}
      <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center' }}>
        {/* Horizontal wire behind everything */}
        <div style={{
          position: 'absolute', left: 0, right: 0, top: '50%',
          height: 2, background: 'var(--border)', transform: 'translateY(-50%)',
          pointerEvents: 'none', zIndex: 0,
        }} />

        {/* Gate + drop zone flex row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: INNER_G, zIndex: 1, flexWrap: 'nowrap' }}>
          <DropSlot qubitIdx={qubitIdx} slotIdx={0} isOver={isOver(0)} isDragActive={isDragActive} />

          {ops.map((op, colIdx) => {
            const isTarget  = op.target === qubitIdx || op.target1 === qubitIdx || op.target2 === qubitIdx
            const isControl = op.control === qubitIdx
            const involved  = isTarget || isControl
            const def = involved ? GATE_DEFS[op.gate] : null
            const isActive  = colIdx === activeStep

            return (
              <div key={colIdx} style={{ display: 'flex', alignItems: 'center', gap: INNER_G }}>
                {/* Gate cell */}
                <div style={{ width: GATE_W, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                  {involved && def ? (
                    <GateButton
                      op={op}
                      qubitIdx={qubitIdx}
                      isControl={isControl}
                      isTarget={isTarget}
                      isActive={isActive}
                      def={def}
                      onRemove={() => onRemoveOp(colIdx)}
                    />
                  ) : (
                    <div style={{ width: GATE_W, height: 2, background: 'transparent' }} />
                  )}
                </div>

                <DropSlot qubitIdx={qubitIdx} slotIdx={colIdx + 1} isOver={isOver(colIdx + 1)} isDragActive={isDragActive} />
              </div>
            )
          })}
        </div>
      </div>

      {/* End cap */}
      <div style={{ width: 3, height: 28, background: 'var(--border)', borderRadius: 2, flexShrink: 0, marginLeft: 8, opacity: 0.6 }} />
    </div>
  )
}

function GateButton({ op, qubitIdx, isControl, isTarget, isActive, def, onRemove }) {
  const [hovered, setHovered] = useState(false)

  const label = isControl
    ? '●'
    : def.label

  const subLabel = !isControl && isTarget && op.control !== undefined
    ? `ctrl:q${op.control}`
    : op.target1 !== undefined && op.target2 !== undefined
      ? `↔q${qubitIdx === op.target1 ? op.target2 : op.target1}`
      : ''

  return (
    <button
      onClick={onRemove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      title="Click to remove"
      style={{
        width: 52, height: 48, borderRadius: 11,
        background: hovered ? 'var(--danger-soft)' : def.color.bg,
        border: `2px solid ${isActive ? def.color.text : hovered ? 'var(--danger-border)' : def.color.border}`,
        color: hovered ? 'var(--danger)' : def.color.text,
        fontWeight: 900, fontFamily: 'monospace',
        fontSize: isControl ? 20 : (def.label.length > 2 ? 11 : 18),
        cursor: 'pointer', transition: 'all 0.15s',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        lineHeight: 1.1,
        animation: isActive ? 'pulse-gate 0.5s ease' : 'none',
      }}
    >
      {hovered ? '×' : label}
      {!hovered && subLabel && (
        <span style={{ fontSize: 8, fontFamily: 'sans-serif', opacity: 0.7, marginTop: 1 }}>
          {subLabel}
        </span>
      )}
    </button>
  )
}

function DropSlot({ qubitIdx, slotIdx, isOver, isDragActive }) {
  return (
    <div
      data-mq-slot=""
      data-mq-qubit={qubitIdx}
      data-mq-slotidx={slotIdx}
      style={{
        width: isDragActive ? 48 : 20,
        height: 44, borderRadius: 9,
        border: `2px dashed ${isOver ? 'var(--accent)' : isDragActive ? 'rgba(var(--accent-rgb),0.35)' : 'transparent'}`,
        background: isOver ? 'rgba(var(--accent-rgb),0.12)' : isDragActive ? 'rgba(var(--accent-rgb),0.04)' : 'transparent',
        transition: 'all 0.15s',
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}
    >
      {(isOver || isDragActive) && (
        <span style={{ fontSize: 14, color: 'var(--accent)', pointerEvents: 'none' }}>+</span>
      )}
    </div>
  )
}

/** Config popup for multi-qubit gates */
function MultiGateConfig({ gateId, numQubits, targetQubit, existingQubits, onConfirm, onCancel }) {
  const def = GATE_DEFS[gateId]
  const isSWAP = gateId === 'SWAP'
  const otherQubits = Array.from({ length: numQubits }, (_, i) => i).filter(i => !existingQubits.includes(i))
  const [selectedQ, setSelectedQ] = useState(otherQubits[0] ?? null)
  const rootRef = useRef(null)

  // This panel used to be `position: absolute; top: 100%` on the qubit row,
  // which put it inside an `overflow: auto` panel and hung its Add button
  // ~46px past the clip edge — invisible on open, with no scroll-into-view, so
  // no controlled gate could be added without discovering a nested scrollbar.
  // It also covered the very wire it was asking about. It is now a block in
  // normal flow below the circuit, and it brings itself into view.
  useEffect(() => {
    rootRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [])

  if (!def) return null

  return (
    <div ref={rootRef} style={{
      marginTop: 12,
      padding: '14px 16px', borderRadius: 14, background: 'var(--surface-muted)',
      border: `1.5px solid ${def.color.border}`, boxShadow: '0 8px 32px rgba(0,0,0,0.16)',
    }}>
      <p style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 700, color: def.color.text }}>
        {def.fullName} on q{targetQubit} — {isSWAP ? 'pick the second qubit to swap' : 'pick the control qubit'}
      </p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {Array.from({ length: numQubits }, (_, i) => {
          const isDisabled = existingQubits.includes(i)
          return (
            <button key={i} disabled={isDisabled} onClick={() => setSelectedQ(i)} style={{
              width: 38, height: 38, borderRadius: 9, fontWeight: 700, fontSize: 13, fontFamily: 'monospace',
              border: `1.5px solid ${selectedQ === i ? def.color.border : 'var(--border)'}`,
              background: selectedQ === i ? def.color.bg : 'var(--surface-soft)',
              color: selectedQ === i ? def.color.text : 'var(--text-muted)',
              cursor: isDisabled ? 'not-allowed' : 'pointer', opacity: isDisabled ? 0.3 : 1,
            }}>
              q{i}
            </button>
          )
        })}
      </div>
      {otherQubits.length === 0 && (
        <p style={{ fontSize: 12, color: 'var(--danger)', margin: '8px 0 0' }}>
          Need at least 2 qubits. Increase qubit count.
        </p>
      )}
      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button
          disabled={selectedQ === null || otherQubits.length === 0}
          onClick={() => onConfirm(selectedQ)}
          style={{
            padding: '6px 14px', borderRadius: 9, fontWeight: 700, fontSize: 12, cursor: 'pointer',
            background: def.color.bg, border: `1.5px solid ${def.color.border}`, color: def.color.text,
          }}
        >
          Add ✓
        </button>
        <button onClick={onCancel} style={{
          padding: '6px 12px', borderRadius: 9, fontSize: 12, cursor: 'pointer',
          background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-muted)',
        }}>
          Cancel
        </button>
      </div>
    </div>
  )
}

/** SVG overlay that draws connection lines for multi-qubit gates */
function ConnectorOverlay({ ops, numQubits }) {
  const totalH = numQubits * ROW_H + Math.max(numQubits - 1, 0) * ROW_GAP

  const lines = ops.flatMap((op, colIdx) => {
    const def = GATE_DEFS[op.gate]
    if (!def || def.type !== 'multi') return []

    const x = gateColX(colIdx)
    const result = []

    if (op.gate === 'SWAP' && op.target1 !== undefined && op.target2 !== undefined) {
      const y1 = qubitRowY(op.target1)
      const y2 = qubitRowY(op.target2)
      result.push({ key: `${colIdx}-swap`, x, y1: y1 + 24, y2: y2 - 24, color: def.color.border })
    } else if ((op.gate === 'CNOT' || op.gate === 'CZ') && op.control !== undefined && op.target !== undefined) {
      const yC = qubitRowY(op.control)
      const yT = qubitRowY(op.target)
      const top    = Math.min(yC, yT) + 24
      const bottom = Math.max(yC, yT) - 24
      if (bottom > top) {
        result.push({ key: `${colIdx}-ctrl`, x, y1: top, y2: bottom, color: def.color.border })
      }
    }
    return result
  })

  if (lines.length === 0) return null

  return (
    <svg
      style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: totalH, pointerEvents: 'none', overflow: 'visible', zIndex: 2 }}
    >
      {lines.map(({ key, x, y1, y2, color }) => (
        <line key={key} x1={x} y1={y1} x2={x} y2={y2} stroke={color} strokeWidth={2.5} strokeDasharray="4 3" />
      ))}
    </svg>
  )
}

// ─── Main component ──────────────────────────────────────────
export default function MultiQubitSimulator({ simulation, lesson }) {
  const allowedGates = simulation?.allowed_gates || DEFAULT_ALLOWED
  const MAX_GATES = 12

  const [numQubits, setNumQubits] = useState(2)
  const [ops, setOps] = useState([])
  const [isDragActive, setIsDragActive] = useState(false)
  const [drag, setDrag] = useState(null) // { gateId, x, y, target } while pointer-dragging
  const [pendingDrop, setPendingDrop] = useState(null)
  const suppressClickRef = useRef(false)

  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [ran, setRan] = useState(false)
  const [activeStep, setActiveStep] = useState(null)
  const [isAnimating, setIsAnimating] = useState(false)

  const configRef = useRef(null)

  function addSingleGateOp(gateId, qubitIdx, slotIdx) {
    if (ops.length >= MAX_GATES) return
    const op = { gate: gateId, target: qubitIdx }
    insertOpAtSlot(op, slotIdx)
  }

  function addMultiGateOp(gateId, targetQubitIdx, controlOrSecondQ, slotIdx) {
    if (ops.length >= MAX_GATES) return
    let op
    if (gateId === 'SWAP') {
      op = { gate: 'SWAP', target1: Math.min(targetQubitIdx, controlOrSecondQ), target2: Math.max(targetQubitIdx, controlOrSecondQ) }
    } else {
      op = { gate: gateId, control: controlOrSecondQ, target: targetQubitIdx }
    }
    insertOpAtSlot(op, slotIdx)
  }

  function insertOpAtSlot(op, slotIdx) {
    setOps(prev => {
      const next = [...prev]
      if (slotIdx >= next.length) next.push(op)
      else next.splice(slotIdx, 0, op)
      return next
    })
    resetResult()
  }

  function removeOp(colIdx) {
    setOps(prev => prev.filter((_, i) => i !== colIdx))
    resetResult()
  }

  function clearAll() { setOps([]); resetResult() }

  function handleQubitCountChange(n) {
    setNumQubits(n)
    setOps(prev => prev.filter(op => {
      const indices = [op.target, op.control, op.target1, op.target2].filter(v => v !== undefined)
      return indices.every(i => i < n)
    }))
    resetResult()
  }

  function handleWireDrop(gateId, qubitIdx, slotIdx) {
    const def = GATE_DEFS[gateId]
    if (!def) return
    if (def.type === 'single') {
      addSingleGateOp(gateId, qubitIdx, slotIdx)
    } else {
      setPendingDrop({ gateId, qubitIdx, slotIdx })
    }
    setIsDragActive(false)
  }

  // Pointer-based drag (mouse + touch). Arms on pointerdown; only becomes a real
  // drag once the pointer moves past a small threshold, so a plain tap still
  // fires the tile's onClick (click-to-add). Works where HTML5 DnD can't (touch).
  function startGrab(gateId, e) {
    if (ops.length >= MAX_GATES) return
    const startX = e.clientX
    const startY = e.clientY
    let armed = false

    const move = ev => {
      if (!armed) {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < 6) return
        armed = true
        setIsDragActive(true)
      }
      setDrag({ gateId, x: ev.clientX, y: ev.clientY, target: hitSlot(ev.clientX, ev.clientY) })
    }
    const up = ev => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      if (armed) {
        const t = hitSlot(ev.clientX, ev.clientY)
        suppressClickRef.current = true // swallow the trailing click so we don't also add to q0
        setTimeout(() => { suppressClickRef.current = false }, 0)
        if (t) handleWireDrop(gateId, t.qubit, t.slotIdx)
      }
      setDrag(null)
      setIsDragActive(false)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  function handlePaletteClick(gateId) {
    if (suppressClickRef.current) return // a drag just completed
    const def = GATE_DEFS[gateId]
    if (!def || ops.length >= MAX_GATES) return
    if (def.type === 'single') {
      addSingleGateOp(gateId, 0, ops.length)
    } else {
      // Target the second wire and let q0 be the control, so a click builds
      // the circuit the lesson describes (H on q0, then CNOT q0→q1) rather
      // than its mirror image. Dropping onto a wire still targets that wire.
      if (numQubits < 2) return
      setPendingDrop({ gateId, qubitIdx: 1, slotIdx: ops.length })
    }
  }

  function resetResult() {
    setResult(null); setRan(false); setError(null)
    setActiveStep(null); setIsAnimating(false)
  }

  // Runs in the browser. This used to POST to /api/simulate/custom while every
  // beginner lab ran locally, so the first lesson of the track died without the
  // API and gained nothing for the round trip — every gate here has a local
  // matrix. `minQubits` carries the register width the reader selected, which
  // was never sent at all: a 2-qubit register with one gate on q0 came back
  // labelled |0>/|1> instead of |00>/|10>.
  function runSim() {
    if (ops.length === 0 || loading || isAnimating) return
    setLoading(true); setRan(false); setResult(null); setError(null)
    setActiveStep(null); setIsAnimating(false)

    const data = runLocalSimulation(ops, { shots: SHOTS, minQubits: numQubits })
    setLoading(false)

    if (!data) {
      setError('This circuit cannot be simulated.')
      return
    }

    setIsAnimating(true)
    let step = 0
    setActiveStep(0)
    const timer = setInterval(() => {
      step++
      if (step >= ops.length) {
        clearInterval(timer)
        setActiveStep(null); setIsAnimating(false)
        setResult(data); setRan(true)
      } else setActiveStep(step)
    }, 460)
  }

  const hasMeasurement = ops.some(op => op.gate === 'MEASURE')
  const simResult      = result?.result
  // With a measurement in the circuit, `amplitudes` is one collapsed shot —
  // showing that under the heading "Resulting Amplitudes" reads as though the
  // circuit deterministically produced a basis state. The superposition the
  // measurement acted on is the interesting one.
  const preMeasurement = simResult?.pre_measurement_state?.amplitudes
  const amplitudes     = preMeasurement || simResult?.amplitudes || {}
  const probabilities  = simResult?.probabilities || {}
  const counts         = simResult?.counts        || {}
  const isRunDisabled  = loading || isAnimating || ops.length === 0
  const initLabel      = numQubits === 1 ? '|0⟩' : numQubits === 2 ? '|00⟩' : '|000⟩'
  const singleGates    = allowedGates.filter(g => GATE_DEFS[g]?.type === 'single')
  const multiGates     = allowedGates.filter(g => GATE_DEFS[g]?.type === 'multi')
  const circuitRowsH   = numQubits * ROW_H + Math.max(numQubits - 1, 0) * ROW_GAP

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <style>{`
        @keyframes pulse-gate { 0%{transform:scale(1)} 50%{transform:scale(1.12)} 100%{transform:scale(1)} }
        @keyframes fadeIn { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }
      `}</style>

      {/* ── Header ── */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <p className="section-eyebrow">Interactive Circuit Builder</p>
          <h3 className="section-title">Multi-Qubit Simulator</h3>
          <p style={{ margin: '6px 0 0', fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
            Click or drag gates onto qubit wires to build your circuit, then run the simulation.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {ran && (
            <button onClick={resetResult} style={btnSecondary}>
              <RotateCcw size={13} /> Reset
            </button>
          )}
          <button
            onClick={runSim}
            disabled={isRunDisabled}
            style={{ ...btnPrimary, opacity: isRunDisabled ? 0.6 : 1, cursor: isRunDisabled ? 'not-allowed' : 'pointer' }}
          >
            {loading || isAnimating ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
            {loading ? 'Fetching…' : isAnimating ? 'Simulating…' : ran ? 'Run again' : 'Run simulation'}
          </button>
        </div>
      </div>

      {/* ── Qubit count ── */}
      <div className="soft-panel" style={{ padding: '16px 20px' }}>
        <p style={labelStyle}>Number of qubits</p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          {[1, 2, 3].map(n => (
            <button
              key={n}
              onClick={() => handleQubitCountChange(n)}
              style={{
                padding: '8px 20px', borderRadius: 11, fontWeight: 700, fontSize: 14,
                border: `1.5px solid ${numQubits === n ? 'var(--accent)' : 'var(--border)'}`,
                background: numQubits === n ? 'var(--accent)' : 'var(--surface-soft)',
                color: numQubits === n ? 'var(--text-inverse)' : 'var(--text-secondary)',
                cursor: 'pointer', transition: 'all 0.15s',
              }}
            >
              {n} qubit{n > 1 ? 's' : ''}
              <span style={{ fontSize: 11, fontWeight: 500, opacity: 0.7, marginLeft: 6 }}>
                ({Math.pow(2, n)} states)
              </span>
            </button>
          ))}
          <span style={{ fontSize: 13, color: 'var(--text-muted)', marginLeft: 4 }}>
            Start: <strong style={{ fontFamily: 'monospace', color: 'var(--text-secondary)' }}>{initLabel}</strong>
          </span>
        </div>
      </div>

      <GuidedExperiments
        experiments={lesson?.guided_experiments}
        footnote="Build the circuit, then run it and read the register the gates actually produced."
      />

      {/* ── Gate palette ── */}
      <div className="soft-panel" style={{ padding: '16px 20px' }}>
        {singleGates.length > 0 && (
          <>
            <p style={labelStyle}>Single-qubit gates — click to add to q0, or drag onto a wire</p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: multiGates.length > 0 ? 14 : 0 }}>
              {singleGates.map(g => (
                <PaletteTile
                  key={g}
                  gateId={g}
                  disabled={ops.length >= MAX_GATES}
                  onGrab={startGrab}
                  onClick={handlePaletteClick}
                />
              ))}
            </div>
          </>
        )}

        {multiGates.length > 0 && numQubits >= 2 && (
          <>
            <p style={labelStyle}>Multi-qubit gates — drag onto target wire, or click to add</p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {multiGates.map(g => (
                <PaletteTile
                  key={g}
                  gateId={g}
                  disabled={ops.length >= MAX_GATES || numQubits < 2}
                  onGrab={startGrab}
                  onClick={handlePaletteClick}
                />
              ))}
            </div>
            <p style={{ margin: '10px 0 0', fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.6 }}>
              <Info size={11} style={{ display: 'inline', marginRight: 4, verticalAlign: 'middle' }} />
              Multi-qubit gates prompt you to pick the second qubit after adding.
            </p>
          </>
        )}

        {multiGates.length > 0 && numQubits < 2 && (
          <p style={{ margin: '10px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
            Enable 2 or 3 qubits to use multi-qubit gates.
          </p>
        )}
      </div>

      {/* ── Circuit wires ── */}
      <div className="soft-panel" style={{ padding: '18px 20px', overflow: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <p style={labelStyle}>Circuit</p>
            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-muted)' }}>
              <Zap size={11} style={{ display: 'inline', marginRight: 4, verticalAlign: 'middle' }} />
              Drag gates here · Click a gate to remove it
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{
              fontSize: 11.5, fontWeight: 600, padding: '3px 10px', borderRadius: 99,
              background: ops.length >= MAX_GATES ? 'var(--accent)' : 'var(--surface-muted)',
              color: ops.length >= MAX_GATES ? 'var(--text-inverse)' : 'var(--text-muted)',
              border: '1px solid var(--border)',
            }}>
              {ops.length} / {MAX_GATES}
            </span>
            {ops.length > 0 && (
              <button onClick={clearAll} style={{ ...btnSecondary, fontSize: 12, padding: '5px 12px', color: 'var(--danger)', borderColor: 'var(--danger-border)' }}>
                <Trash2 size={12} /> Clear
              </button>
            )}
          </div>
        </div>

        {/* Wire rows with SVG connector overlay */}
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: ROW_GAP, minWidth: 320, minHeight: circuitRowsH }}>
          <ConnectorOverlay ops={ops} numQubits={numQubits} />

          {Array.from({ length: numQubits }, (_, qi) => (
            <div key={qi} style={{ position: 'relative' }}>
              <QubitWire
                qubitIdx={qi}
                ops={ops}
                activeStep={activeStep}
                onRemoveOp={removeOp}
                isDragActive={isDragActive}
                dragTarget={drag?.target}
              />
            </div>
          ))}
        </div>

        {pendingDrop && (
          <div ref={configRef}>
            <MultiGateConfig
              key={`${pendingDrop.gateId}-${pendingDrop.qubitIdx}-${pendingDrop.slotIdx}`}
              gateId={pendingDrop.gateId}
              numQubits={numQubits}
              targetQubit={pendingDrop.qubitIdx}
              existingQubits={[pendingDrop.qubitIdx]}
              onConfirm={(secondQ) => {
                addMultiGateOp(pendingDrop.gateId, pendingDrop.qubitIdx, secondQ, pendingDrop.slotIdx)
                setPendingDrop(null)
              }}
              onCancel={() => setPendingDrop(null)}
            />
          </div>
        )}

        {ops.length === 0 && (
          <div style={{
            marginTop: 20, padding: '22px 0', textAlign: 'center',
            color: 'var(--text-muted)', fontSize: 13,
            borderRadius: 12, border: '2px dashed var(--border)', animation: 'fadeIn 0.3s ease',
          }}>
            ↑ Drag a gate from the palette and drop it onto a qubit wire, or click a gate to add it to q0
          </div>
        )}
      </div>

      {/* ── Try this ── */}
      {simulation?.try_this && ops.length === 0 && (
        <div style={{
          padding: '14px 18px', borderRadius: 16,
          background: 'rgba(var(--accent-rgb),0.06)', border: '1px solid rgba(var(--accent-rgb),0.2)',
          animation: 'fadeIn 0.3s ease',
        }}>
          <p style={{ margin: '0 0 8px', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--accent)' }}>
            Try these circuits
          </p>
          <ul style={{ margin: 0, padding: '0 0 0 16px', display: 'flex', flexDirection: 'column', gap: 4 }}>
            {simulation.try_this.map((tip, i) => (
              <RichMathText as="li" key={i} value={tip} style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }} />
            ))}
          </ul>
        </div>
      )}

      {/* ── Error ── */}
      {error && (
        <div style={{ padding: '12px 16px', borderRadius: 12, fontSize: 13, lineHeight: 1.6, background: 'var(--danger-soft)', border: '1px solid var(--danger-border)', color: 'var(--danger)' }}>
          {error}
        </div>
      )}

      {/* ── Results ── */}
      {ran && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, animation: 'fadeIn 0.35s ease' }}>
          {Object.keys(amplitudes).length > 0 && (
            <div className="soft-panel" style={{ padding: '18px 20px' }}>
              <p style={labelStyle}>{preMeasurement ? 'State before measurement' : 'State vector'}</p>
              <h3 style={{ margin: '0 0 14px', fontSize: 17, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                {preMeasurement ? 'Amplitudes the measurement acted on' : 'Resulting Amplitudes'}
              </h3>
              <div className="section-grid" data-columns="2">
                {Object.entries(amplitudes)
                  .sort(([a], [b]) => a.localeCompare(b))
                  .map(([state, amp]) => (
                    <div key={state} className="value-card" style={{ padding: '12px 16px' }}>
                      <span className="value-label" style={{ fontSize: 11.5, marginBottom: 6 }}>|{state}⟩</span>
                      <p style={{ margin: 0, fontSize: 14, fontWeight: 700, fontFamily: 'monospace', color: 'var(--text-primary)' }}>
                        {formatAmplitude(amp)}
                      </p>
                      <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
                        P = {(ampProb(amp) * 100).toFixed(1)}%
                      </p>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {Object.keys(probabilities).length > 0 && (
            <div className="soft-panel" style={{ padding: '18px 20px' }}>
              <p style={labelStyle}>Measurement</p>
              <h3 style={{ margin: '0 0 14px', fontSize: 17, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                Probability Distribution
              </h3>
              <ProbabilityChart probabilities={probabilities} counts={counts} shots={hasMeasurement ? SHOTS : 0} />
            </div>
          )}
        </div>
      )}

      {/* ── Floating drag ghost (follows the pointer; mouse + touch) ── */}
      {drag && GATE_DEFS[drag.gateId] && createPortal(
        <div
          style={{
            position: 'fixed', left: drag.x, top: drag.y, transform: 'translate(-50%, -50%)',
            zIndex: 999, pointerEvents: 'none',
            width: 48, height: 48, borderRadius: 11,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'monospace', fontWeight: 900,
            fontSize: GATE_DEFS[drag.gateId].label.length > 2 ? 13 : 18,
            background: GATE_DEFS[drag.gateId].color.bg,
            border: `2px solid ${GATE_DEFS[drag.gateId].color.border}`,
            color: GATE_DEFS[drag.gateId].color.text,
            opacity: 0.92, boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
          }}
        >
          {GATE_DEFS[drag.gateId].label}
        </div>,
        document.body,
      )}
    </div>
  )
}

// ─── Shared micro-styles ─────────────────────────────────────
const labelStyle = {
  margin: '0 0 10px', fontSize: 10.5, fontWeight: 700,
  textTransform: 'uppercase', letterSpacing: '0.14em', color: 'var(--text-muted)',
}

const btnPrimary = {
  display: 'flex', alignItems: 'center', gap: 6,
  padding: '9px 18px', borderRadius: 11,
  background: 'var(--accent)', border: '1px solid var(--accent)',
  color: 'var(--text-inverse)', fontSize: 13, fontWeight: 700,
  transition: 'all 0.16s', cursor: 'pointer',
}

const btnSecondary = {
  display: 'flex', alignItems: 'center', gap: 5,
  padding: '7px 14px', borderRadius: 10,
  background: 'var(--surface-soft)', border: '1px solid var(--border)',
  color: 'var(--text-secondary)', fontSize: 13, cursor: 'pointer',
  transition: 'all 0.15s',
}
