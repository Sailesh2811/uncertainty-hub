import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { X, Sparkle } from 'lucide-react'
import { GATE_DEFS, gateColor } from '../../lib/quantum/gates.js'
import { gateSpan, gateWires, columnCount } from '../../lib/quantum/circuitModel.js'
import { subscribe, getSnapshot, registerDrop, armDrag, consumeClickSuppression } from './dragBus.js'

// Given the active drag descriptor and a hovered wire, return the list of wires
// the gate would occupy if dropped there (mirrors makeGate / moveGate anchoring).
// Used to preview a multi-qubit drop across every wire it will touch.
function previewWires(active, row, numQubits) {
  if (!active) return [row]
  if (active.kind === 'new') {
    const size = active.size
    let top = row - (size - 1)
    top = Math.max(0, Math.min(top, numQubits - size))
    return Array.from({ length: size }, (_, i) => top + i)
  }
  // move: shift the whole shape so the grabbed wire lands on `row`, then clamp.
  const wires = gateWires(active.gate)
  let shifted = wires.map(w => w + (row - active.grabRow))
  const lo = Math.min(...shifted)
  const hi = Math.max(...shifted)
  if (lo < 0) shifted = shifted.map(w => w - lo)
  else if (hi > numQubits - 1) shifted = shifted.map(w => w - (hi - (numQubits - 1)))
  return shifted
}

// Layout constants — a ruled score, roomy enough that a gate never collides
// with its neighbour or its angle caption.
const ROW_H = 56
const COL_W = 56
// Wide enough for "q7" + the |0>/|+> init button and nothing more; the old
// 112px left a ~30px dead strip on every circuit.
const GUTTER = 96
// Top pad clears the step ruler *and* the remove control that hangs above a
// gate sitting on wire 0.
const PAD = 32
const NODE = 38
const RIGHT_PAD = 12

const rowY = r => PAD + r * ROW_H + ROW_H / 2
const colX = c => GUTTER + c * COL_W + COL_W / 2

// A single rendered node inside a gate (target box, control dot, swap ×, etc.)
// Keyboard-focusable so a mouse/touch is not the only way to select, move, or
// remove a gate: arrows nudge it a wire/column at a time, Delete removes it,
// Enter/Space opens the inspector — mirroring what pointer drag + the × button do.
function GateNode({ gate, row, selected, onSelect, onMove, onDelete, outcome }) {
  const def = GATE_DEFS[gate.type]
  const accent = gateColor(gate.type).accent
  const isControl = (gate.controls || []).includes(row)
  const isTarget = (gate.targets || []).includes(row)
  const sel = selected ? ' is-selected' : ''
  const role = isControl ? 'control' : 'target'
  const label = `${def.label} ${role} on qubit ${row}, step ${gate.column + 1}`

  const common = {
    role: 'button',
    tabIndex: 0,
    'aria-label': label,
    'aria-pressed': selected,
    onClick: e => {
      e.stopPropagation()
      if (consumeClickSuppression()) return // a drag just ended — don't also select
      onSelect(gate.id)
    },
    // Pointer-based grab (mouse + touch). A tap selects; a drag past the
    // threshold moves the gate. touchAction:none stops the page scrolling.
    onPointerDown: e => {
      e.stopPropagation()
      armDrag({ kind: 'move', gate, grabRow: row, glyph: def.glyph, accent }, e)
    },
    onKeyDown: e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        onSelect(gate.id)
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        onDelete(gate.id)
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        onMove(gate.id, row - 1, gate.column, row)
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        onMove(gate.id, row + 1, gate.column, row)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        onMove(gate.id, row, gate.column - 1, row)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        onMove(gate.id, row, gate.column + 1, row)
      }
    },
    style: { pointerEvents: 'auto', '--_g': accent },
  }

  // Control wire, and CZ's target, are both the same solid dot.
  if (isControl || (isTarget && gate.type === 'CZ')) {
    return <div {...common} className={`cs-dot${sel}`} />
  }

  if (isTarget && (gate.type === 'CX' || gate.type === 'CCX')) {
    return <div {...common} className={`cs-crosshair${sel}`} />
  }

  if (isTarget && gate.type === 'SWAP') {
    return (
      <div
        {...common}
        className={`cs-node${sel}`}
        style={{ ...common.style, width: 26, height: 26, background: 'transparent', border: 'none', fontSize: 20 }}
      >
        ×
      </div>
    )
  }

  // Single-qubit, rotation, CY, MEASURE → a labelled box carrying its symbol.
  const angle = def.param ? `${Math.round((gate.params?.[0] / Math.PI) * 100) / 100}π` : null
  return (
    <div
      {...common}
      className={`cs-node${sel}`}
      style={{ ...common.style, position: 'relative', width: NODE, height: NODE, fontSize: def.glyph.length > 1 ? 12 : 15 }}
    >
      {def.glyph}
      {angle && <span className="cs-angle">{angle}</span>}
      {gate.type === 'MEASURE' && outcome != null && (
        <span className="cs-angle" title={`Sampled outcome — ${Math.round(outcome.probability * 100)}% chance`}>
          → {outcome.outcome}
        </span>
      )}
    </div>
  )
}

