import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { PALETTE_GROUPS, GATE_DEFS, gateColor } from '../../lib/quantum/gates.js'
import { gateDisplayMatrix } from '../../lib/quantum/analysis.js'

// Floating info card shown on hover: name, matrix, purpose, example.
function GateTooltip({ type, anchor }) {
  const def = GATE_DEFS[type]
  if (!def || !anchor) return null
  const matrix = gateDisplayMatrix({ type, params: [Math.PI / 2], targets: [0], controls: [] })
  const top = Math.min(anchor.top, window.innerHeight - 230)
  return (
    <div
      className="fixed z-50 w-60 rounded-xl border border-border bg-bg-card shadow-2xl p-3.5 pointer-events-none"
      style={{ left: anchor.right + 12, top }}
    >
      <div className="flex items-center justify-between mb-1.5">
        <span className="font-bold text-text-primary text-sm">{def.label}</span>
        <span className="font-mono text-[11px] text-text-muted">{def.type}</span>
      </div>
      <p className="text-xs text-text-secondary leading-snug mb-2.5">{def.purpose}</p>
      {matrix && (
        <div className="flex items-center gap-1.5 mb-2.5">
          <span className="text-[22px] leading-none text-text-muted font-light">[</span>
          <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 font-mono text-[10px] text-text-primary text-center">
            {matrix.flat().map((cell, i) => <span key={i}>{cell}</span>)}
          </div>
          <span className="text-[22px] leading-none text-text-muted font-light">]</span>
        </div>
      )}
      <div className="rounded-lg bg-surface-soft/60 px-2.5 py-1.5 font-mono text-[11px] text-accent">
        {def.example}
      </div>
    </div>
  )
}

// Draggable gate sources, grouped into collapsible categories. Each gate is a
// square tile (its symbol) with a caption, and a hover tooltip explaining it.
export default function GatePalette({ numQubits, onAppend }) {
  const [open, setOpen] = useState(() =>
    Object.fromEntries(PALETTE_GROUPS.map(g => [g.label, true])))
  const [hover, setHover] = useState(null) // { type, anchor }

  const toggle = label => setOpen(o => ({ ...o, [label]: !o[label] }))

  return (
    <div className="space-y-2">
      {PALETTE_GROUPS.map(group => (
        <div key={group.label} className="rounded-xl border border-border/60 overflow-hidden">
          <button
            onClick={() => toggle(group.label)}
            className="w-full flex items-center justify-between px-3 py-2 bg-surface-soft/40 hover:bg-surface-muted/50 transition-colors"
          >
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">
              {group.label}
            </span>
            <ChevronDown
              size={14}
              className={`text-text-muted transition-transform ${open[group.label] ? '' : '-rotate-90'}`}
            />
          </button>

          {open[group.label] && (
            <div className="grid grid-cols-4 gap-2.5 p-3">
              {group.gates.map(type => {
                const def = GATE_DEFS[type]
                const color = gateColor(type)
                const disabled = def.controls + def.targets > numQubits
                return (
                  <div key={type} className="flex flex-col items-center gap-1">
                    <div
                      draggable={!disabled}
                      onDragStart={e => {
                        e.dataTransfer.setData('application/x-gate-type', type)
                        e.dataTransfer.effectAllowed = 'copy'
                      }}
                      onClick={() => !disabled && onAppend(type)}
                      onMouseEnter={e => setHover({ type, anchor: e.currentTarget.getBoundingClientRect() })}
                      onMouseLeave={() => setHover(h => (h?.type === type ? null : h))}
                      className={`w-full aspect-square max-w-[56px] rounded-lg border-2 flex items-center justify-center cursor-grab active:cursor-grabbing select-none transition-all hover:brightness-125 hover:-translate-y-0.5 active:scale-95 ${color.box} ${
                        disabled ? 'opacity-25 cursor-not-allowed pointer-events-none grayscale' : ''
                      }`}
                    >
                      <span className="font-mono font-black text-sm leading-none">{def.glyph}</span>
                    </div>
                    <span className="text-[10px] font-semibold text-text-muted text-center leading-tight">
                      {def.label}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      ))}

      {hover && <GateTooltip type={hover.type} anchor={hover.anchor} />}
    </div>
  )
}
