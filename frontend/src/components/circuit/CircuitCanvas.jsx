import { useEffect, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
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

// Layout constants (spec §3.1) — roomy, never congested.
const ROW_H = 64
const COL_W = 76
const GUTTER = 132
const PAD = 28

const rowY = r => PAD + r * ROW_H + ROW_H / 2
const colX = c => GUTTER + c * COL_W + COL_W / 2

// A single rendered node inside a gate (target box, control dot, swap ×, etc.)
function GateNode({ gate, row, selected, onSelect }) {
  const def = GATE_DEFS[gate.type]
  const color = gateColor(gate.type)
  const isControl = (gate.controls || []).includes(row)
  const isTarget = (gate.targets || []).includes(row)

  const common = {
    onClick: e => {
      e.stopPropagation()
      if (consumeClickSuppression()) return // a drag just ended — don't also select
      onSelect(gate.id)
    },
    // Pointer-based grab (mouse + touch). A tap selects; a drag past the
    // threshold moves the gate. touchAction:none stops the page scrolling.
    onPointerDown: e => {
      e.stopPropagation()
      armDrag({ kind: 'move', gate, grabRow: row, glyph: def.glyph, boxClass: color.box }, e)
    },
    style: { pointerEvents: 'auto', touchAction: 'none' },
  }
  // Selection is a bright neutral rather than a hue: gates are already cyan, so
  // a cyan ring would disappear, and pink here would compete with real errors.
  const ring = selected ? 'ring-2 ring-slate-100/90 ring-offset-1 ring-offset-[var(--surface-canvas)]' : ''

  if (isControl) {
    return (
      <div {...common} className="cursor-grab active:cursor-grabbing">
        <div className={`w-4 h-4 rounded-full ring-2 ring-[var(--surface-canvas)] ${color.dot} ${ring}`} />
      </div>
    )
  }

  if (isTarget && (gate.type === 'CX' || gate.type === 'CCX')) {
    // Crosshair ⊕ target
    return (
      <div {...common} className={`relative w-10 h-10 rounded-full border-2 bg-[var(--surface-canvas)] flex items-center justify-center cursor-grab active:cursor-grabbing ${color.stroke} ${ring}`}>
        <span className={`absolute left-1.5 right-1.5 h-[2px] rounded-full ${color.dot}`} />
        <span className={`absolute top-1.5 bottom-1.5 w-[2px] rounded-full ${color.dot}`} />
      </div>
    )
  }

  if (isTarget && gate.type === 'CZ') {
    return (
      <div {...common} className="cursor-grab active:cursor-grabbing">
        <div className={`w-4 h-4 rounded-full ring-2 ring-[var(--surface-canvas)] ${color.dot} ${ring}`} />
      </div>
    )
  }

  if (isTarget && gate.type === 'SWAP') {
    return (
      <div {...common} className="cursor-grab active:cursor-grabbing">
        <span className={`font-black text-2xl leading-none select-none ${color.box.split(' ').find(x => x.startsWith('text-'))} ${ring ? 'drop-shadow-[0_0_6px_rgba(226,232,240,0.8)]' : ''}`}>×</span>
      </div>
    )
  }

  // Single-qubit, rotation, CY, MEASURE → square box
  const angle = def.param ? `${Math.round((gate.params?.[0] / Math.PI) * 100) / 100}π` : null
  return (
    <div
      {...common}
      className={`relative flex items-center justify-center rounded-lg border-2 shadow-md cursor-grab active:cursor-grabbing transition-transform hover:scale-105 ${color.box} ${ring}`}
      style={{ width: 50, height: 50, pointerEvents: 'auto' }}
    >
      <span className="font-mono font-black text-[18px] leading-none">{def.glyph}</span>
      {angle && (
        <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 font-mono text-[8px] px-1 py-px rounded bg-[var(--surface-canvas)] border border-white/15 text-zinc-300 leading-none whitespace-nowrap">
          {angle}
        </span>
      )}
    </div>
  )
}

export default function CircuitCanvas({
  circuit,
  selectedId,
  onSelect,
  onDropNewGate,
  onMoveGate,
  onCycleInit,
  onDeleteGate,
}) {
  const { numQubits } = circuit
  const cols = columnCount(circuit)

  // Shared pointer-drag state (works for mouse + touch). { active, x, y, target }
  const drag = useSyncExternalStore(subscribe, getSnapshot)

  const width = GUTTER + cols * COL_W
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
    <div className="overflow-x-auto rounded-2xl border border-border bg-[var(--surface-canvas)] p-2">
      <div
        className="relative"
        style={{ width, height, minWidth: width }}
        onClick={() => onSelect(null)}
      >
        {/* ── Qubit wires ── */}
        {Array.from({ length: numQubits }).map((_, r) => (
          <div
            key={`wire-${r}`}
            className="absolute bg-border/40"
            style={{ left: GUTTER - 8, right: 8, top: rowY(r), height: 1 }}
          />
        ))}

        {/* ── Left gutter: labels + init pills ── */}
        {Array.from({ length: numQubits }).map((_, r) => (
          <div
            key={`gutter-${r}`}
            className="absolute flex items-center gap-2"
            style={{ left: 8, top: rowY(r) - 16, width: GUTTER - 16, height: 32 }}
          >
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 w-6">q{r}</span>
            <button
              onClick={e => { e.stopPropagation(); onCycleInit(r) }}
              title="Click to cycle initial state"
              className="font-mono text-sm font-bold px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 text-zinc-100 hover:border-accent/60 hover:text-accent hover:bg-accent/10 transition-colors"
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
                className="absolute rounded-lg transition-colors"
                style={{
                  left: colX(col) - COL_W / 2 + 4,
                  top: rowY(r) - ROW_H / 2 + 4,
                  width: COL_W - 8,
                  height: ROW_H - 8,
                  background: isHover ? 'rgba(45,212,191,0.12)' : 'transparent',
                  outline: isHover ? '1.5px dashed rgba(45,212,191,0.55)' : 'none',
                  zIndex: drag.active ? 30 : undefined,
                }}
              />
            )
          }),
        )}

        {/* ── Column step labels ── */}
        {Array.from({ length: cols }).map((_, col) => (
          <span
            key={`col-${col}`}
            className="absolute text-[9px] font-bold text-zinc-500 select-none"
            style={{ left: colX(col) - 14, top: 6, width: 28, textAlign: 'center' }}
          >
            {col + 1}
          </span>
        ))}

        {/* ── Empty state ── */}
        {circuit.gates.length === 0 && (
          <div
            className="absolute flex flex-col items-center justify-center text-center pointer-events-none"
            style={{ left: GUTTER, right: 8, top: PAD, bottom: PAD }}
          >
            <p className="text-sm font-semibold text-zinc-300">
              Drag a gate onto a wire to begin building a quantum program.
            </p>
            <p className="text-xs text-zinc-500 mt-1">
              Or load a ready-made circuit from <span className="font-semibold text-zinc-300">Templates</span>.
            </p>
          </div>
        )}

        {/* ── Gates ── */}
        {circuit.gates.map(gate => {
          const span = gateSpan(gate)
          const wires = gateWires(gate)
          const min = span.min
          const cx = colX(gate.column)
          const selected = gate.id === selectedId
          const color = gateColor(gate.type)
          const containerTop = rowY(min) - ROW_H / 2
          const containerHeight = (span.max - min) * ROW_H + ROW_H

          return (
            <div
              key={gate.id}
              className="absolute group"
              style={{ left: cx - COL_W / 2, top: containerTop, width: COL_W, height: containerHeight, pointerEvents: 'none', zIndex: selected ? 8 : 6 }}
            >
              {/* Connector line across the reserved span */}
              {span.max > min && (
                <div
                  className="absolute"
                  style={{
                    left: COL_W / 2 - 1,
                    top: ROW_H / 2,
                    width: 2,
                    height: (span.max - min) * ROW_H,
                    background: color.accent,
                    opacity: 0.9,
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
                  />
                </div>
              ))}

              {/* Delete button (hover or selected) */}
              <button
                onClick={e => { e.stopPropagation(); onDeleteGate(gate.id) }}
                className={`absolute -top-2 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-danger text-text-inverse flex items-center justify-center shadow-lg ring-2 ring-[var(--surface-canvas)] transition-all hover:scale-110 hover:brightness-110 ${selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                style={{ pointerEvents: 'auto', zIndex: 10 }}
                title="Remove gate (Del)"
              >
                <X size={14} strokeWidth={3} />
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
            className={`flex items-center justify-center rounded-lg border-2 shadow-xl ${drag.active.boxClass || ''}`}
            style={{ width: 44, height: 44, opacity: 0.92 }}
          >
            <span className="font-mono font-black text-[17px] leading-none">{drag.active.glyph}</span>
          </div>
        </div>,
        document.body,
      )}
    </div>
  )
}
