import { useState } from 'react'
import { anharmonicLevel, transition } from '../../../lib/qm/harmonicOscillator.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - why an anharmonic oscillator can be a qubit.
 *
 * Left: a harmonic oscillator, every gap the same, so a drive at f01 also
 * climbs to |2⟩, |3⟩ … Right: levels f_n = n f01 + (α/2) n(n − 1). Each gap
 * is α smaller than the one below, so a drive tuned to f01 misses f12.
 * f01 = 5 GHz; drag α.
 */

const W = 280
const H = 170
const F01 = 5
const svgStyle = { maxWidth: '22rem', display: 'block', margin: '0 auto', width: '100%' }
const sy = (f) => H - 16 - ((H - 30) * f) / 16

function Ladder({ x, levels, label, colour }) {
  return (
    <g>
      {levels.map((f, n) => (
        <g key={n}>
          <line x1={x} y1={sy(f)} x2={x + 80} y2={sy(f)} stroke={colour} strokeWidth="2" />
          <text x={x - 4} y={sy(f) + 3} fontSize="8" textAnchor="end" fill="var(--text-secondary)" fontFamily="var(--font-mono)">{`|${n}⟩`}</text>
        </g>
      ))}
      <text x={x + 40} y={12} fontSize="8.5" textAnchor="middle" fill="var(--text-secondary)">{label}</text>
    </g>
  )
}

export default function HoAnharmonic() {
  const [mhz, setMhz] = useState(-250)
  const a = mhz / 1000
  const harm = [0, 1, 2, 3].map((n) => anharmonicLevel(n, F01, 0))
  const anh = [0, 1, 2, 3].map((n) => anharmonicLevel(n, F01, a))
  const gaps = [0, 1, 2].map((n) => transition(n, F01, a))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>α (MHz)</span>
          <input type="range" min="-400" max="0" step="50" value={mhz} onChange={(e) => setMhz(Number(e.target.value))}
            aria-label="Anharmonicity alpha in megahertz" aria-valuetext={`${mhz} megahertz`} />
          <b>{mhz < 0 ? `−${-mhz}` : mhz}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle} role="img"
        aria-label={`Anharmonicity ${mhz} megahertz: transitions ${gaps.map((g) => g.toFixed(2)).join(', ')} gigahertz.`}>
        <Ladder x={36} levels={harm} label="Harmonic" colour="var(--text-muted)" />
        <Ladder x={170} levels={anh} label="Anharmonic" colour="var(--ch-accent)" />
        {gaps.map((g, n) => (
          <text key={n} x={256} y={(sy(anh[n]) + sy(anh[n + 1])) / 2 + 3} fontSize="8" fill="var(--signal)" fontFamily="var(--font-mono)">{g.toFixed(2)}</text>
        ))}
        {[0, 1, 2].map((n) => (
          <text key={n} x={122} y={(sy(harm[n]) + sy(harm[n + 1])) / 2 + 3} fontSize="8" fill="var(--text-muted)" fontFamily="var(--font-mono)">5.00</text>
        ))}
        <text x={W - 4} y={H - 3} fontSize="7.5" textAnchor="end" fill="var(--text-muted)">gaps in GHz</text>
      </svg>

      <p className="fig-dm-readout">
        <span>f01: <b>{gaps[0].toFixed(2)} GHz</b></span>
        <span>f12: <b>{gaps[1].toFixed(2)} GHz</b></span>
        <span>f23: <b>{gaps[2].toFixed(2)} GHz</b></span>
      </p>
      <SettledReadout text={`Anharmonicity ${mhz} megahertz: f01 ${gaps[0].toFixed(2)}, f12 ${gaps[1].toFixed(2)} gigahertz.`} />
    </div>
  )
}
