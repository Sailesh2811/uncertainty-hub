import { useMemo, useState } from 'react'
import { errorAt } from './hamiltonianSim.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the error, measured rather than quoted, on a log-log grid.
 *
 * The state error at a fixed evolution time is computed directly from the
 * closed form and the Trotter approximation, for a range of step counts, and
 * plotted on log axes so a power law shows up as a straight line. First order
 * comes out close to slope -1 here (error falls as roughly 1/m), matching the
 * standard O(t^2/m) bound on the state error translated to this measure.
 */

const STEPS = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128]

const W = 340
const H = 160
const PAD = 30
const logRange = (arr) => [Math.log10(Math.min(...arr)), Math.log10(Math.max(...arr))]

export default function HamErrorScale() {
  const [m, setM] = useState(8)

  const data = useMemo(() => STEPS.map((s) => ({ m: s, e1: errorAt(s, 1) })), [])
  const [xMin, xMax] = logRange(STEPS)
  const [yMin, yMax] = logRange(data.map((d) => d.e1))

  const xPix = (v) => PAD + (Math.log10(v) - xMin) / (xMax - xMin) * (W - 2 * PAD)
  const yPix = (v) => PAD + (1 - (Math.log10(v) - yMin) / (yMax - yMin)) * (H - 2 * PAD)

  const curve = data.map((d) => `${xPix(d.m).toFixed(1)},${yPix(d.e1).toFixed(1)}`).join(' ')
  const here = errorAt(m, 1)

  return (
    <div className="fig12-panel">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Trotter error against step count, log-log" style={{ maxWidth: '26rem', margin: '0 auto' }}>
        <polyline className="fig-vqe-curve" points={curve} />
        {data.map((d) => (
          <circle key={d.m} className="fig-vqe-shot" cx={xPix(d.m)} cy={yPix(d.e1)} r="2.4" />
        ))}
        <circle className="fig-vqe-energy-dot" cx={xPix(m)} cy={yPix(here)} r="5" />
        <text className="fig12-axis-label" x={PAD} y={H - 6}>m = 1</text>
        <text className="fig12-axis-label" x={W - PAD} y={H - 6} textAnchor="end">m = 128</text>
        <text className="fig12-axis-label" x={PAD} y={16}>large error</text>
        <text className="fig12-axis-label" x={PAD} y={H - PAD - 6}>small error</text>
      </svg>

      <label className="fig12-slider">
        <span>m = <b>{m}</b></span>
        <input type="range" min="1" max="128" value={m} onChange={(e) => setM(Number(e.target.value))} aria-valuetext={`m ${m} Trotter steps`} />
      </label>

      <dl className="fig12-readout">
        <div>
          <dt>Error at m</dt>
          <dd className="is-key">{here.toExponential(3)}</dd>
        </div>
        <div>
          <dt>Error at 2m</dt>
          <dd>{errorAt(m * 2, 1).toExponential(3)}</dd>
        </div>
        <div>
          <dt>Ratio</dt>
          <dd>{(here / errorAt(m * 2, 1)).toFixed(2)}, close to 2</dd>
        </div>
        <div>
          <dt>Depth at m</dt>
          <dd>{2 * m} gates</dd>
        </div>
      </dl>
      <SettledReadout text={`m ${m}: error ${here.toExponential(3)}, depth ${2 * m} gates.`} />

      <p className="fig12-note">
        Doubling m roughly halves this error, and also doubles the gate count.
        That is a straight line to walk down, not a wall: unlike the shot noise
        of a measurement-based algorithm, where the same tenfold improvement in
        precision costs a hundred times the effort, here it costs about ten
        times the depth.
      </p>
    </div>
  )
}
