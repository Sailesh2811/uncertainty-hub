import { useState } from 'react'
import { decayRhs, integrate } from '../../../lib/toolkit/differentialEquations.js'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { path, scales, svgStyle } from './deShared.js'

/**
 * Fig. - stepping dx/dt = −x from x(0) = 1 to t = 1.
 *
 * The line is the exact solution e^(−t). The dots are the numerical
 * solution for the chosen step h and method. The readout gives x(1) and its
 * error against e^(−1) = 0.3679.
 */

const W = 280
const H = 160
const s = scales({ W, H, x0: 0, x1: 1, y0: 0, y1: 1 })
const STEPS = [0.5, 0.25, 0.1, 0.05]
const group = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }

const chip = (on) => ({
  padding: '2px 8px', borderRadius: 4, fontSize: 12, cursor: 'pointer', fontFamily: 'var(--font-mono)',
  border: `1px solid ${on ? 'var(--accent)' : 'var(--border)'}`,
  background: on ? 'var(--accent)' : 'var(--surface-soft)',
  color: on ? 'var(--on-accent)' : 'var(--text-secondary)',
})

export default function DeStepper() {
  const [h, setH] = useState(0.5)
  const [method, setMethod] = useState('euler')
  const run = integrate(decayRhs, [1], h, 1, method)
  const end = run[run.length - 1].y[0]
  const err = Math.abs(end - Math.exp(-1))
  const name = method === 'rk4' ? 'RK4' : 'Euler'

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div role="group" aria-label="Step size" style={group}>
          <span>h</span>
          {STEPS.map((x) => (
            <button key={x} type="button" aria-pressed={h === x} onClick={() => setH(x)} style={chip(h === x)}>{x}</button>
          ))}
        </div>
        <div role="group" aria-label="Method" style={group}>
          <span>method</span>
          {[['euler', 'Euler'], ['rk4', 'RK4']].map(([k, l]) => (
            <button key={k} type="button" aria-pressed={method === k} onClick={() => setMethod(k)} style={chip(method === k)}>{l}</button>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`${name} with step ${h}: x at t = 1 is ${end.toFixed(4)}.`}>
        <Axes s={s} xTicks={[0, 0.5, 1]} yTicks={[0, 0.5, 1]} xLabel="t" yLabel="x" />
        <path d={path((t) => Math.exp(-t), 0, 1, s.sx, s.sy, 80)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={run.map((r, i) => `${i ? 'L' : 'M'}${s.sx(r.t).toFixed(1)} ${s.sy(r.y[0]).toFixed(1)}`).join('')} fill="none" stroke="var(--signal)" strokeDasharray="3 2" />
        {run.map((r) => <circle key={r.t} cx={s.sx(r.t)} cy={s.sy(r.y[0])} r="3" fill="var(--signal)" />)}
      </svg>

      <p className="fig-dm-readout">
        <span>{name} x(1): <b>{end.toFixed(4)}</b></span>
        <span>Exact: <b>0.3679</b></span>
        <span>Error: <b>{err < 1e-4 ? err.toExponential(1) : err.toFixed(4)}</b></span>
      </p>
      <SettledReadout text={`${name}, step ${h}: x at 1 is ${end.toFixed(4)}.`} />
    </div>
  )
}
