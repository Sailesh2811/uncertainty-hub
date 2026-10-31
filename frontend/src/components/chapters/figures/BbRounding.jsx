import { roundings, integerPoints } from '../../../lib/optimisation/integer.js'
import BbPlane from './BbPlane.jsx'
import { pt } from './bbShared.js'

/**
 * Fig. - rounding the LP optimum of the running example.
 *
 * Maximise 5x + 8y with x + y ≤ 6 and 5x + 9y ≤ 45. The LP optimum is the
 * corner (2.25, 3.75). Its four roundings are marked: a ring for one that
 * satisfies every constraint, a cross for one that does not. The integer
 * optimum (0, 5) is ringed twice. It is not next to the LP point at all.
 */

const R = roundings()
const BEST = integerPoints().best

export default function BbRounding() {
  return (
    <div className="fig-dm-panel">
      <BbPlane label={`The feasible region with its whole-number points. The LP optimum is ${pt(R.lp)}. Roundings: ${R.out.map((o) => `${pt(o.p)} ${o.feasible ? 'feasible' : 'infeasible'}`).join(', ')}. The integer optimum is ${pt(BEST.p)}.`}>
        {({ sx, sy }) => (
          <g>
            {R.out.map((o) => (o.feasible
              ? <circle key={o.p.join()} cx={sx(o.p[0])} cy={sy(o.p[1])} r="5" fill="none" stroke="var(--text-secondary)" strokeWidth="1.3" />
              : <path key={o.p.join()} d={`M${sx(o.p[0]) - 4} ${sy(o.p[1]) - 4} l8 8 m-8 0 l8 -8`} stroke="var(--text-secondary)" strokeWidth="1.5" />))}
            <circle cx={sx(BEST.p[0])} cy={sy(BEST.p[1])} r="5" fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
            <circle cx={sx(BEST.p[0])} cy={sy(BEST.p[1])} r="8" fill="none" stroke="var(--ch-accent)" strokeWidth="1" />
            <rect x={sx(R.lp[0]) - 3.5} y={sy(R.lp[1]) - 3.5} width="7" height="7" fill="var(--ch-accent)" />
            <text x={sx(R.lp[0]) + 8} y={sy(R.lp[1]) - 4} fontSize="8" fill="var(--text-primary)">LP {pt(R.lp)}</text>
            <text x={sx(BEST.p[0]) + 10} y={sy(BEST.p[1]) + 3} fontSize="8" fill="var(--text-primary)">best {pt(BEST.p)}</text>
          </g>
        )}
      </BbPlane>
      <p className="fig-dm-readout">
        {R.out.map((o) => (
          <span key={o.p.join()}>{pt(o.p)}: <b>{o.feasible ? `z = ${o.z}` : 'infeasible'}</b></span>
        ))}
      </p>
      <p className="fig-dm-readout" style={{ marginTop: 0 }}>
        <span>LP bound: <b>{R.z}</b></span>
        <span>Integer optimum: <b>{pt(BEST.p)}, z = {BEST.z}</b></span>
      </p>
    </div>
  )
}
