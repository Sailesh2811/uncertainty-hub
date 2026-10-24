import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { GATE_DEFS, gateColor } from '../../lib/quantum/gates.js'
import {
  gateSpan, gateWires, columnCount, conditionClauses, describeCondition, gatesInRect,
} from '../../lib/quantum/circuitModel.js'
import { subscribe, getSnapshot, registerDrop, armDrag, consumeClickSuppression } from './dragBus.js'

// Given the active drag descriptor and a hovered wire, return the list of wires
// the gate would occupy if dropped there (mirrors makeGate / moveGate anchoring).
// Used to preview a multi-qubit drop across every wire it will touch.
function previewWires(active, row, numQubits) {
  if (!active) return [row]
  // Re-pointing a control touches exactly the wire under the pointer.
  if (active.kind === 'rewire') return [row]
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

// Band reserved below the qubit wires for the classical register, drawn only
// when the circuit has something to put on it.
const CLASSICAL_H = 44

const rowY = r => PAD + r * ROW_H + ROW_H / 2
const colX = c => GUTTER + c * COL_W + COL_W / 2

// A single rendered node inside a gate (target box, control dot, swap ×, etc.)
// Keyboard-focusable so a mouse/touch is not the only way to select, move, or
// remove a gate: arrows nudge it a wire/column at a time, Delete removes it,
// Enter/Space opens the inspector — mirroring what pointer drag + the × button do.
function GateNode({ gate, row, selected, onSelect, onMove, onDelete, outcome, idle }) {
  const def = GATE_DEFS[gate.type]
  const accent = gateColor(gate.type).accent
  const isControl = (gate.controls || []).includes(row)
  const controlIndex = isControl ? gate.controls.indexOf(row) : -1
  const isTarget = (gate.targets || []).includes(row)
  const sel = `${selected ? ' is-selected' : ''}${idle ? ' is-idle' : ''}`
  const role = isControl ? 'control' : 'target'
  const label = `${def.label} ${role} on qubit ${row}, step ${gate.column + 1}` +
    (isControl ? ', drag to re-point it at another wire' : '') +
    (idle ? ', did not run on this shot' : '')

  const common = {
    role: 'button',
    tabIndex: 0,
    'aria-label': label,
    'aria-pressed': selected,
    onClick: e => {
      e.stopPropagation()
      if (consumeClickSuppression()) return // a drag just ended — don't also select
      // Shift, Ctrl or Cmd adds the gate to (or takes it out of) the selection.
      onSelect(gate.id, { additive: e.shiftKey || e.ctrlKey || e.metaKey })
    },
    // Double-click / double-tap removes the gate. Faster than click-then-Del,
    // and the touch equivalent of Delete for readers on tablets. The onClick
    // above still fires for the first click of the pair (selecting the gate);
    // the double handler runs after and removes it. If the drag interceptor
    // consumed the click, we also skip here so a released drag never deletes.
    onDoubleClick: e => {
      e.stopPropagation()
      if (consumeClickSuppression()) return
      onDelete(gate.id)
    },
    // Pointer-based grab (mouse + touch). A tap selects; a drag past the
    // threshold moves the gate. touchAction:none stops the page scrolling.
    // Dragging a control re-points that one wire; dragging a target moves the
    // whole gate. That split is what lets a drag build a non-adjacent CX at
    // all, and it keeps the common gesture — grab the box, move the gate —
    // working exactly as before.
    onPointerDown: e => {
      e.stopPropagation()
      armDrag(
        isControl
          ? { kind: 'rewire', gate, controlIndex, grabRow: row, glyph: '●', accent }
          : { kind: 'move', gate, grabRow: row, glyph: def.glyph, accent },
        e,
      )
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
        <span className="cs-angle" title={`Sampled outcome, ${Math.round(outcome.probability * 100)}% chance`}>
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
  // Several selected gates (the sandbox). When given it decides what draws
  // as selected; screens that select one gate keep passing selectedId.
  selectedIds = null,
  onSelect,
  // With this, dragging on empty canvas draws a band that selects every gate
  // inside it: onSelectRect(ids, additive).
  onSelectRect = null,
  onDropNewGate,
  onMoveGate,
  onRewireControl,
  onCycleInit,
  onDeleteGate,
  // Starting states are part of the question in a review drill (every wire
  // starts in |0⟩), so they are drawn as labels rather than buttons.
  lockInits = false,
  // Step-through cursor (sandbox only): null is the whole circuit, -1 the
  // initial state, else the last column that has run. Gates past it are drawn
  // faded, and with onStepTo the step ruler numbers become buttons.
  step = null,
  onStepTo = null,
}) {
  const { numQubits } = circuit
  const ahead = g => step != null && g.column > step
  const isSelected = id => (selectedIds ? selectedIds.has(id) : id === selectedId)
  const measurementById = new Map((sim?.measurements || []).map(m => [m.id, m]))
  // Conditional gates whose bit did not match on this run. Without this a gate
  // that never fired looks identical to one that did, and the learner reads a
  // correct circuit as a broken one.
  const idleIds = new Set((sim?.skipped || []).map(k => k.id))

  // Everything that touches the classical wire, spread horizontally within its
  // column. Two connectors in one column would otherwise land on the same point
  // of the wire — a Measure writing one bit next to a conditional gate reading
  // a different one, drawn as though the first fed the second. The offset is
  // small enough that each line still reads as belonging to its own gate.
  const classicalConnectors = (() => {
    const byColumn = new Map()
    const push = item => {
      if (!byColumn.has(item.gate.column)) byColumn.set(item.gate.column, [])
      byColumn.get(item.gate.column).push(item)
    }
    for (const gate of circuit.gates) {
      if (gate.type === 'MEASURE') {
        push({ gate, isMeasure: true, row: gate.targets[0], clauses: [] })
        continue
      }
      const clauses = conditionClauses(gate)
      // One connector per gate, never one per clause. The bit-flip code puts
      // three two-clause corrections in a single column, and six markers do not
      // fit on 56px of classical wire — a lone clause keeps its control-style
      // dot, and anything wider collapses into a pattern chip.
      if (clauses.length) push({ gate, isMeasure: false, row: Math.max(...gateWires(gate)), clauses })
    }
    const out = []
    for (const group of byColumn.values()) {
      group.sort((a, b) => (a.row - b.row) || ((a.clauses[0]?.bit ?? -1) - (b.clauses[0]?.bit ?? -1)))
      // Chips are wider than dots, so a column carrying one needs more room.
      const step = group.some(it => it.clauses.length > 1) ? 24 : 18
      group.forEach((item, i) => {
        out.push({ ...item, offset: (i - (group.length - 1) / 2) * step })
      })
    }
    return out
  })()

  // Shared pointer-drag state (works for mouse + touch). { active, x, y, target }
  const drag = useSyncExternalStore(subscribe, getSnapshot)

  // Drag-to-select band, in stage coordinates. A gate's own pointerdown stops
  // propagation, so a band only ever starts on empty canvas. It counts as a
  // band only past a few pixels, so a plain click still clears the selection.
  const stageRef = useRef(null)
  const bandRef = useRef(null)
  const [band, setBand] = useState(null)
  const suppressStageClick = useRef(false)

  const bandPoint = e => {
    const r = stageRef.current.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const onBandDown = e => {
    if (!onSelectRect || e.button !== 0 || drag.active) return
    const p = bandPoint(e)
    bandRef.current = { x0: p.x, y0: p.y, x1: p.x, y1: p.y, additive: e.shiftKey || e.ctrlKey || e.metaKey, live: false }
  }
  const onBandMove = e => {
    const b = bandRef.current
    if (!b) return
    const p = bandPoint(e)
    b.x1 = p.x
    b.y1 = p.y
    if (!b.live && Math.hypot(b.x1 - b.x0, b.y1 - b.y0) > 6) {
      b.live = true
      e.currentTarget.setPointerCapture?.(e.pointerId)
    }
    if (b.live) setBand({ ...b })
  }
  const onBandUp = () => {
    const b = bandRef.current
    bandRef.current = null
    if (!b?.live) return
    setBand(null)
    suppressStageClick.current = true
    const left = Math.min(b.x0, b.x1)
    const right = Math.max(b.x0, b.x1)
    const top = Math.min(b.y0, b.y1)
    const bottom = Math.max(b.y0, b.y1)
    const colAt = x => Math.floor((x - GUTTER) / COL_W)
    const rowAt = y => Math.floor((y - PAD) / ROW_H)
    const rect = {
      colMin: Math.max(0, colAt(left)),
      colMax: colAt(right),
      rowMin: Math.max(0, rowAt(top)),
      rowMax: Math.min(numQubits - 1, rowAt(bottom)),
    }
    if (rect.colMax < rect.colMin || rect.rowMax < rect.rowMin) return
    onSelectRect(gatesInRect(circuit, rect), b.additive)
  }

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

  // The classical register is drawn only once something writes or reads it —
  // an empty double line under every circuit would be chrome, not information.
  const showClassical = circuit.gates.some(g => g.type === 'MEASURE' || conditionClauses(g).length)
  const classicalY = PAD + numQubits * ROW_H + CLASSICAL_H / 2

  const width = GUTTER + cols * COL_W + RIGHT_PAD
  const height = PAD * 2 + numQubits * ROW_H + (showClassical ? CLASSICAL_H : 0)

  // Tell the drag bus how a completed drop should mutate the circuit.
  useEffect(() => {
    registerDrop((active, target) => {
      if (active.kind === 'new') onDropNewGate(active.type, target.row, target.col)
      else if (active.kind === 'rewire') onRewireControl(active.gate.id, active.controlIndex, target.row, target.col)
      else if (active.kind === 'move') onMoveGate(active.gate.id, target.row, target.col, active.grabRow)
    })
    return () => registerDrop(null)
  }, [onDropNewGate, onMoveGate, onRewireControl])

  // Preview: which (col, wires) the current drag would occupy if dropped now.
  const previewCol = drag.active && drag.target ? drag.target.col : null
  const previewSet =
    drag.active && drag.target
      ? new Set(previewWires(drag.active, drag.target.row, numQubits))
      : null

  return (
    <div className="cs-canvas-scroll" ref={scrollRef}>
      <div
        ref={stageRef}
        className="relative cs-canvas-stage"
        style={{ '--cs-canvas-min': `${width}px`, height }}
        onClick={() => {
          if (suppressStageClick.current) { suppressStageClick.current = false; return }
          onSelect(null)
        }}
        onPointerDown={onBandDown}
        onPointerMove={onBandMove}
        onPointerUp={onBandUp}
        onPointerCancel={() => { bandRef.current = null; setBand(null) }}
      >
        {band && (
          <div
            className="cs-select-band absolute"
            aria-hidden="true"
            style={{
              left: Math.min(band.x0, band.x1),
              top: Math.min(band.y0, band.y1),
              width: Math.abs(band.x1 - band.x0),
              height: Math.abs(band.y1 - band.y0),
            }}
          />
        )}
        {/* ── Qubit wires ── */}
        {Array.from({ length: numQubits }).map((_, r) => (
          <div
            key={`wire-${r}`}
            className="absolute"
            style={{ left: GUTTER - 12, right: 8, top: rowY(r), height: 1, background: 'var(--cs-hair-strong)' }}
          />
        ))}

        {/* ── Classical register: one bit per qubit wire, c[q] written by a
              Measure on q. Drawn as the conventional double line, and only
              when a Measure or a condition actually uses it. ── */}
        {showClassical && (
          <>
            {[0, 3].map(dy => (
              <div
                key={`cwire-${dy}`}
                className="absolute"
                style={{
                  left: GUTTER - 12, right: 8, top: classicalY + dy, height: 1,
                  background: 'var(--gate-measure-stroke)', opacity: 0.55,
                }}
              />
            ))}
            <div
              className="absolute flex items-center"
              style={{ left: 10, top: classicalY - 8, width: GUTTER - 22, height: 20 }}
              title={`Classical register, ${numQubits} bits, c[q] written by a Measure on qubit q`}
            >
              <span className="cs-wire-label cs-cwire-label">c / {numQubits}</span>
            </div>
          </>
        )}

        {/* ── Left gutter: wire index + initial state ── */}
        {Array.from({ length: numQubits }).map((_, r) => (
          <div
            key={`gutter-${r}`}
            className="absolute flex items-center gap-2"
            style={{ left: 10, top: rowY(r) - 14, width: GUTTER - 22, height: 28 }}
          >
            <span className="cs-wire-label" style={{ width: 18 }}>q{r}</span>
            {lockInits ? (
              <span className="cs-init is-locked" title={`Qubit ${r} starts in ${circuit.inits[r]}`}>
                {circuit.inits[r]}
              </span>
            ) : (
              <button
                type="button"
                className="cs-init"
                onClick={e => { e.stopPropagation(); onCycleInit(r) }}
                title="Click to cycle the initial state of this qubit"
                aria-label={`${circuit.inits[r]}, initial state of qubit ${r}. Activate to change it`}
              >
                {circuit.inits[r]}
              </button>
            )}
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
              into, not steps of the circuit — numbering all of them dimmed a
              2-gate canvas with 12 pale "3 4 5 … 14" labels. Cap at four
              empty columns after the last real gate; the drop zone itself
              still extends the full canvas width. ── */}
        {Array.from({ length: Math.min(cols, lastCol + 5) }).map((_, col) => {
          const occupied = onStepTo && circuit.gates.some(g => g.column === col)
          const style = { left: colX(col) - 14, top: 5, width: 28, textAlign: 'center' }
          if (!occupied) {
            return (
              <span
                key={`col-${col}`}
                className={`cs-step-label absolute${col > lastCol ? ' is-empty' : ''}`}
                style={style}
              >
                {col + 1}
              </span>
            )
          }
          // Clicking a step number puts the cursor after that column; clicking
          // the current one again lets go of it.
          const current = step === col
          return (
            <button
              key={`col-${col}`}
              type="button"
              className={`cs-step-label cs-step-jump absolute${current ? ' is-current' : ''}`}
              style={style}
              aria-pressed={current}
              aria-label={current ? `Showing the state after step ${col + 1}. Show the whole circuit` : `Show the state after step ${col + 1}`}
              title={current ? 'Show the whole circuit' : `State after step ${col + 1}`}
              onClick={e => { e.stopPropagation(); onStepTo(current ? null : col) }}
            >
              {col + 1}
            </button>
          )
        })}

        {/* ── Step cursor: a rule just after the last column that has run. ── */}
        {step != null && (
          <div
            className="cs-step-cursor absolute"
            aria-hidden="true"
            style={{
              left: step < 0 ? GUTTER - 6 : colX(step) + COL_W / 2 - 1,
              top: PAD - 6,
              height: numQubits * ROW_H + (showClassical ? CLASSICAL_H : 0) + 6,
            }}
          />
        )}

        {/* ── Empty state ────────────────────────────────────────────────
             The wires stay visible (they teach the grammar), but no prompt
             overlay: the templates gallery below the composer now provides
             the starting-point CTA, and two empty-state prompts saying the
             same thing was the reader's most-reported source of noise. ── */}

        {/* ── Barriers ──
              A stage marker across the whole register, drawn as the dashed
              divider it is rather than as a node sitting on one wire. It has no
              per-wire nodes, so it gets its own pass. ── */}
        {circuit.gates.filter(g => g.type === 'BARRIER').map(gate => {
          const selected = isSelected(gate.id)
          return (
            <div
              key={gate.id}
              className={`cs-barrier${selected ? ' is-selected' : ''}${ahead(gate) ? ' is-ahead' : ''}`}
              style={{ left: colX(gate.column) - COL_W / 2, top: PAD, width: COL_W, height: numQubits * ROW_H }}
            >
              <button
                className="cs-barrier-grip"
                role="button"
                tabIndex={0}
                aria-label={`Barrier at step ${gate.column + 1}`}
                aria-pressed={selected}
                title="Barrier, a stage marker; drag to move it, Del to remove"
                onClick={e => {
                  e.stopPropagation()
                  if (consumeClickSuppression()) return
                  onSelect(gate.id, { additive: e.shiftKey || e.ctrlKey || e.metaKey })
                }}
                onPointerDown={e => {
                  e.stopPropagation()
                  armDrag({ kind: 'move', gate, grabRow: 0, glyph: '❙', accent: gateColor('BARRIER').accent }, e)
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(gate.id) }
                  else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); onDeleteGate(gate.id) }
                  else if (e.key === 'ArrowLeft') { e.preventDefault(); onMoveGate(gate.id, 0, gate.column - 1, 0) }
                  else if (e.key === 'ArrowRight') { e.preventDefault(); onMoveGate(gate.id, 0, gate.column + 1, 0) }
                }}
              />
            </div>
          )
        })}

        {/* ── Gates ── */}
        {circuit.gates.filter(g => g.type !== 'BARRIER').map(gate => {
          const span = gateSpan(gate)
          const wires = gateWires(gate)
          const min = span.min
          const cx = colX(gate.column)
          const selected = isSelected(gate.id)
          const accent = gateColor(gate.type).accent
          const containerTop = rowY(min) - ROW_H / 2
          const containerHeight = (span.max - min) * ROW_H + ROW_H

          return (
            <div
              key={gate.id}
              className={`absolute cs-gate-wrap${ahead(gate) ? ' is-ahead' : ''}`}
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
                    idle={idleIds.has(gate.id)}
                  />
                </div>
              ))}

              {/* Delete affordance (hover or selected) */}
              <button
                type="button"
                onClick={e => { e.stopPropagation(); onDeleteGate(gate.id) }}
                className={`cs-gate-remove${selected ? ' is-shown' : ''}`}
                style={{ pointerEvents: 'auto', zIndex: 10 }}
                title="Remove gate (Del)"
                aria-label={`Remove ${GATE_DEFS[gate.type]?.label || gate.type} at step ${gate.column + 1}`}
              >
                <X size={13} strokeWidth={2.5} aria-hidden="true" />
              </button>
            </div>
          )
        })}

        {/* ── Classical connectors ──
              A Measure drops an arrow onto the classical wire; a conditional
              gate hangs a marker off it — filled for "run when the bit is 1",
              hollow for 0, the same way a control dot reads on a quantum wire.
              Both are labelled with the bit, because one drawn line stands in
              for the whole register. ── */}
        {showClassical && classicalConnectors.map(({ gate, isMeasure, row, clauses, offset }) => {
          const cx = colX(gate.column) + offset
          const top = rowY(row) + NODE / 2 - 2
          const idle = idleIds.has(gate.id)
          const multi = clauses.length > 1
          const title = isMeasure
            ? `Measure writes c${gate.targets[0]}`
            : `Runs only when ${describeCondition(gate)}` +
              (idle ? ', it did not run on this shot' : '')
          // Which bits are involved, above the wire; what they must equal, on
          // it. Ascending bit order in both, so the two read left to right.
          const label = isMeasure
            ? `${gate.targets[0]}`
            : clauses.map(c => c.bit).join(',')

          return (
            <div
              key={`cc-${gate.id}`}
              className={`cs-cconn-wrap${idle ? ' is-idle' : ''}${ahead(gate) ? ' is-ahead' : ''}`}
              title={title}
            >
              <div
                className="cs-cconn"
                style={{ left: cx - 0.5, top, height: Math.max(0, classicalY - top) }}
              />
              {isMeasure && (
                <div className="cs-cconn-arrow" style={{ left: cx - 4, top: classicalY - 7 }} />
              )}
              {!isMeasure && !multi && (
                <div
                  className={`cs-ccond-dot${clauses[0].value === 0 ? ' is-zero' : ''}`}
                  style={{ left: cx - 5, top: classicalY - 3 }}
                />
              )}
              {!isMeasure && multi && (
                <span className="cs-ccond-chip" style={{ left: cx - 9, top: classicalY - 5 }}>
                  {clauses.map(c => c.value).join('')}
                </span>
              )}
              {/* Right of its own connector and clear above the wire: a pattern
                  chip is tall enough that a label sitting any lower would clip
                  the chip belonging to the next connector along. */}
              <span className="cs-cbit" style={{ left: cx + 6, top: classicalY - 22 }}>
                {label}
              </span>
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
