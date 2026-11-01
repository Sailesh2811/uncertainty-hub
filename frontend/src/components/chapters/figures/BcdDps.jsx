import { useState } from 'react'
import { dpsBits } from '../../../lib/qcomm/protocols.js'
import { svgStyle } from './snScales.js'
import { DPS_TRAIN } from './bcdShared.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a DPS pulse train and the bits Bob reads.
 *
 * Eight weak pulses, each with phase 0 or π; press a pulse to flip its
 * phase. Bob's interferometer delays one arm by one pulse period, so each
 * pulse meets the one before it: equal phases send the photon to D1 (bit
 * 0), opposite phases to D2 (bit 1). Flipping one pulse flips the two bits
 * it takes part in, because each pulse belongs to two neighbouring pairs.
 */

const X0 = 18
const DX = 28
const PI = 'π'

export default function BcdDps() {
  const [train, setTrain] = useState(DPS_TRAIN)
  const bits = dpsBits(train.map((t) => t * Math.PI))
  const flip = (i) => setTrain(train.map((t, j) => (j === i ? 1 - t : t)))
  const label = (t) => (t ? PI : '0')
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Pulse phases">
        {train.map((t, i) => (
          <button key={i} type="button" className={`fig-dm-chip${t ? ' is-on' : ''}`} aria-pressed={Boolean(t)}
            aria-label={`Pulse ${i + 1}, phase ${label(t)}`} onClick={() => flip(i)}>
            {label(t)}
          </button>
        ))}
      </div>
      <svg viewBox="0 0 250 80" style={svgStyle(20)} role="img"
        aria-label={`Phases ${train.map(label).join(' ')} give the bits ${bits.join(' ')}.`}>
        {train.map((t, i) => (
          <g key={i}>
            <rect x={X0 + i * DX - 5} y={14} width={10} height={20} fill={t ? 'var(--ch-accent, var(--accent))' : 'none'} stroke="var(--ch-accent, var(--accent))" />
            <text x={X0 + i * DX} y={10} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">{label(t)}</text>
          </g>
        ))}
        {bits.map((b, i) => (
          <g key={i}>
            <text x={X0 + i * DX + DX / 2} y={52} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{b ? 'D2' : 'D1'}</text>
            <text x={X0 + i * DX + DX / 2} y={66} fontSize="10" textAnchor="middle" fill="var(--text-primary)">{b}</text>
          </g>
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>Bits: <b>{bits.join(' ')}</b></span>
        <span>Ones: <b>{bits.filter(Boolean).length} of {bits.length}</b></span>
      </p>
      <SettledReadout text={`Bob reads ${bits.join(' ')}.`} />
    </div>
  )
}
