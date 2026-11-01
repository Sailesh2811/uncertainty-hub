import { useMemo, useState } from 'react'
import { BB, bayesOpt, bayesSnapshot, trueMinimum } from '../../../lib/optimisation/nonlinear.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import OsSlider from './OsSlider.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - Bayesian optimisation, one evaluation at a time.
 *
 * Top: the hidden function (dashed, which the method never sees), the
 * evaluations so far (dots), the Gaussian-process mean (solid) and a band of
 * two standard deviations. Bottom: expected improvement; the next evaluation
 * goes where it peaks. Early on it peaks in unexplored gaps; later it peaks
 * near the best value found.
 */

const W = 300
const H = 210
const SEEDS = [1, 2, 3]

export default function NlBayes() {
  const [seed, setSeed] = useState(2)
  const [n, setN] = useState(4)
  const run = useMemo(() => bayesOpt({ budget: 10, seed }), [seed])
  const snap = bayesSnapshot(run, n)
  const fmin = trueMinimum()
  const top = scales({ W, H: 140, padT: 8, padB: 18, x0: BB.lo, x1: BB.hi, y0: -1.5, y1: 2.5 })
  const eiMax = Math.max(...snap.ei, 1e-9)
  const bot = scales({ W, H: 70, padT: 4, padB: 16, x0: BB.lo, x1: BB.hi, y0: 0, y1: eiMax })
  const clip = (v) => Math.max(-1.5, Math.min(2.5, v))
  const upper = snap.post.map((p) => [p.x, clip(p.mean + 2 * p.sd)])
  const lower = snap.post.map((p) => [p.x, clip(p.mean - 2 * p.sd)])
  const band = `${upper.map(([x, y], i) => `${i ? 'L' : 'M'}${top.sx(x).toFixed(1)} ${top.sy(y).toFixed(1)}`).join('')}${lower.reverse().map(([x, y]) => `L${top.sx(x).toFixed(1)} ${top.sy(y).toFixed(1)}`).join('')}Z`
  const next = run.X[n]

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Seed" options={SEEDS.map((v) => ({ value: v, label: `Seed ${v}` }))} value={seed} onChange={setSeed} />
        <OsSlider label="Evaluations" value={n} min={2} max={10} step={1} onChange={setN} aria="Number of evaluations" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`After ${n} evaluations the best value is ${num(snap.best, 3)}; the true minimum is ${num(fmin.f, 3)}.`}>
        <Axes s={top} xTicks={[0, 1, 2, 3]} yTicks={[-1, 0, 1, 2]} yLabel="f(x)" fmtY={(t) => num(t, 0)} />
        <path d={band} fill="var(--ch-accent)" opacity="0.13" />
        <path d={path(BB.f, BB.lo, BB.hi, top.sx, top.sy, 200)} fill="none" stroke="var(--text-secondary)" strokeDasharray="3 3" />
        <path d={snap.post.map((p, i) => `${i ? 'L' : 'M'}${top.sx(p.x).toFixed(1)} ${top.sy(clip(p.mean)).toFixed(1)}`).join('')} fill="none" stroke="var(--ch-accent)" strokeWidth="1.8" />
        {snap.X.map((x, i) => <circle key={i} cx={top.sx(x)} cy={top.sy(clip(snap.Y[i]))} r="3" fill="var(--signal)" />)}
        <g transform="translate(0 140)">
          <Axes s={bot} xTicks={[0, 1, 2, 3]} xLabel="x" yLabel="expected improvement" fmtX={(t) => num(t, 0)} />
          <path d={snap.ei.map((v, i) => `${i ? 'L' : 'M'}${bot.sx(snap.post[i].x).toFixed(1)} ${bot.sy(v).toFixed(1)}`).join('')} fill="none" stroke="var(--text-primary)" strokeWidth="1.5" />
          {next != null && <line x1={bot.sx(next)} y1={bot.top} x2={bot.sx(next)} y2={bot.bottom} stroke="var(--text-primary)" strokeDasharray="2 2" />}
        </g>
      </svg>
      <p className="fig-dm-readout">
        <span>Best after {n}: <b>{num(snap.best, 3)}</b></span>
        <span>True minimum: <b>{num(fmin.f, 3)}</b> at x = {num(fmin.x, 3)}</span>
        {next != null && <span>Next evaluation at x = <b>{num(next, 3)}</b></span>}
      </p>
    </div>
  )
}
