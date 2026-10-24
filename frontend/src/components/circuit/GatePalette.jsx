import { useState } from 'react'
import { createPortal } from 'react-dom'
import { PALETTE_GROUPS, GATE_DEFS, gateColor } from '../../lib/quantum/gates.js'
import { gateDisplayMatrix } from '../../lib/quantum/analysis.js'
import RichMathText from '../RichMathText.jsx'
import { armDrag, consumeClickSuppression } from './dragBus.js'

// Catalogue entry shown on hover: name, operator, what it does, an example.
function GateCard({ type, anchor }) {
  const def = GATE_DEFS[type]
  if (!def || !anchor) return null
  const matrix = gateDisplayMatrix({ type, params: [Math.PI / 2], targets: [0], controls: [] })
  const top = Math.max(8, Math.min(anchor.top, window.innerHeight - 250))
  // Flip to the left of the tile when the card would run off the right edge.
  const CARD_W = 256
  const left = anchor.right + 12 + CARD_W > window.innerWidth
    ? Math.max(8, anchor.left - CARD_W - 12)
    : anchor.right + 12

  // Portalled to <body>: .sandbox-page is a CSS container (container-type),
  // which makes it a containing block for position:fixed descendants — a card
  // rendered in place would be offset by the page's origin instead of the
  // viewport's, landing well below and right of the tile it describes.
  return createPortal(
    <div className="cs-gatecard" style={{ left, top }}>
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
    </div>,
    document.body,
  )
}

// What a tile is labelled with. A gate whose glyph is unique to it (H, X, RZ)
// wears its glyph; the controlled family all share ⊕/dot notation on the wire,
// so in the palette they carry their name instead — otherwise CX and CCX are
// two identical ⊕ tiles.
const TILE_LABEL = { CX: 'CX', CY: 'CY', CZ: 'CZ', CCX: 'CCX', SWAP: 'SWAP', MEASURE: 'M' }

// Draggable gate sources, grouped by operation class. A tile carries only its
// symbol — the identifying mark — and the hover card carries the explanation.
// Layout is set by the container the palette is mounted in (.cs-palette-strip
// gives it a horizontal strip; the older side rail stacked groups vertically).
// `only` narrows it to a list of gate types (a review drill offers the few its
// answer needs); a group left empty is not drawn.
export default function GatePalette({ numQubits, onAppend, only }) {
  const [hover, setHover] = useState(null) // { type, anchor }
  const groups = only
    ? PALETTE_GROUPS
      .map(group => ({ ...group, gates: group.gates.filter(type => only.includes(type)) }))
      .filter(group => group.gates.length)
    : PALETTE_GROUPS

  return (
    <div className="cs-palette-inner">
      {groups.map(group => (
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
                  type="button"
                  disabled={disabled}
                  className="cs-gate"
                  style={{ '--_g': accent }}
                  // The tile shows only its symbol; the name says what it is
                  // and what a click does. It keeps the visible symbol first,
                  // so a voice user can still say "click H".
                  aria-label={`${label}, ${def.label}. Add at the end of the circuit${disabled ? `. Needs ${def.controls + def.targets} qubits` : ''}`}
                  title={`${def.label}, drag to a wire, or click to append`}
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
                  // The catalogue card is reachable by keyboard too, not
                  // only by hover.
                  onFocus={e => setHover({ type, anchor: e.currentTarget.getBoundingClientRect() })}
                  onBlur={() => setHover(h => (h?.type === type ? null : h))}
                  onKeyDown={e => { if (e.key === 'Escape') setHover(null) }}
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

// The shortcut cheatsheet used to live at the foot of the palette rail.
// With the palette pulled up into a horizontal strip there is no natural
// spot for a vertical dl inside it, so the sandbox mounts this component
// below the composer as its own collapsible affordance instead.
//
// Down there it was easy to miss, so the sandbox can also open it from a
// button on the Composer's title row or the ? key: pass `open`, `onToggle`
// and a `detailsRef` to control it. Left uncontrolled it behaves as before.
export function GateShortcuts({ open, onToggle, detailsRef }) {
  const controlled = typeof open === 'boolean'
  return (
    <details
      ref={detailsRef}
      id="cs-shortcuts"
      className="cs-keys-details"
      {...(controlled ? { open } : {})}
      onToggle={e => { if (controlled && e.currentTarget.open !== open) onToggle?.(e.currentTarget.open) }}
    >
      <summary>Keyboard shortcuts</summary>
      <dl className="cs-keys">
        <div><dt>Click tile</dt><dd>append on the selected gate's wire, else q0</dd></div>
        <div><dt>Drag tile</dt><dd>drop on a wire</dd></div>
        <div><dt>Double-click gate</dt><dd>remove it</dd></div>
        <div><dt>Tab / ↑↓←→</dt><dd>focus and nudge a gate</dd></div>
        <div><dt>Del</dt><dd>remove the selection</dd></div>
        <div><dt>Esc</dt><dd>deselect, then leave step-through</dd></div>
        <div><dt>Shift+click</dt><dd>add a gate to the selection, or drag on empty canvas to select a group</dd></div>
        <div><dt>Ctrl+A</dt><dd>select every gate</dd></div>
        <div><dt>Ctrl+D</dt><dd>duplicate the selection</dd></div>
        <div><dt>Ctrl+C / Ctrl+V</dt><dd>copy / paste the selection, layout kept</dd></div>
        <div><dt>Ctrl+Z / Ctrl+Y</dt><dd>undo / redo</dd></div>
        <div><dt>[ / ]</dt><dd>step back / forward through the circuit</dd></div>
        <div><dt>Click a step number</dt><dd>show the state after that step</dd></div>
        <div><dt>?</dt><dd>show or hide this list</dd></div>
      </dl>
    </details>
  )
}
