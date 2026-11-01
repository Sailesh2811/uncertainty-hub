import { useMemo, useState } from 'react'
import { gaussianEnergy, bestGaussian, exactGround } from '../../../lib/qm/approximation.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - a Gaussian trial of width b for H = p²/2 + k x²/2 + λx⁴.
 *
 * The curve is ⟨H⟩(b) = 1/(4b²) + k b²/4 + 3λb⁴/4. The dashed line is the
 * exact ground energy, by diagonalisation. The curve never dips below the
 * line, as the variational principle promises, and its lowest point is the
 * best estimate this family of trials can give.
 */

const TRIALS = {
  quartic: { label: 'x⁴ alone', k: 0, lam: 1 },
  anharmonic: { label: 'x²/2 + 0.1x⁴', k: 1, lam: 0.1 },
  harmonic: { label: 'x²/2', k: 1, lam: 0 },
}

const W = 280
const H = 180
const s = scales({ W, H, x0: 0.3, x1: 2, y0: 0, y1: 2 })

export default function AmTrialWidth() {
  const [key, setKey] = useState('quartic')
  const [b, setB] = useState(1)
  const { k, lam } = TRIALS[key]
  const exact = useMemo(() => exactGround(k, lam, 60), [k, lam])
  const best = useMemo(() => bestGaussian(k, lam), [k, lam])
  const e = gaussianEnergy(b, k, lam)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div role="group" aria-label="Potential" className="fig-dm-slider">
          <span>V(x)</span>
          {Object.entries(TRIALS).map(([id, t]) => (
            <button key={id} type="button" className="btn-secondary btn-sm" aria-pressed={key === id} onClick={() => setKey(id)}>{t.label}</button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>b</span>
          <input type="range" min="0.3" max="2" step="0.01" value={b} onChange={(ev) => setB(Number(ev.target.value))}
            aria-label="Trial width b" aria-valuetext={b.toFixed(2)} />
          <b>{b.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Width ${b.toFixed(2)}: trial energy ${e.toFixed(4)}; the best width ${best.b.toFixed(3)} gives ${best.E.toFixed(4)}, against the exact ${exact.toFixed(4)}.`}>
        <Axes s={s} xTicks={[0.5, 1, 1.5, 2]} yTicks={[0, 0.5, 1, 1.5, 2]} xLabel="width b" yLabel="⟨H⟩" />
        <line x1={s.left} y1={s.sy(exact)} x2={s.right} y2={s.sy(exact)} stroke="var(--signal)" strokeDasharray="4 3" />
        <path d={path((x) => gaussianEnergy(x, k, lam), 0.3, 2, s.sx, s.sy, 200, 0, 2)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={s.sx(best.b)} cy={s.sy(best.E)} r="2.5" fill="var(--text-primary)" />
        {e <= 2 && <circle cx={s.sx(b)} cy={s.sy(e)} r="3.5" fill="var(--signal)" />}
      </svg>

      <p className="fig-dm-readout">
        <span>⟨H⟩ at b: <b>{e.toFixed(4)}</b></span>
        <span>Best: <b>{best.E.toFixed(4)}</b> at b = <b>{best.b.toFixed(3)}</b></span>
        <span>Exact: <b>{exact.toFixed(4)}</b></span>
      </p>
      <SettledReadout text={`Width ${b.toFixed(2)}: trial energy ${e.toFixed(4)}; exact ground ${exact.toFixed(4)}.`} />
    </div>
  )
}
