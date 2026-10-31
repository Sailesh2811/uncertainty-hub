import { useState } from 'react'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { CONT, markowitz, frontierRisk, frontierConstants } from '../../../lib/optimisation/applications.js'
import { pct, num, Q_CHOICES } from './oaShared.js'

/**
 * Fig. - the efficient frontier of four assets, with short selling allowed.
 *
 * x is risk (standard deviation of the yearly return), y is expected return.
 * The curve is the least risk at each return, from the closed form
 * (a r² − 2 b r + c)/d. The open circles are the four assets held alone.
 * The filled point is the Markowitz portfolio for the chosen risk aversion
 * q, found by solving the KKT system; it always sits on the curve.
 */

const W = 300
const H = 190
const s = scales({ W, H, padL: 34, padB: 26, x0: 0, x1: 0.3, y0: 0, y1: 0.18 })
const fc = frontierConstants()
const minRet = fc.b / fc.a

export default function OaFrontier() {
  const [q, setQ] = useState(5)
  const m = markowitz(q)
  const upper = path((r) => r, minRet, 0.17, (r) => s.sx(frontierRisk(r)), s.sy, 120)
  const lower = path((r) => r, 0.0, minRet, (r) => s.sx(frontierRisk(r)), s.sy, 60)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Risk aversion" options={Q_CHOICES} value={q} onChange={setQ} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Efficient frontier. At q ${q} the portfolio returns ${pct(m.ret)} at risk ${pct(m.risk)}.`}>
        <Axes s={s} xTicks={[0, 0.1, 0.2, 0.3]} yTicks={[0, 0.06, 0.12, 0.18]} fmtX={(v) => `${v * 100}%`} fmtY={(v) => `${Math.round(v * 100)}%`}
          xLabel="risk" yLabel="return" />
        <path d={lower} fill="none" stroke="var(--text-secondary)" strokeDasharray="3 3" />
        <path d={upper} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        {CONT.names.map((name, i) => {
          const x = s.sx(Math.sqrt(CONT.cov[i][i]))
          const y = s.sy(CONT.mu[i])
          return (
            <g key={name}>
              <circle cx={x} cy={y} r="3.5" fill="none" stroke="var(--text-primary)" />
              <text x={x + 5} y={y + 3} fontSize="8" fill="var(--text-secondary)">{name}</text>
            </g>
          )
        })}
        <circle cx={s.sx(Math.sqrt(1 / fc.a))} cy={s.sy(minRet)} r="3" fill="var(--text-secondary)" />
        <circle cx={s.sx(m.risk)} cy={s.sy(m.ret)} r="5" fill="var(--ch-accent)" />
      </svg>
      <p className="fig-dm-readout">
        <span>Weights TECH, BANK, GOLD, BOND: <b>{m.w.map((v) => num(v, 3)).join(', ')}</b></span>
        <span>Return <b>{pct(m.ret, 2)}</b>, risk <b>{pct(m.risk, 2)}</b></span>
        <span>Least-risk portfolio: {pct(minRet, 2)} at {pct(Math.sqrt(1 / fc.a), 2)}</span>
      </p>
    </div>
  )
}
