import { useState } from 'react'
import { fhCurrent, fhReadings, fhPeaks, fitFranckHertz, HG_EXCITATION_EV, FH_OFFSET_V, FH_UMAX, withError } from '../../../lib/lab/quantumExperiments.js'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout'
import ExPlot from './ExPlot.jsx'
import { ticks } from './exShared.js'

/**
 * Fig. - the Franck-Hertz curve for mercury vapour.
 *
 * Grey: the phenomenological current against accelerating voltage U. Dashed:
 * the voltages U₀ + nE₁ where an electron has just enough energy for n
 * collisions that each cost 4.886 eV. With readings on, one seeded sweep
 * (seed 1, every 0.2 V) and the maxima a reader finds in it (triangles).
 */

const SHOW = [{ value: 'curve', label: 'Model curve' }, { value: 'readings', label: 'Readings, seed 1' }]

export default function ExFranckHertz() {
  const [show, setShow] = useState('curve')
  const readings = fhReadings({ seed: 1 })
  const peaks = fhPeaks(readings)
  const r = fitFranckHertz(peaks)
  const spacing = withError(r.e1, r.e1Se, { digits: 3, unit: 'eV' })
  const ideal = [1, 2, 3, 4, 5].map((n) => FH_OFFSET_V + n * HG_EXCITATION_EV)
  const text = show === 'curve'
    ? `Maxima at ${ideal.map((u) => u.toFixed(2)).join(', ')} volts, 4.886 V apart.`
    : `Maxima found at ${peaks.map((p) => p.toFixed(2)).join(', ')} volts. Fitted spacing ${spacing}.`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Show" options={SHOW} value={show} onChange={setShow} />
      </div>
      <ExPlot label={`Collector current against accelerating voltage. ${text}`}
        points={show === 'readings' ? readings.map((p) => ({ x: p.U, y: p.I })) : []}
        curve={(u) => fhCurrent(u)} x0={0} x1={FH_UMAX} y0={0} y1={110}
        xTicks={ticks(0, 30, 6)} yTicks={[0, 50, 100]} xLabel="U, V" yLabel="I, nA">
        {(s) => (
          <g>
            {ideal.map((u) => (
              <line key={u} x1={s.sx(u)} y1={s.top} x2={s.sx(u)} y2={s.bottom} stroke="var(--text-muted)" strokeDasharray="2 3" />
            ))}
            {show === 'readings' && peaks.map((p) => (
              <path key={p} d={`M${s.sx(p).toFixed(1)} ${s.top + 6} l-3 -5 l6 0 z`} fill="var(--ch-accent)" />
            ))}
          </g>
        )}
      </ExPlot>
      <p className="fig-dm-readout">
        {show === 'curve'
          ? <><span>Spacing: <b>4.886 V</b></span><span>Offset U₀: <b>{FH_OFFSET_V.toFixed(1)} V</b></span></>
          : <><span>Maxima found: <b>{peaks.length}</b></span><span>Fitted spacing: <b>{spacing}</b></span></>}
      </p>
      <SettledReadout text={text} />
    </div>
  )
}
