import { useState } from 'react'
import { cpwEffective, SILICON_EPS, halfWaveFrequency, modeShape } from '../../../lib/toolkit/waveEquation.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a half-wave transmission line resonator.
 *
 * A strip of metal of length L, open at both ends. The current must be zero
 * at an open end, the same boundary condition as the fixed string, so the
 * current in mode n is shaped like sin(nπx/L). The wave travels at
 * c/√ε_eff, slower than in vacuum because part of the field is in the
 * substrate. Readout: f_n = n c / (2 L √ε_eff).
 */

const W = 300
const H = 110
const PAD = 24
const svgStyle = { maxWidth: '22rem', display: 'block', margin: '0 auto', width: '100%' }
const SUBSTRATES = [
  { key: 'vac', label: 'Vacuum', eps: 1 },
  { key: 'si', label: 'Silicon line', eps: cpwEffective(SILICON_EPS) },
]

export default function WeResonator() {
  const [Lmm, setLmm] = useState(10)
  const [sub, setSub] = useState('si')
  const eps = SUBSTRATES.find((s) => s.key === sub).eps
  const L = Lmm / 1000
  const f = [1, 2, 3].map((n) => halfWaveFrequency(n, L, eps) / 1e9)
  const len = ((W - 2 * PAD) * Lmm) / 20
  const x0 = (W - len) / 2
  const pts = Array.from({ length: 81 }, (_, i) => i / 80)
  const curve = (n) => pts.map((s, i) => `${i ? 'L' : 'M'} ${(x0 + s * len).toFixed(1)} ${(50 - 26 * modeShape(n, s, 1)).toFixed(1)}`).join(' ')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>L (mm)</span>
          <input type="range" min="2" max="20" step="0.5" value={Lmm} onChange={(e) => setLmm(Number(e.target.value))}
            aria-label="Resonator length in millimetres" aria-valuetext={`${Lmm} mm`} />
          <b>{Lmm.toFixed(1)}</b>
        </label>
        <div className="fig-dm-row" role="group" aria-label="Substrate">
          {SUBSTRATES.map((s) => (
            <button key={s.key} type="button" className={`fig-dm-chip${s.key === sub ? ' is-on' : ''}`} aria-pressed={s.key === sub} onClick={() => setSub(s.key)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle} role="img"
        aria-label={`A resonator ${Lmm} millimetres long. Mode 1 at ${f[0].toFixed(2)} gigahertz.`}>
        <rect x={x0} y={78} width={len} height="8" fill="var(--text-secondary)" rx="1" />
        <path d={curve(1)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={curve(2)} fill="none" stroke="var(--ch-accent)" strokeDasharray="4 3" opacity="0.7" />
        <text x={x0} y={102} fontSize="9" textAnchor="middle" fill="var(--text-muted)">open</text>
        <text x={x0 + len} y={102} fontSize="9" textAnchor="middle" fill="var(--text-muted)">open</text>
        <text x={W - 4} y={14} fontSize="9" textAnchor="end" fill="var(--text-muted)">current, modes 1 and 2</text>
      </svg>
      <p className="fig-dm-readout">
        <span>ε<sub>eff</sub>: <b>{eps.toFixed(2)}</b></span>
        <span>f<sub>1</sub>: <b>{f[0].toFixed(2)} GHz</b></span>
        <span>f<sub>2</sub>: <b>{f[1].toFixed(2)} GHz</b></span>
        <span>f<sub>3</sub>: <b>{f[2].toFixed(2)} GHz</b></span>
      </p>
      <SettledReadout text={`Length ${Lmm} millimetres, effective permittivity ${eps.toFixed(2)}: mode 1 at ${f[0].toFixed(2)} gigahertz.`} />
    </div>
  )
}
