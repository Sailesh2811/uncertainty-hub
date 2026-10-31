import { useState } from 'react'
import { REG_TRAIN, REG_VALID, truth, polyErrors, polyValue } from '../../../lib/ml/statLearning.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { scales, svgStyle, path } from './deShared.js'

/**
 * Fig. - overfitting. Ten training points (filled) from sin(πx) plus noise,
 * forty validation points (hollow) from the same source. The accent curve
 * is the least-squares polynomial of the chosen degree, with ridge strength
 * λ; the dashed curve is sin(πx). Degree 3: errors 0.061 and 0.060. Degree
 * 9 passes through every training point (0.000) and misses the validation
 * points badly (2.238); λ = 0.01 brings it back to 0.047 and 0.053.
 */

const W = 260
const H = 170
const LAMBDAS = [0, 0.001, 0.01, 0.1]

export default function MlOverfit() {
  const [deg, setDeg] = useState(3)
  const [lam, setLam] = useState(0)
  const s = scales({ W, H, x0: -1.05, x1: 1.05, y0: -2, y1: 2 })
  const e = polyErrors(deg, lam)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Degree" value={deg} min={0} max={9} step={1} onChange={setDeg} aria="Polynomial degree" />
        <Chips label="Ridge strength" options={LAMBDAS.map((l) => ({ value: l, label: `λ = ${l}` }))} value={lam} onChange={setLam} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`A degree ${deg} fit with ridge strength ${lam}. Training error ${e.train.toFixed(3)}, validation error ${e.valid.toFixed(3)}.`}>
        <Axes s={s} xTicks={[-1, 0, 1]} yTicks={[-2, 0, 2]} xLabel="x" yLabel="y" fmtX={(v) => (v < 0 ? `−${-v}` : v)} fmtY={(v) => (v < 0 ? `−${-v}` : v)} />
        <path d={path(truth, -1, 1, s.sx, s.sy, 100)} fill="none" stroke="var(--text-muted)" strokeDasharray="4 3" />
        {REG_VALID.xs.map((x, i) => (
          <circle key={`v${x}`} cx={s.sx(x)} cy={s.sy(Math.max(-2, Math.min(2, REG_VALID.ys[i])))} r="2.2" fill="none" stroke="var(--text-secondary)" />
        ))}
        {REG_TRAIN.xs.map((x, i) => <circle key={`t${x}`} cx={s.sx(x)} cy={s.sy(REG_TRAIN.ys[i])} r="3.2" fill="var(--text-primary)" />)}
        <path d={path((x) => polyValue(e.w, x), -1, 1, s.sx, s.sy, 200, -2, 2)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
      </svg>
      <p className="fig-dm-readout">
        <span>Training error: <b>{e.train.toFixed(3)}</b></span>
        <span>Validation error: <b>{e.valid.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Degree ${deg}, ridge ${lam}: training error ${e.train.toFixed(3)}, validation error ${e.valid.toFixed(3)}.`} />
    </div>
  )
}
