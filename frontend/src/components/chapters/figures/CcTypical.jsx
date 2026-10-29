import { useState } from 'react'
import { binomial, h2, typicalSet } from '../../../lib/info/coding.js'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import Axes from './DeAxes.jsx'
import { scales, svgStyle } from './deShared.js'

/**
 * Fig. - the typical set of n flips of a coin with P(1) = 0.1.
 *
 * Bars: the probability that the n flips hold k ones, against k/n. Cyan bars
 * are the typical shells: strings whose −(1/n) log2 P is within ε = 0.05 of
 * h(0.1). The readouts compare log2 of the number of typical strings with
 * n h(p), and give the typical set's total probability.
 */

const P = 0.1
const EPS = 0.05
const W = 280
const H = 150
const s = scales({ W, H, x0: 0, x1: 0.3, y0: 0, y1: 1 })

export default function CcTypical() {
  const [n, setN] = useState(100)
  const t = typicalSet(n, P, EPS)
  const ks = []
  for (let k = 0; k <= Math.floor(0.3 * n); k += 1) ks.push(k)
  const top = Math.max(...ks.map((k) => binomial(n, k, P)))
  const bw = Math.max(1, ((s.right - s.left) / (0.3 * n + 1)) * 0.8)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Number of flips" value={n} onChange={setN}
          options={[10, 100, 1000].map((v) => ({ value: v, label: `n = ${v.toLocaleString('en-US')}` }))} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Probability of k ones in ${n} flips. Typical shells k from ${t.kMin} to ${t.kMax}, total probability ${t.prob.toFixed(3)}.`}>
        <Axes s={s} xTicks={[0, 0.1, 0.2, 0.3]} xLabel="fraction of ones, k/n" fmtX={(v) => v.toFixed(1)} />
        {ks.map((k) => {
          const y = binomial(n, k, P) / top
          const typ = t.kMin !== null && k >= t.kMin && k <= t.kMax
          return (
            <rect key={k} x={s.sx(k / n) - bw / 2} y={s.sy(y)} width={bw} height={s.sy(0) - s.sy(y)}
              fill={typ ? 'var(--signal)' : 'var(--ch-accent)'} opacity={typ ? 0.9 : 0.4} />
          )
        })}
      </svg>

      <p className="fig-dm-readout">
        <span>Typical k: <b>{t.kMin} to {t.kMax}</b></span>
        <span>log<sub>2</sub> (typical strings): <b>{t.log2Count.toFixed(1)}</b></span>
        <span>n h(p): <b>{(n * h2(P)).toFixed(1)}</b></span>
        <span>P(typical): <b>{t.prob.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`n ${n}: typical set holds about 2 to the ${t.log2Count.toFixed(1)} strings with probability ${t.prob.toFixed(3)}.`} />
    </div>
  )
}
