import { useState } from 'react'
import { STRING, stringSpeed, modeFrequency, modeWavelength, modeShape, modeNodes } from '../../../lib/toolkit/waveEquation.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the normal modes of a string fixed at both ends.
 *
 * Mode n is sin(nπx/L): n half wavelengths between the ends, n − 1 interior
 * nodes (points that never move). The solid and dashed curves are the two
 * extremes of its swing. Readout: f_n = n c / 2L and λ_n = 2L/n on the
 * chapter's string (0.6 m, 300 m/s): 250, 500, 750, 1000 Hz.
 */

const { L } = STRING
const c = stringSpeed(STRING.T, STRING.mu)
const W = 300
const H = 130
const PAD = 22
const sx = (x) => PAD + ((W - 2 * PAD) * x) / L
const sy = (u) => H / 2 - 42 * u
const svgStyle = { maxWidth: '22rem', display: 'block', margin: '0 auto', width: '100%' }
const xs = Array.from({ length: 161 }, (_, i) => (i * L) / 160)

export default function WeModes() {
  const [n, setN] = useState(3)
  const shape = (s) => xs.map((x, i) => `${i ? 'L' : 'M'} ${sx(x).toFixed(1)} ${sy(s * modeShape(n, x, L)).toFixed(1)}`).join(' ')
  const nodes = modeNodes(n, L)
  const f = modeFrequency(n, c, L)
  const lam = modeWavelength(n, L)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Mode number">
        {[1, 2, 3, 4].map((k) => (
          <button key={k} type="button" className={`fig-dm-chip${k === n ? ' is-on' : ''}`} aria-pressed={k === n} onClick={() => setN(k)}>
            n = {k}
          </button>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle} role="img"
        aria-label={`Mode ${n}: ${n} half wavelengths between the ends and ${nodes.length} interior nodes.`}>
        <line x1={sx(0)} y1={H / 2} x2={sx(L)} y2={H / 2} stroke="var(--border)" />
        <path d={shape(-1)} fill="none" stroke="var(--ch-accent)" strokeDasharray="4 3" opacity="0.7" />
        <path d={shape(1)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(0)} cy={H / 2} r="3" fill="var(--text-primary)" />
        <circle cx={sx(L)} cy={H / 2} r="3" fill="var(--text-primary)" />
        {nodes.map((x) => <circle key={x} cx={sx(x)} cy={H / 2} r="3.5" fill="var(--signal)" />)}
        <text x={sx(0)} y={H - 6} fontSize="9" textAnchor="middle" fill="var(--text-muted)">0</text>
        <text x={sx(L)} y={H - 6} fontSize="9" textAnchor="middle" fill="var(--text-muted)">0.6 m</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Frequency f<sub>n</sub>: <b>{f.toFixed(0)} Hz</b></span>
        <span>Wavelength λ<sub>n</sub>: <b>{lam.toFixed(2)} m</b></span>
        <span>Interior nodes: <b>{nodes.length}</b></span>
      </p>
      <SettledReadout text={`Mode ${n}: ${f.toFixed(0)} hertz, wavelength ${lam.toFixed(2)} metres, ${nodes.length} interior nodes.`} />
    </div>
  )
}
