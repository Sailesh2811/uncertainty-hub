import { useState } from 'react'
import { berFromQ } from '../../../lib/comm/receivers.js'
import OsSlider from './OsSlider.jsx'
import { svgStyle, scales, path } from './deShared.js'
import { num, berText } from './rxShared.js'

/**
 * Fig. - From noise to errors. The decision sample of a 0 and of a 1 each
 * scatters as a Gaussian. With equal noise σ on both and the threshold
 * halfway, Q = (I1 − I0)/(2σ) and each level is Q standard deviations from
 * the threshold. The shaded tails past the threshold are the errors; the
 * bit error rate is ½ erfc(Q/√2).
 */

const W = 280
const H = 150
const gauss = (x, m, sg) => Math.exp(-((x - m) ** 2) / (2 * sg * sg))

export default function RxQ() {
  const [q, setQ] = useState(3)
  const sg = 1 / (2 * q)
  const s = scales({ W, H, padL: 10, padR: 10, padT: 12, padB: 24, x0: -0.6, x1: 1.6, y0: 0, y1: 1.15 })
  const tail = (m, from, to) => {
    let d = `M${s.sx(from).toFixed(1)} ${s.sy(0).toFixed(1)}`
    for (let i = 0; i <= 60; i += 1) {
      const x = from + ((to - from) * i) / 60
      d += `L${s.sx(x).toFixed(1)} ${s.sy(gauss(x, m, sg)).toFixed(1)}`
    }
    return `${d}L${s.sx(to).toFixed(1)} ${s.sy(0).toFixed(1)}Z`
  }

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Q" value={q} min={1} max={7} step={0.5} onChange={setQ} aria="Q factor" show={(v) => num(v, 1)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`At Q equal to ${q} the bit error rate is ${berText(berFromQ(q))}.`}>
        <line x1={s.left} y1={s.bottom} x2={s.right} y2={s.bottom} stroke="var(--border-strong)" />
        <path d={tail(1, -0.6, 0.5)} fill="var(--signal)" fillOpacity="0.45" stroke="none" />
        <path d={tail(0, 0.5, 1.6)} fill="var(--signal)" fillOpacity="0.45" stroke="none" />
        <path d={path((x) => gauss(x, 0, sg), -0.6, 1.6, s.sx, s.sy, 300)} fill="none" stroke="var(--text-secondary)" strokeWidth="1.4" />
        <path d={path((x) => gauss(x, 1, sg), -0.6, 1.6, s.sx, s.sy, 300)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.4" />
        <line x1={s.sx(0.5)} y1={s.top} x2={s.sx(0.5)} y2={s.bottom} stroke="var(--text-primary)" strokeDasharray="3 3" />
        <text x={s.sx(0.5)} y={s.top + 2} fontSize="7.5" textAnchor="middle" fill="var(--text-primary)">threshold</text>
        <text x={s.sx(0)} y={s.bottom + 12} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">I0, a 0</text>
        <text x={s.sx(1)} y={s.bottom + 12} fontSize="8" textAnchor="middle" fill="var(--ch-accent)">I1, a 1</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Noise σ, in units of I1 − I0: <b>{num(sg, 3)}</b></span>
        <span>Bit error rate: <b>{berText(berFromQ(q))}</b></span>
      </p>
    </div>
  )
}
