import { useState } from 'react'
import { PALETTE_GROUPS, GATE_DEFS, gateColor } from '../../lib/quantum/gates.js'
import { gateDisplayMatrix } from '../../lib/quantum/analysis.js'
import RichMathText from '../RichMathText.jsx'
import { armDrag, consumeClickSuppression } from './dragBus.js'

// Floating info card shown on hover: name, matrix, purpose, example.
function GateTooltip({ type, anchor }) {
  const def = GATE_DEFS[type]
  if (!def || !anchor) return null
  const matrix = gateDisplayMatrix({ type, params: [Math.PI / 2], targets: [0], controls: [] })
  const top = Math.min(anchor.top, window.innerHeight - 230)
  return (
    <div
      className="fixed z-50 w-60 rounded-xl border border-border bg-[var(--surface-overlay)] shadow-2xl p-3.5 pointer-events-none"
      style={{ left: anchor.right + 12, top }}
    >
      <div className="flex items-center justify-between mb-1.5">
        <span className="font-bold text-text-primary text-sm">{def.label}</span>
        <span className="font-mono text-[11px] text-text-muted">{def.type}</span>
      </div>
      <RichMathText as="p" value={def.purpose} className="text-xs text-text-secondary leading-snug mb-2.5" />
      {matrix && (
        <div className="flex items-center gap-1.5 mb-2.5">
          <span className="text-[22px] leading-none text-text-muted font-light">[</span>
          <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 font-mono text-[10px] text-text-primary text-center">
            {matrix.flat().map((cell, i) => <span key={i}>{cell}</span>)}
          </div>
          <span className="text-[22px] leading-none text-text-muted font-light">]</span>
        </div>
      )}
      <RichMathText as="div" value={def.example} className="rounded-lg bg-surface-soft/60 px-2.5 py-1.5 font-mono text-[11px] text-accent" />
    </div>
  )
}

// Draggable gate sources, grouped into always-visible categories. Each gate is a
// square tile (its symbol) with a caption, and a hover tooltip explaining it.
export default function GatePalette({ numQubits, onAppend }) {
  const [hover, setHover] = useState(null) // { type, anchor }

  return (
    <div className="space-y-3.5 rounded-2xl border border-border p-3.5" style={{ background: 'var(--surface-canvas)' }}>
      {PALETTE_GROUPS.map(group => (
        <div key={group.label}>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
              {group.label}
            </span>
            <span className="h-px flex-1 bg-white/10" />
          </div>

          <div className="grid grid-cols-3 gap-2">
              {group.gates.map(type => {
                const def = GATE_DEFS[type]
                const color = gateColor(type)
                const disabled = def.controls + def.targets > numQubits
                return (
                  <button
                    key={type}
                    disabled={disabled}
                    onPointerDown={e => {
                      if (disabled) return
                      armDrag(
                        { kind: 'new', size: def.controls + def.targets, type, glyph: def.glyph, boxClass: color.box },
                        e,
                      )
                    }}
                    onClick={() => {
                      // A drag just completed → swallow the trailing click so we
                      // don't also append the gate at the end of the circuit.
                      if (consumeClickSuppression()) return
                      if (!disabled) onAppend(type)
                    }}
                    onMouseEnter={e => setHover({ type, anchor: e.currentTarget.getBoundingClientRect() })}
                    onMouseLeave={() => setHover(h => (h?.type === type ? null : h))}
                    title={def.label}
                    style={{ touchAction: 'none' }}
                    className={`group/tile flex h-[54px] flex-col items-center justify-center gap-0.5 rounded-xl border cursor-grab active:cursor-grabbing select-none transition-all hover:brightness-125 hover:-translate-y-0.5 active:scale-95 ${color.box} ${
                      disabled ? 'opacity-20 cursor-not-allowed pointer-events-none grayscale' : ''
                    }`}
                  >
                    <span className="font-mono font-black text-[19px] leading-none">{def.glyph}</span>
                    {def.glyph !== type && (
                      <span className="text-[8.5px] font-bold font-mono uppercase tracking-wide opacity-60 leading-none">
                        {type === 'MEASURE' ? 'MEAS' : type}
                      </span>
                    )}
                  </button>
                )
              })}
          </div>
        </div>
      ))}

      {hover && <GateTooltip type={hover.type} anchor={hover.anchor} />}
    </div>
  )
}
