// A first-run starting-points gallery.
//
// Templates already lived behind a dropdown, which a first-time visitor
// cannot know to open: TemplatesMenu is optimal AFTER a circuit is on the
// canvas ("show me another example"), useless before one ("what can I
// even build here"). This component surfaces the same roster as a visible
// grid with a mini preview per template, mounted below the composer only
// while the canvas is empty, and dissolves once the reader has any gate
// down. The dropdown stays as the after-start entry point.
import { useMemo } from 'react'
import { Sparkles, ArrowRight } from 'lucide-react'
import { TEMPLATES, TEMPLATE_LEVELS } from '../../lib/quantum/templates.js'
import { gateColor } from '../../lib/quantum/gates.js'

// A compact schematic of the template. Not a real render of the canvas
// (that would drag in every gate glyph); the point is to read the *shape*
// of the circuit — how many wires, how deep, which gates are controls,
// which are measures — before clicking. Colour comes from the same
// gateColor() the real canvas uses, so a green H on the preview is a
// green H on the canvas.
function MiniCircuit({ circuit }) {
  const { numQubits, gates } = circuit
  const cols = useMemo(() => {
    let last = -1
    for (const g of gates) if (g.column > last) last = g.column
    return last + 1
  }, [gates])

  // The preview always draws in the same box so the gallery looks like a
  // grid, not a ragged column of different-sized cards.
  const W = 168
  const H = 84
  const padX = 6
  const padY = 8
  const rowH = numQubits > 0 ? (H - padY * 2) / numQubits : 0
  const colW = cols > 0 ? (W - padX * 2) / cols : 0
  const rowY = (r) => padY + rowH * r + rowH / 2
  const colX = (c) => padX + colW * c + colW / 2

  // A barrier spans every wire; a multi-qubit gate spans its own wire
  // range. We draw the span as a thin vertical stroke behind the node
  // dots, so the reader sees a CNOT as a control-target pair rather than
  // two loose dots.
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      className="mini-circuit"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
    >
      {/* wires */}
      {Array.from({ length: numQubits }).map((_, r) => (
        <line
          key={`w${r}`}
          x1={padX}
          x2={W - padX}
          y1={rowY(r)}
          y2={rowY(r)}
          stroke="var(--border-strong)"
          strokeWidth={0.6}
        />
      ))}
      {/* gates */}
      {gates.map((g) => {
        const color = gateColor(g.type).accent
        const wires = [...(g.controls || []), ...(g.targets || [])]
        if (!wires.length) return null
        const lo = Math.min(...wires)
        const hi = Math.max(...wires)
        const x = colX(g.column)
        if (g.type === 'BARRIER') {
          return (
            <line
              key={g.id}
              x1={x}
              x2={x}
              y1={rowY(0) - rowH / 2}
              y2={rowY(numQubits - 1) + rowH / 2}
              stroke="var(--text-muted)"
              strokeWidth={0.8}
              strokeDasharray="1 2"
            />
          )
        }
        return (
          <g key={g.id}>
            {lo !== hi && (
              <line
                x1={x}
                x2={x}
                y1={rowY(lo)}
                y2={rowY(hi)}
                stroke={color}
                strokeWidth={1}
              />
            )}
            {(g.controls || []).map((c) => (
              <circle key={`c${c}`} cx={x} cy={rowY(c)} r={2.2} fill={color} />
            ))}
            {(g.targets || []).map((t) => {
              if (g.type === 'CX' || g.type === 'CCX') {
                return (
                  <g key={`t${t}`}>
                    <circle cx={x} cy={rowY(t)} r={4} fill="none" stroke={color} strokeWidth={1} />
                    <line x1={x - 3.4} x2={x + 3.4} y1={rowY(t)} y2={rowY(t)} stroke={color} strokeWidth={1} />
                    <line x1={x} x2={x} y1={rowY(t) - 3.4} y2={rowY(t) + 3.4} stroke={color} strokeWidth={1} />
                  </g>
                )
              }
              if (g.type === 'MEASURE') {
                return (
                  <rect
                    key={`t${t}`}
                    x={x - 5}
                    y={rowY(t) - 4}
                    width={10}
                    height={8}
                    rx={1}
                    fill="var(--surface-overlay, #fff)"
                    stroke={color}
                    strokeWidth={0.9}
                  />
                )
              }
              return (
                <rect
                  key={`t${t}`}
                  x={x - 5}
                  y={rowY(t) - 4}
                  width={10}
                  height={8}
                  rx={1}
                  fill={color}
                  opacity={0.9}
                />
              )
            })}
          </g>
        )
      })}
    </svg>
  )
}

// The mini-circuits are computed once — templates are static builders and
// building the same circuit on every render of the sandbox would be a
// small waste of the reader's frame time.
function useBuiltTemplates() {
  return useMemo(
    () => TEMPLATES.map(t => ({ ...t, circuit: t.make() })),
    [],
  )
}

export default function TemplatesGallery({ onLoad }) {
  const built = useBuiltTemplates()

  return (
    <section className="cs-gallery" aria-label="Starting-point templates">
      <header className="cs-gallery-head">
        <h3 className="cs-gallery-title">
          <Sparkles size={13} /> Start from an example
        </h3>
        <p className="cs-gallery-sub">
          Pick a circuit to load onto the canvas. You can take it apart from there.
        </p>
      </header>

      {TEMPLATE_LEVELS.map(level => {
        const rows = built.filter(t => t.level === level)
        if (!rows.length) return null
        return (
          <div key={level} className="cs-gallery-group">
            <div className="cs-gallery-level">{level}</div>
            <div className="cs-gallery-grid">
              {rows.map(t => (
                <button
                  key={t.id}
                  type="button"
                  className="cs-gallery-card"
                  onClick={() => onLoad(t.circuit, t.label)}
                >
                  <div className="cs-gallery-preview">
                    <MiniCircuit circuit={t.circuit} />
                  </div>
                  <div className="cs-gallery-body">
                    <div className="cs-gallery-card-title">
                      <span>{t.label}</span>
                      <span className="cs-gallery-meta">
                        {t.circuit.numQubits} q · {t.circuit.gates.length} g
                      </span>
                    </div>
                    <p className="cs-gallery-blurb">{t.blurb}</p>
                    <span className="cs-gallery-cta">
                      Load <ArrowRight size={11} />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )
      })}

      <p className="cs-gallery-foot">
        Or drag a gate from the palette onto a wire to start from scratch.
      </p>
    </section>
  )
}
