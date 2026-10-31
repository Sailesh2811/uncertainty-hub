import { useMemo, useState } from 'react'
import { quadratic, rosenbrock, runMethod, QUAD_START, ROSEN_START } from '../../../lib/optimisation/nonlinear.js'
import { svgStyle } from './deShared.js'
import { Chips, Pow10 } from './snShared.jsx'
import { METHOD_SHORT, whole } from './nlShared.js'

/**
 * Fig. - Four methods, one problem.
 *
 * Steps each method needs to get within 10⁻⁶ of the minimum, on a log scale:
 * fixed-step gradient descent, gradient descent with a backtracking line
 * search, heavy-ball momentum and Newton. On the bowl Newton needs one step;
 * on Rosenbrock's banana the gap between methods is wider still.
 */

const PROBLEMS = {
  k10: { label: 'Bowl, κ = 10', fn: quadratic(10), x0: QUAD_START },
  k100: { label: 'Bowl, κ = 100', fn: quadratic(100), x0: QUAD_START },
  rosen: { label: 'Rosenbrock', fn: rosenbrock, x0: ROSEN_START },
}
const METHODS = ['gd', 'line', 'momentum', 'newton']
const W = 300
const H = 160
const PADL = 72
const PADR = 44
const MAXE = 5

export default function NlMethods() {
  const [which, setWhich] = useState('k100')
  const P = PROBLEMS[which]
  const runs = useMemo(() => METHODS.map((m) => ({ m, r: runMethod(m, P.fn, P.x0, { maxIter: 60000 }) })), [P])
  const sx = (n) => PADL + ((W - PADL - PADR) * Math.log10(Math.max(n, 1))) / MAXE
  const rowH = 30

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Problem" options={Object.entries(PROBLEMS).map(([k, v]) => ({ value: k, label: v.label }))} value={which} onChange={setWhich} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`${P.label}: ${runs.map(({ m, r }) => `${METHOD_SHORT[m]} ${whole(r.iterations)} steps`).join(', ')}.`}>
        {[0, 1, 2, 3, 4, 5].map((e) => (
          <g key={e}>
            <line x1={sx(10 ** e)} y1={10} x2={sx(10 ** e)} y2={H - 22} stroke="var(--border)" strokeWidth="0.6" />
            <Pow10 x={sx(10 ** e)} y={H - 10} e={e} />
          </g>
        ))}
        {runs.map(({ m, r }, i) => {
          const y = 16 + i * rowH
          return (
            <g key={m}>
              <text x={PADL - 6} y={y + 12} fontSize="9" textAnchor="end" fill="var(--text-secondary)">{METHOD_SHORT[m]}</text>
              <rect x={PADL} y={y} width={Math.max(1.5, sx(r.iterations) - PADL)} height="18" fill="var(--ch-accent)" opacity={m === 'newton' ? 1 : 0.75} />
              <text x={sx(r.iterations) + 4} y={y + 12} fontSize="9" fill="var(--text-primary)">{whole(r.iterations)}</text>
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>Steps to get within 10<sup>−6</sup> of the minimum, log scale</span>
      </p>
    </div>
  )
}
