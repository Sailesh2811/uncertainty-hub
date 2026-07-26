import { useState } from 'react'
import { PALETTE_GROUPS, GATE_DEFS, gateColor } from '../../lib/quantum/gates.js'
import { gateDisplayMatrix } from '../../lib/quantum/analysis.js'
import RichMathText from '../RichMathText.jsx'
import { armDrag, consumeClickSuppression } from './dragBus.js'

// Catalogue entry shown on hover: name, operator, what it does, an example.
function GateCard({ type, anchor }) {
  const def = GATE_DEFS[type]
  if (!def || !anchor) return null
  const matrix = gateDisplayMatrix({ type, params: [Math.PI / 2], targets: [0], controls: [] })
  const top = Math.min(anchor.top, window.innerHeight - 250)

  return (
    <div className="cs-gatecard" style={{ left: anchor.right + 12, top }}>
      <div className="cs-gatecard-head">
        <span className="cs-gatecard-name">{def.label}</span>
        <span className="cs-gatecard-type">{def.type}</span>
      </div>

      <RichMathText as="p" value={def.purpose} className="cs-gatecard-body" />

      {matrix && (
        <div className="cs-matrix">
          <div className="cs-matrix-cells">
            {matrix.flat().map((cell, i) => <span key={i}>{cell}</span>)}
          </div>
        </div>
      )}

      <RichMathText as="div" value={def.example} className="cs-gatecard-example" />
    </div>
  )
}

// What a tile is labelled with. A gate whose glyph is unique to it (H, X, RZ)
// wears its glyph; the controlled family all share ⊕/dot notation on the wire,
// so in the palette they carry their name instead — otherwise CX and CCX are
// two identical ⊕ tiles.
const TILE_LABEL = { CX: 'CX', CY: 'CY', CZ: 'CZ', CCX: 'CCX', SWAP: 'SWAP', MEASURE: 'M' }

// Draggable gate sources, grouped by operation class. A tile carries only its
// symbol — the identifying mark — and the hover card carries the explanation.
export default function GatePalette({ numQubits, onAppend }) {
  const [hover, setHover] = useState(null) // { type, anchor }

  return (
    <div>
      {PALETTE_GROUPS.map(group => (
        <div key={group.label} className="cs-palette-group">
          <div className="cs-palette-label">{group.label}</div>

          <div className="cs-palette-grid">
            {group.gates.map(type => {
              const def = GATE_DEFS[type]
              const accent = gateColor(type).accent
              const disabled = def.controls + def.targets > numQubits
              const label = TILE_LABEL[type] || def.glyph

              return (
                <button
                  key={type}
                  disabled={disabled}
                  className="cs-gate"
                  style={{ '--_g': accent }}
                  title={`${def.label} — drag to a wire, or click to append`}
                  onPointerDown={e => {
                    if (disabled) return
                    armDrag(
                      { kind: 'new', size: def.controls + def.targets, type, glyph: def.glyph, accent },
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
                >
                  <span className={label.length > 2 ? 'cs-gate-sub' : undefined}>{label}</span>
                </button>
              )
            })}
          </div>
        </div>
      ))}

      {hover && <GateCard type={hover.type} anchor={hover.anchor} />}
    </div>
  )
}
