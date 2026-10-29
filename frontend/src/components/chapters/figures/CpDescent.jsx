import { useState } from 'react'
import { expZ, descend } from '../../../lib/programming/frameworks.js'
import { scales, path, svgStyle, signed } from './deShared.js'
import Axes from './DeAxes.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - gradient descent on ⟨Z⟩ = cos θ from θ = 0.5, ten steps.
 *
 * Each dot is θ after one more step, on the cost curve. Pick the step size η:
 * 0.1 crawls, 0.5 arrives near π in ten steps, 1 arrives by step 5, and 3
 * jumps across the minimum and never settles.
 */

const W = 300
const H = 170
const s = scales({ W, H, x0: 0, x1: 2 * Math.PI, y0: -1.15, y1: 1.15, padL: 28, padB: 26 })
const ETAS = [0.1, 0.5, 1, 3]
const tickName = (t) => (t === 0 ? '0' : t === Math.PI ? 'π' : '2π')

export default function CpDescent() {
  const [eta, setEta] = useState(0.5)
  const run = descend({ theta0: 0.5, eta, steps: 10 })
  const last = run[run.length - 1]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Step size">
        {ETAS.map((e) => (
          <button key={e} type="button" aria-pressed={eta === e} className={`fig-dm-chip${eta === e ? ' is-on' : ''}`} onClick={() => setEta(e)}>
            η = {e}
          </button>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Ten gradient descent steps with step size ${eta}. θ ends at ${last.theta.toFixed(3)}, cost ${last.cost.toFixed(3)}.`}>
        <Axes s={s} xTicks={[0, Math.PI, 2 * Math.PI]} yTicks={[-1, 0, 1]} fmtX={tickName} fmtY={(v) => signed(v)} xLabel="θ" yLabel="cost ⟨Z⟩" y0Line={0} />
        <path d={path(expZ, 0, 2 * Math.PI, s.sx, s.sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
        <polyline fill="none" stroke="var(--signal)" strokeWidth="1" strokeDasharray="3 2"
          points={run.map((r) => `${s.sx(r.theta).toFixed(1)},${s.sy(r.cost).toFixed(1)}`).join(' ')} />
        {run.map((r) => (
          <circle key={r.step} cx={s.sx(r.theta)} cy={s.sy(r.cost)} r={r.step === run.length - 1 ? 4 : 2.5}
            fill={r.step === run.length - 1 ? 'var(--signal)' : 'var(--text-primary)'} />
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>θ after 10 steps: <b>{last.theta.toFixed(4)}</b></span>
        <span>Cost: <b>{signed(last.cost, 4)}</b></span>
      </p>
      <SettledReadout text={`Step size ${eta}: after ten steps θ is ${last.theta.toFixed(4)} and the cost ${last.cost.toFixed(4)}.`} />
    </div>
  )
}