export default function CircuitCanvas({
  circuit,
  sim,
  selectedId,
  onSelect,
  onDropNewGate,
  onMoveGate,
  onCycleInit,
  onDeleteGate,
  onQuickStart,
}) {
  const { numQubits } = circuit
  const measurementById = new Map((sim?.measurements || []).map(m => [m.id, m]))

  // Shared pointer-drag state (works for mouse + touch). { active, x, y, target }
  const drag = useSyncExternalStore(subscribe, getSnapshot)

  // The step grid is drawn to fill whatever width the composer column has,
  // rather than to a fixed count. A fixed count either overflowed into a
  // horizontal scrollbar on a two-gate circuit or left a band of unusable
  // canvas on a wide one; here the empty drop columns are exactly the ones
  // that fit, and the scrollbar only appears once the circuit is genuinely
  // deeper than the panel.
  const scrollRef = useRef(null)
  const [availW, setAvailW] = useState(0)

  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setAvailW(entry.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const fitCols = availW
    ? Math.max(4, Math.floor((availW - GUTTER - RIGHT_PAD) / COL_W))
    : 8
  const cols = Math.max(columnCount(circuit, 4), fitCols)
  const lastCol = circuit.gates.reduce((m, g) => Math.max(m, g.column), -1)

  const width = GUTTER + cols * COL_W + RIGHT_PAD
  const height = PAD * 2 + numQubits * ROW_H

  // Tell the drag bus how a completed drop should mutate the circuit.
  useEffect(() => {
    registerDrop((active, target) => {
      if (active.kind === 'new') onDropNewGate(active.type, target.row, target.col)
      else if (active.kind === 'move') onMoveGate(active.gate.id, target.row, target.col, active.grabRow)
    })
    return () => registerDrop(null)
  }, [onDropNewGate, onMoveGate])

  // Preview: which (col, wires) the current drag would occupy if dropped now.
  const previewCol = drag.active && drag.target ? drag.target.col : null
  const previewSet =
    drag.active && drag.target
      ? new Set(previewWires(drag.active, drag.target.row, numQubits))
      : null

  return (
    <div className="cs-canvas-scroll" ref={scrollRef}>
      <div
        className="relative cs-canvas-stage"
        style={{ '--cs-canvas-min': `${width}px`, height }}
        onClick={() => onSelect(null)}
      >
        {/* ── Qubit wires ── */}
        {Array.from({ length: numQubits }).map((_, r) => (
          <div
            key={`wire-${r}`}
            className="absolute"
            style={{ left: GUTTER - 12, right: 8, top: rowY(r), height: 1, background: 'var(--cs-hair-strong)' }}
          />
        ))}

        {/* ── Left gutter: wire index + initial state ── */}
        {Array.from({ length: numQubits }).map((_, r) => (
          <div
            key={`gutter-${r}`}
            className="absolute flex items-center gap-2"
            style={{ left: 10, top: rowY(r) - 14, width: GUTTER - 22, height: 28 }}
          >
            <span className="cs-wire-label" style={{ width: 18 }}>q{r}</span>
            <button
              className="cs-init"
              onClick={e => { e.stopPropagation(); onCycleInit(r) }}
              title="Click to cycle the initial state of this qubit"
            >
              {circuit.inits[r]}
            </button>
          </div>
        ))}

        {/* ── Drop-target cell grid (with multi-wire drop preview) ──
            These are hit-tested by the pointer-drag bus via elementFromPoint,
            so they carry data-drop-* attributes. While a drag is active they are
            raised above the gates so hit-testing lands on the cell, not a gate. */}
        {Array.from({ length: numQubits }).map((_, r) =>
          Array.from({ length: cols }).map((__, col) => {
            const isHover = previewCol === col && previewSet && previewSet.has(r)
            return (
              <div
                key={`cell-${r}-${col}`}
                data-drop-cell=""
                data-drop-row={r}
                data-drop-col={col}
                aria-hidden="true"
                className="absolute transition-colors"
                style={{
                  left: colX(col) - COL_W / 2 + 3,
                  top: rowY(r) - ROW_H / 2 + 3,
                  width: COL_W - 6,
                  height: ROW_H - 6,
                  borderRadius: 4,
                  background: isHover ? 'color-mix(in srgb, var(--accent) 12%, transparent)' : 'transparent',
                  outline: isHover ? '1px dashed var(--accent)' : 'none',
                  zIndex: drag.active ? 30 : undefined,
                }}
              />
            )
          }),
        )}

        {/* ── Step ruler. Columns past the last gate are free space to drop
              into, not steps of the circuit — numbering them at full strength
              made a 2-gate circuit look 14 steps deep. ── */}
        {Array.from({ length: cols }).map((_, col) => (
          <span
            key={`col-${col}`}
            className={`cs-step-label absolute${col > lastCol ? ' is-empty' : ''}`}
            style={{ left: colX(col) - 14, top: 5, width: 28, textAlign: 'center' }}
          >
            {col + 1}
          </span>
        ))}

        {/* ── Empty state ── */}
        {circuit.gates.length === 0 && (
          <div
            className="absolute flex flex-col items-center justify-center cs-canvas-empty"
            style={{ left: GUTTER, right: 8, top: PAD, bottom: PAD, pointerEvents: 'none' }}
          >
            <p style={{ margin: 0 }}>Drag a gate from the palette onto a wire to begin.</p>
            {onQuickStart && (
              <button
                className="cs-btn"
                style={{ pointerEvents: 'auto', marginTop: 10 }}
                onClick={e => { e.stopPropagation(); onQuickStart() }}
              >
                <Sparkle size={13} /> Build me a Bell state
              </button>
            )}
          </div>
        )}

        {/* ── Gates ── */}
        {circuit.gates.map(gate => {
          const span = gateSpan(gate)
          const wires = gateWires(gate)
          const min = span.min
          const cx = colX(gate.column)
          const selected = gate.id === selectedId
          const accent = gateColor(gate.type).accent
          const containerTop = rowY(min) - ROW_H / 2
          const containerHeight = (span.max - min) * ROW_H + ROW_H

          return (
            <div
              key={gate.id}
              className="absolute cs-gate-wrap"
              style={{ left: cx - COL_W / 2, top: containerTop, width: COL_W, height: containerHeight, pointerEvents: 'none', zIndex: selected ? 8 : 6 }}
            >
              {/* Connector line across the reserved span */}
              {span.max > min && (
                <div
                  className="absolute"
                  style={{
                    left: COL_W / 2 - 0.5,
                    top: ROW_H / 2,
                    width: 1.5,
                    height: (span.max - min) * ROW_H,
                    background: accent,
                  }}
                />
              )}

              {/* Nodes on each touched wire */}
              {wires.map(r => (
                <div
                  key={`${gate.id}-${r}`}
                  className="absolute flex items-center justify-center"
                  style={{ left: 0, top: (r - min) * ROW_H, width: COL_W, height: ROW_H }}
                >
                  <GateNode
                    gate={gate}
                    row={r}
                    selected={selected}
                    onSelect={onSelect}
                    onMove={onMoveGate}
                    onDelete={onDeleteGate}
                    outcome={measurementById.get(gate.id)}
                  />
                </div>
              ))}

              {/* Delete affordance (hover or selected) */}
              <button
                onClick={e => { e.stopPropagation(); onDeleteGate(gate.id) }}
                className={`cs-gate-remove${selected ? ' is-shown' : ''}`}
                style={{ pointerEvents: 'auto', zIndex: 10 }}
                title="Remove gate (Del)"
              >
                <X size={11} strokeWidth={2.5} />
              </button>
            </div>
          )
        })}
      </div>

      {/* ── Floating drag ghost (follows the pointer; mouse + touch) ── */}
      {drag.active && createPortal(
        <div
          className="pointer-events-none fixed z-[999]"
          style={{ left: drag.x, top: drag.y, transform: 'translate(-50%, -50%)' }}
        >
          <div
            className="cs-node"
            style={{
              '--_g': drag.active.accent || 'var(--accent-strong)',
              width: NODE,
              height: NODE,
              opacity: 0.9,
              fontSize: (drag.active.glyph || '').length > 1 ? 12 : 15,
            }}
          >
            {drag.active.glyph}
          </div>
        </div>,
        document.body,
      )}
    </div>
  )
}
