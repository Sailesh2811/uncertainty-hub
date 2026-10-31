import { useState } from 'react'
import { fitDemo } from '../../../lib/lab/quantumExperiments.js'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout'
import ExPlot from './ExPlot.jsx'
import { ticks } from './exShared.js'

/**
 * Fig. - fitting a straight line to noisy readings.
 *
 * The true line is y = 2x + 1; fitDemo in lib/lab/quantumExperiments.js
 * takes n readings from x = 0 to 10 with Gaussian noise σ (seed 9) and fits.
 */

/** One fixed run, so the caption's numbers can be checked. */
const DEMO_SEED = 9

const SIGMAS = [{ value: 0.5, label: 'σ = 0.5' }, { value: 1, label: 'σ = 1' }, { value: 2, label: 'σ = 2' }]
const COUNTS = [{ value: 5, label: '5 readings' }, { value: 10, label: '10' }, { value: 20, label: '20' }]

export default function ExFit() {
  const [sigma, setSigma] = useState(1)
  const [n, setN] = useState(10)
  const { xs, ys, fit } = fitDemo(sigma, n, DEMO_SEED)
  const text = `${n} readings with noise ${sigma}: slope ${fit.slope.toFixed(2)} ± ${fit.slopeSe.toFixed(2)}, intercept ${fit.intercept.toFixed(2)} ± ${fit.interceptSe.toFixed(2)}.`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Noise on each reading" options={SIGMAS} value={sigma} onChange={setSigma} />
        <Chips label="Number of readings" options={COUNTS} value={n} onChange={setN} />
      </div>
      <ExPlot label={`Readings around the line y = 2x + 1 and the fitted line. ${text}`}
        points={xs.map((x, i) => ({ x, y: ys[i] }))} line={fit} curve={(x) => 2 * x + 1}
        x0={0} x1={10} y0={-4} y1={26} xTicks={ticks(0, 10, 5)} yTicks={[0, 10, 20]} xLabel="x" yLabel="y" />
      <p className="fig-dm-readout">
        <span>Slope: <b>{fit.slope.toFixed(2)} ± {fit.slopeSe.toFixed(2)}</b></span>
        <span>Intercept: <b>{fit.intercept.toFixed(2)} ± {fit.interceptSe.toFixed(2)}</b></span>
        <span>True slope: <b>2</b></span>
      </p>
      <SettledReadout text={text} />
    </div>
  )
}
