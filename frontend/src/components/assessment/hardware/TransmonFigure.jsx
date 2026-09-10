/**
 * TransmonFigure — a hand-drawn, CSS-animated chip layout: a ground plane,
 * two interdigitated capacitor islands facing each other across a gap, a
 * Josephson junction bridging that gap, a coupling capacitor running out to
 * a readout resonator, and a flux-bias loop near the junction. Same
 * construction as QpuStackFigure.jsx (shared FigurePart.jsx, `key={state}`
 * so a part's CSS `animation` replays on every answer change) — this is the
 * chip-level counterpart, next to TransmonCircuit.jsx's equivalent-circuit
 * reference diagram.
 *
 * Deliberately stylised, not a photolithography-accurate layout — same
 * reasoning as the stack figure: legible as "this part plays this role"
 * without needing to teach mask design.
 */

import Part from './FigurePart.jsx'

const VIEW_W = 340
const VIEW_H = 240

const PARTS = {
  ground: { num: 1, label: 'GROUND' },
  capacitor: { num: 2, label: 'CAPACITOR' },
  junction: { num: 3, label: 'JUNCTION' },
  'readout-coupler': { num: 4, label: 'READOUT' },
  'flux-line': { num: 5, label: 'FLUX LINE' },
}

const LEFT_FINGER_Y = [74, 96, 118, 140]
const RIGHT_FINGER_Y = [85, 107, 129, 151]

function partState(slots, placements, roleId) {
  const slot = slots.find(s => s.id === roleId)
  if (!slot) return 'empty'
  const placedId = placements[slot.id]
  if (!placedId) return 'empty'
  return placedId === slot.correctComponent ? 'correct' : 'wrong'
}

export default function TransmonFigure({ slots, placements, armedRole, hoverSlotId, onPartClick, onHoverPart }) {
  const roleIds = Object.keys(PARTS)
  const state = Object.fromEntries(roleIds.map(id => [id, partState(slots, placements, id)]))
  const correctCount = Object.values(state).filter(s => s === 'correct').length
  const findSlot = id => slots.find(s => s.id === id)

  return (
    <svg
      className="qr-hardware-figure"
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      role="img"
      aria-label="A transmon qubit's chip layout: the ground plane, the shunt capacitor, the Josephson junction, the readout coupler and the flux line"
      style={{ '--qh-power': correctCount / roleIds.length }}
    >
      {/* ── 1. Ground plane — sits behind everything else, still a real
            click target of its own ── */}
      <Part
        role="ground"
        slotLabel={findSlot('ground')?.label}
        num={PARTS.ground.num}
        label={PARTS.ground.label}
        state={state.ground}
        hover={hoverSlotId === 'ground'}
        armable={armedRole === 'ground'}
        hitBox={{ x: 14, y: 14, w: 312, h: 212 }}
        badge={{ x: 28, y: 28 }}
        onClick={() => onPartClick('ground')}
        onHover={onHoverPart}
      >
        <rect className="qh-shape qh-ground" x="14" y="14" width="312" height="212" rx="6" />
      </Part>

      {/* ── 2. Shunt capacitor — two interdigitated islands facing a gap ── */}
      <Part
        role="capacitor"
        slotLabel={findSlot('capacitor')?.label}
        num={PARTS.capacitor.num}
        label={PARTS.capacitor.label}
        state={state.capacitor}
        hover={hoverSlotId === 'capacitor'}
        armable={armedRole === 'capacitor'}
        hitBox={{ x: 85, y: 65, w: 149, h: 112 }}
        badge={{ x: 95, y: 205 }}
        onClick={() => onPartClick('capacitor')}
        onHover={onHoverPart}
      >
        <rect className="qh-shape" x="92" y="68" width="10" height="104" rx="2" />
        {LEFT_FINGER_Y.map(y => (
          <rect key={y} className="qh-shape" x="102" y={y} width="26" height="8" rx="2" />
        ))}
        <rect className="qh-shape" x="224" y="68" width="10" height="104" rx="2" />
        {RIGHT_FINGER_Y.map(y => (
          <rect key={y} className="qh-shape" x="196" y={y} width="28" height="8" rx="2" />
        ))}
      </Part>

      {/* ── 3. Josephson junction — bridges the gap between the islands ── */}
      <Part
        role="junction"
        slotLabel={findSlot('junction')?.label}
        num={PARTS.junction.num}
        label={PARTS.junction.label}
        state={state.junction}
        hover={hoverSlotId === 'junction'}
        armable={armedRole === 'junction'}
        hitBox={{ x: 138, y: 94, w: 52, h: 52 }}
        badge={{ x: 250, y: 115 }}
        onClick={() => onPartClick('junction')}
        onHover={onHoverPart}
      >
        <rect className="qh-shape" x="148" y="104" width="32" height="32" rx="3" />
        <line className="qh-rack-line" x1="152" y1="108" x2="176" y2="132" />
        <line className="qh-rack-line" x1="152" y1="132" x2="176" y2="108" />
      </Part>

      {/* ── 4. Readout coupler — a coupling cap feeding a meandered
            resonator, running off toward the edge of the chip ── */}
      <Part
        role="readout-coupler"
        slotLabel={findSlot('readout-coupler')?.label}
        num={PARTS['readout-coupler'].num}
        label={PARTS['readout-coupler'].label}
        state={state['readout-coupler']}
        hover={hoverSlotId === 'readout-coupler'}
        armable={armedRole === 'readout-coupler'}
        hitBox={{ x: 205, y: 5, w: 125, h: 70 }}
        badge={{ x: 285, y: 60 }}
        onClick={() => onPartClick('readout-coupler')}
        onHover={onHoverPart}
      >
        <line className="qh-rack-line" x1="229" y1="68" x2="229" y2="30" />
        <rect className="qh-shape" x="220" y="22" width="18" height="10" rx="2" />
        <path className="qh-rack-line" d="M229,22 L260,22 L260,12 L290,12 L290,22 L320,22" fill="none" />
      </Part>

      {/* ── 5. Flux bias line — an inductive loop near the junction, wired
            off to the edge ── */}
      <Part
        role="flux-line"
        slotLabel={findSlot('flux-line')?.label}
        num={PARTS['flux-line'].num}
        label={PARTS['flux-line'].label}
        state={state['flux-line']}
        hover={hoverSlotId === 'flux-line'}
        armable={armedRole === 'flux-line'}
        hitBox={{ x: 30, y: 140, w: 170, h: 40 }}
        badge={{ x: 45, y: 178 }}
        onClick={() => onPartClick('flux-line')}
        onHover={onHoverPart}
      >
        <rect className="qh-shape qh-shape--ring" x="145" y="150" width="38" height="20" rx="8" />
        <line className="qh-rack-line" x1="145" y1="160" x2="66" y2="160" />
        <circle className="qh-shape" cx="60" cy="160" r="4" />
      </Part>
    </svg>
  )
}
