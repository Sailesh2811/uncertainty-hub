import { useState } from 'react'
import { freeMassNoise, sqlFreeMass, optimalImprecision, MASSES } from '../../../lib/sensing/measurementTheory.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { svgStyle, scales } from './deShared.js'
import { sci } from './mtShared.js'

/**
 * Fig. - the standard quantum limit for a free mass.
 *
 * Both axes are in units of the SQL, √(ħτ/m), on log scales. Imprecision Δx
 * rises to the right; the back-action spread ħτ/(2mΔx) falls. Their sum in
 * quadrature (cyan) has its minimum, the SQL, where the two cross at
 * Δx = √(ħτ/2m). The slider moves the measurement strength by a factor of
 * ten either side.
 */

const W = 280
const H = 160
const lg = Math.log10

export default function MtSql() {
  const [key, setKey] = useState('mirror')
  const [step, setStep] = useState(0)
  const { m, tau } = MASSES[key]
  const a0 = optimalImprecision(m, tau)
  const q = sqlFreeMass(m, tau)
  const dx = a0 * 10 ** (step / 4)
  const n = freeMassNoise({ m, tau, dx })
  const s = scales({ W, H, padL: 30, padB: 26, x0: -2, x1: 1.5, y0: -2, y1: 1.5 })
  const curve = (f) => {
    let d = ''
    for (let i = 0; i <= 120; i += 1) {
      const u = -2 + (3.5 * i) / 120
      const r = freeMassNoise({ m, tau, dx: q * 10 ** u })
      d += `${i ? 'L' : 'M'}${s.sx(u).toFixed(1)} ${s.sy(lg(f(r) / q)).toFixed(1)}`
    }
    return d
  }
  const tick = (v) => (v === 0 ? '1' : `10${v < 0 ? '⁻' : ''}${['⁰', '¹', '²'][Math.abs(v)]}`)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div role="group" aria-label="Which mass" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {Object.entries(MASSES).map(([k, v]) => (
            <button key={k} type="button" className="btn-secondary btn-sm" aria-pressed={key === k} onClick={() => setKey(k)}>{v.label}</button>
          ))}
        </div>
        <OsSlider label="imprecision Δx, × optimum" value={step} min={-4} max={4} step={1} onChange={setStep}
          aria="Imprecision as a power of ten times the optimum, in quarter steps" show={(v) => (10 ** (v / 4)).toFixed(2)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Noise against imprecision in units of the standard quantum limit. Total now ${(n.total / q).toFixed(2)} times the limit.`}>
        <Axes s={s} xTicks={[-2, -1, 0, 1]} yTicks={[-2, -1, 0, 1]} fmtX={tick} fmtY={tick} xLabel="Δx in units of the SQL" yLabel="noise / SQL" />
        <path d={curve((r) => r.imprecision)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.5" strokeDasharray="4 3" />
        <path d={curve((r) => r.backAction)} fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeDasharray="4 3" />
        <path d={curve((r) => r.total)} fill="none" stroke="var(--signal)" strokeWidth="2" />
        <circle cx={s.sx(lg(dx / q))} cy={s.sy(lg(n.total / q))} r="4.5" fill="var(--signal)" />
        <text x={s.sx(-1.9)} y={s.sy(1.2)} fontSize="8" fill="var(--text-muted)">back-action</text>
        <text x={s.sx(0.7)} y={s.sy(1.2)} fontSize="8" fill="var(--ch-accent)">imprecision</text>
      </svg>
      <p className="fig-dm-readout">
        <span>SQL √(ħτ/m): <b>{sci(q)} m</b></span>
        <span>Imprecision: <b>{sci(n.imprecision)} m</b></span>
        <span>Back-action: <b>{sci(n.backAction)} m</b></span>
        <span>Total / SQL: <b>{(n.total / q).toFixed(2)}</b></span>
      </p>
      <SettledReadout text={`${MASSES[key].label}: total ${(n.total / q).toFixed(2)} times the standard quantum limit.`} />
    </div>
  )
}
