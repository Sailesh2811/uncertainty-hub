import { useState } from 'react'
import { boxPsi, boxProbability, BOX, gaussianDensity, gaussianProbability, gaussianDeltaP } from '../../../lib/qm/postulates.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'
import { f } from './pdShared.js'

/**
 * Fig. - a wavefunction ψ(x) = ⟨x|ψ⟩ and its probability density.
 *
 * The curve is |ψ(x)|² on 0 ≤ x ≤ 1 (units of length L = 1, ħ = 1). The
 * shaded area between a and b is the probability of finding the particle
 * there. The box state √2 sin(πx) has Δx Δp = 0.568, above ½; a Gaussian
 * packet of width σ = 0.1 meets the bound exactly.
 */

const SIGMA = 0.1
const SHAPES = {
  box: {
    label: 'Box state √2 sin(πx)',
    density: (x) => boxPsi(x) ** 2,
    prob: (a, b) => boxProbability(a, b),
    dx: BOX.deltaX,
    dp: BOX.deltaP,
  },
  gauss: {
    label: 'Gaussian, σ = 0.1',
    density: (x) => gaussianDensity(x, 0.5, SIGMA),
    prob: (a, b) => gaussianProbability(a, b, 0.5, SIGMA),
    dx: SIGMA,
    dp: gaussianDeltaP(SIGMA),
  },
}
const W = 280
const H = 160
const s = scales({ W, H, x0: 0, x1: 1, y0: 0, y1: 4.2 })

export default function PdWavefunction() {
  const [k, setK] = useState('box')
  const [a, setA] = useState(0)
  const [b, setB] = useState(0.25)
  const shape = SHAPES[k]
  const lo = Math.min(a, b)
  const hi = Math.max(a, b)
  const p = shape.prob(lo, hi)
  let area = `M ${s.sx(lo)} ${s.sy(0)}`
  for (let i = 0; i <= 60; i += 1) {
    const x = lo + ((hi - lo) * i) / 60
    area += ` L ${s.sx(x).toFixed(1)} ${s.sy(shape.density(x)).toFixed(1)}`
  }
  area += ` L ${s.sx(hi)} ${s.sy(0)} Z`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Wavefunction">
          {Object.entries(SHAPES).map(([key, v]) => (
            <button key={key} type="button" className={`fig-dm-chip${k === key ? ' is-on' : ''}`} aria-pressed={k === key} onClick={() => setK(key)}>{v.label}</button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>a</span>
          <input type="range" min="0" max="1" step="0.05" value={a} onChange={(e) => setA(Number(e.target.value))}
            aria-label="Left end a" aria-valuetext={a.toFixed(2)} />
          <b>{a.toFixed(2)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>b</span>
          <input type="range" min="0" max="1" step="0.05" value={b} onChange={(e) => setB(Number(e.target.value))}
            aria-label="Right end b" aria-valuetext={b.toFixed(2)} />
          <b>{b.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Probability between ${lo.toFixed(2)} and ${hi.toFixed(2)} is ${f(p)}.`}>
        <Axes s={s} xTicks={[0, 0.25, 0.5, 0.75, 1]} yTicks={[0, 2, 4]} xLabel="x" yLabel="|ψ(x)|²" />
        <path d={area} fill="var(--signal)" opacity="0.25" />
        <path d={path(shape.density, 0, 1, s.sx, s.sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
      </svg>

      <p className="fig-dm-readout">
        <span>P({lo.toFixed(2)} ≤ x ≤ {hi.toFixed(2)}) = <b>{f(p)}</b></span>
        <span>Δx = <b>{f(shape.dx)}</b></span>
        <span>Δp = <b>{f(shape.dp, 2)}</b> ħ</span>
        <span>Δx Δp = <b>{f(shape.dx * shape.dp)}</b> ħ</span>
      </p>
      <SettledReadout text={`${shape.label}: probability between ${lo.toFixed(2)} and ${hi.toFixed(2)} is ${f(p)}.`} />
    </div>
  )
}
