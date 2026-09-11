/**
 * QpuStackFigure — a hand-drawn, CSS-animated cutaway of the QPU stack:
 * control electronics on top, a coax bundle running down through a
 * radiation shield, past the readout amplifier and the cooling stage, to
 * the chip itself. Same idea as CoverScene.jsx on the Overview page (a
 * scene built from SVG shapes and CSS keyframes, not a 3D asset) — chosen
 * because the reused Cryostat3D replica wasn't reading well at this panel's
 * size, and a diagram whose geometry is authored in SVG user-space scales
 * to any container width without the framing problems a camera does.
 *
 * Every part is a real click target, not decoration: clicking the rack,
 * the readout plate, the cooling stage or the chip arms/places/clears that
 * exact slot, same as the buttons in the side list. Each part's `is-*`
 * class is keyed by its own state (`key={state}` below), so every answer
 * change — correct, wrong, or cleared — remounts that part's inner group
 * and its CSS `animation` genuinely replays instead of sitting frozen after
 * the first run.
 */

import Part from './FigurePart.jsx'

const VIEW_W = 320
const VIEW_H = 340

const PARTS = {
  control: { num: 1, label: 'CONTROL' },
  readout: { num: 2, label: 'READOUT' },
  cooling: { num: 3, label: 'COOLING' },
  qubit: { num: 4, label: 'QPU' },
}

function partState(slots, placements, roleId) {
  const slot = slots.find(s => s.id === roleId)
  if (!slot) return 'empty'
  const placedId = placements[slot.id]
  if (!placedId) return 'empty'
  return placedId === slot.correctComponent ? 'correct' : 'wrong'
}

export default function QpuStackFigure({ slots, placements, armedRole, hoverSlotId, onPartClick, onHoverPart }) {
  const state = {
    control: partState(slots, placements, 'control'),
    readout: partState(slots, placements, 'readout'),
    cooling: partState(slots, placements, 'cooling'),
    qubit: partState(slots, placements, 'qubit'),
  }
  const correctCount = Object.values(state).filter(s => s === 'correct').length
  const findSlot = id => slots.find(s => s.id === id)

  return (
    <svg
      className="qr-hardware-figure"
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      role="img"
      aria-label="The stack's four roles, drawn as a cutaway of the machine they belong to"
      style={{ '--qh-power': correctCount / 4 }}
    >
      {/* ── Radiation shield: architectural context only, never interactive ── */}
      <rect className="qh-shield" x="40" y="64" width="220" height="244" rx="95" ry="95" />

      {/* ── Coax bundle: control's wiring, carries a live-signal animation
            once the control slot is solved ── */}
      <g className={`qh-coax-bundle${state.control === 'correct' ? ' is-live' : ''}`}>
        {[110, 122, 134, 146, 158, 170, 182, 194].map(x => (
          <path key={x} className="qh-coax" d={`M ${x} 48 C ${x} 140, 150 210, 150 264`} />
        ))}
      </g>

      {/* ── 1. Control electronics — external rack, top ── */}
      <Part
        role="control"
        slotLabel={findSlot('control')?.label}
        num={PARTS.control.num}
        label={PARTS.control.label}
        state={state.control}
        hover={hoverSlotId === 'control'}
        armable={armedRole === 'control'}
        hitBox={{ x: 90, y: 4, w: 120, h: 48 }}
        badge={{ x: 222, y: 20 }}
        onClick={() => onPartClick('control')}
        onHover={onHoverPart}
      >
        <rect className="qh-shape" x="95" y="8" width="110" height="40" rx="4" />
        <line className="qh-rack-line" x1="95" y1="22" x2="205" y2="22" />
        <line className="qh-rack-line" x1="95" y1="35" x2="205" y2="35" />
      </Part>

      {/* ── 2. Readout amplifier — first plate inside the shield ── */}
      <Part
        role="readout"
        slotLabel={findSlot('readout')?.label}
        num={PARTS.readout.num}
        label={PARTS.readout.label}
        state={state.readout}
        hover={hoverSlotId === 'readout'}
        armable={armedRole === 'readout'}
        hitBox={{ x: 66, y: 100, w: 168, h: 44 }}
        badge={{ x: 236, y: 122 }}
        onClick={() => onPartClick('readout')}
        onHover={onHoverPart}
      >
        <ellipse className="qh-shape" cx="150" cy="122" rx="78" ry="13" />
      </Part>

      {/* ── 3. Cooling stage — dilution column + its plate ── */}
      <Part
        role="cooling"
        slotLabel={findSlot('cooling')?.label}
        num={PARTS.cooling.num}
        label={PARTS.cooling.label}
        state={state.cooling}
        hover={hoverSlotId === 'cooling'}
        armable={armedRole === 'cooling'}
        hitBox={{ x: 82, y: 156, w: 136, h: 68 }}
        badge={{ x: 222, y: 208 }}
        onClick={() => onPartClick('cooling')}
        onHover={onHoverPart}
      >
        <rect className="qh-shape" x="130" y="160" width="40" height="44" rx="16" />
        <ellipse className="qh-shape" cx="150" cy="208" rx="64" ry="12" />
      </Part>

      {/* ── 4. Qubit chip — mixing chamber, the coldest and last stage ── */}
      <Part
        role="qubit"
        slotLabel={findSlot('qubit')?.label}
        num={PARTS.qubit.num}
        label={PARTS.qubit.label}
        state={state.qubit}
        hover={hoverSlotId === 'qubit'}
        armable={armedRole === 'qubit'}
        hitBox={{ x: 92, y: 254, w: 116, h: 40 }}
        badge={{ x: 210, y: 278 }}
        onClick={() => onPartClick('qubit')}
        onHover={onHoverPart}
      >
        <ellipse className="qh-shape" cx="150" cy="278" rx="52" ry="10" />
        <rect className="qh-chip" x="136" y="262" width="28" height="18" rx="3" />
      </Part>
    </svg>
  )
}
