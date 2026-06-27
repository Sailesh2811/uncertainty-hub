import { useState } from 'react'
import { X } from 'lucide-react'
import { GATE_DEFS, gateColor } from '../../lib/quantum/gates.js'
import { gateSpan, gateWires, columnCount } from '../../lib/quantum/circuitModel.js'

// Layout constants (spec §3.1) — roomy, never congested.
const ROW_H = 64
const COL_W = 76
const GUTTER = 132
const PAD = 28

const rowY = r => PAD + r * ROW_H + ROW_H / 2
const colX = c => GUTTER + c * COL_W + COL_W / 2

// A single rendered node inside a gate (target box, control dot, swap ×, etc.)
function GateNode({ gate, row, selected, onSelect, onDragStart, onNodeDrop }) {
  const def = GATE_DEFS[gate.type]
  const color = gateColor(gate.type)
  const isControl = (gate.controls || []).includes(row)
  const isTarget = (gate.targets || []).includes(row)

  const common = {
    draggable: true,
    onClick: e => { e.stopPropagation(); onSelect(gate.id) },
    onDragStart: e => onDragStart(e, gate.id),
    // Let a drop that lands on the glyph fall through to this gate's cell
    onDragOver: e => e.preventDefault(),
    onDrop: e => onNodeDrop(e, row),
    style: { pointerEvents: 'auto' },
  }
  const ring = selected ? 'ring-2 ring-amber-300/90 ring-offset-1 ring-offset-[#141210]' : ''

  if (isControl) {
    return (
      <div {...common} className="cursor-grab active:cursor-grabbing">
        <div className={`w-4 h-4 rounded-full ring-2 ring-[#141210] ${color.dot} ${ring}`} />
      </div>
    )
  }

  if (isTarget && (gate.type === 'CX' || gate.type === 'CCX')) {
    // Crosshair ⊕ target
    return (
      <div {...common} className={`relative w-10 h-10 rounded-full border-2 bg-[#141210] flex items-center justify-center cursor-grab active:cursor-grabbing ${color.stroke} ${ring}`}>
        <span className={`absolute left-1.5 right-1.5 h-[2px] rounded-full ${color.dot}`} />
        <span className={`absolute top-1.5 bottom-1.5 w-[2px] rounded-full ${color.dot}`} />
      </div>
    )
  }

  if (isTarget && gate.type === 'CZ') {
    return (
      <div {...common} className="cursor-grab active:cursor-grabbing">
        <div className={`w-4 h-4 rounded-full ring-2 ring-[#141210] ${color.dot} ${ring}`} />
      </div>
    )
  }

  if (isTarget && gate.type === 'SWAP') {
    return (
      <div {...common} className="cursor-grab active:cursor-grabbing">
        <span className={`font-black text-2xl leading-none select-none ${color.box.split(' ').find(x => x.startsWith('text-'))} ${ring ? 'drop-shadow-[0_0_6px_rgba(252,211,77,0.8)]' : ''}`}>×</span>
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
        <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 font-mono text-[8px] px-1 py-px rounded bg-[#141210] border border-border text-text-secondary leading-none whitespace-nowrap">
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
  const [hover, setHover] = useState(null) // {row, col, valid}

  const width = GUTTER + cols * COL_W
  const height = PAD * 2 + numQubits * ROW_H

  function handleDrop(e, row, col) {
    e.preventDefault()
    setHover(null)
    const newType = e.dataTransfer.getData('application/x-gate-type')
    const moveId = e.dataTransfer.getData('application/x-gate-id')
    if (newType) onDropNewGate(newType, row, col)
    else if (moveId) onMoveGate(moveId, row, col)
  }

  function handleNodeDragStart(e, id) {
    e.dataTransfer.setData('application/x-gate-id', id)
    e.dataTransfer.effectAllowed = 'move'
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-[#141210] p-2">
      <div className="relative" style={{ width, height, minWidth: width }} onClick={() => onSelect(null)}>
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
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted w-6">q{r}</span>
            <button
              onClick={e => { e.stopPropagation(); onCycleInit(r) }}
              title="Click to cycle initial state"
              className="font-mono text-sm font-bold px-3 py-1.5 rounded-lg border border-border bg-surface-soft/10 text-text-primary hover:border-accent/60 hover:text-accent hover:bg-accent/5 transition-colors"
            >
              {circuit.inits[r]}
            </button>
          </div>
        ))}

        {/* ── Drop-target cell grid ── */}
        {Array.from({ length: numQubits }).map((_, r) =>
          Array.from({ length: cols }).map((__, col) => {
            const isHover = hover && hover.row === r && hover.col === col
            return (
              <div
                key={`cell-${r}-${col}`}
                onDragOver={e => { e.preventDefault(); setHover({ row: r, col }) }}
                onDragLeave={() => setHover(h => (h && h.row === r && h.col === col ? null : h))}
                onDrop={e => handleDrop(e, r, col)}
                className="absolute rounded-lg transition-colors"
                style={{
                  left: colX(col) - COL_W / 2 + 4,
                  top: rowY(r) - ROW_H / 2 + 4,
                  width: COL_W - 8,
                  height: ROW_H - 8,
                  background: isHover ? 'rgba(45,212,191,0.10)' : 'transparent',
                  outline: isHover ? '1.5px dashed rgba(45,212,191,0.5)' : 'none',
                }}
              />
            )
          }),
        )}

        {/* ── Column step labels ── */}
        {Array.from({ length: cols }).map((_, col) => (
          <span
            key={`col-${col}`}
            className="absolute text-[9px] font-bold text-text-muted/50 select-none"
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
            <p className="text-sm font-semibold text-text-secondary">
              Drag a gate onto a wire to begin building a quantum program.
            </p>
            <p className="text-xs text-text-muted mt-1">
              Or load a ready-made circuit from <span className="font-semibold text-text-secondary">Templates</span>.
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
                    onDragStart={handleNodeDragStart}
                    onNodeDrop={(e, rr) => handleDrop(e, rr, gate.column)}
                  />
                </div>
              ))}

              {/* Delete button (hover or selected) */}
              <button
                onClick={e => { e.stopPropagation(); onDeleteGate(gate.id) }}
                className={`absolute -top-2 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-danger text-text-inverse flex items-center justify-center shadow-lg ring-2 ring-[#141210] transition-all hover:scale-110 hover:brightness-110 ${selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                style={{ pointerEvents: 'auto', zIndex: 10 }}
                title="Remove gate (Del)"
              >
                <X size={14} strokeWidth={3} />
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
