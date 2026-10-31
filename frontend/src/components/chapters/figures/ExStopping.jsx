import { useState } from 'react'
import { HG_LINES, METALS, freqHz, H_OVER_E, photoReadings, fitPlanck, withError } from '../../../lib/lab/quantumExperiments.js'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout'
import ExPlot from './ExPlot.jsx'

/**
 * Fig. - stopping voltage against light frequency.
 *
 * Dashed grey: the ideal lines Vs = (h/e) f − φ/e for caesium, potassium and
 * sodium, parallel because their slope is h/e for every metal. Dots: one run
 * of readings for the chosen cathode (seed 1), and its fitted line in the
 * accent colour. Frequencies are in units of 10¹⁴ Hz; ticks on the axis mark
 * the five lamp lines.
 */

const KEYS = ['cs', 'k', 'na']
const OPTIONS = KEYS.map((value) => ({ value, label: METALS[value].label }))

export default function ExStopping() {
  const [metal, setMetal] = useState('cs')
  const readings = photoReadings({ metal, seed: 1 })
  const r = fitPlanck(readings)
  const pts = readings.filter((x) => x.vs != null).map((x) => ({ x: x.fHz / 1e14, y: x.vs }))
  const line = { slope: r.fit.slope * 1e14, intercept: r.fit.intercept }
  const hText = withError(r.h, r.hSe, { exp: -34, unit: 'J s' })
  const phiText = withError(r.phi, r.phiSe, { unit: 'eV' })
  const text = `${METALS[metal].label}: h = ${hText} from ${r.points} lines; work function ${phiText}.`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Cathode" options={OPTIONS} value={metal} onChange={setMetal} />
      </div>
      <ExPlot label={`Stopping voltage against frequency. ${text}`} points={pts} line={line}
        x0={4} x1={9} y0={-0.2} y1={1.6} xTicks={[4, 5, 6, 7, 8, 9]} yTicks={[0, 0.5, 1, 1.5]}
        xLabel="f, 10¹⁴ Hz" yLabel="Vs, V" fmtY={(v) => v.toFixed(1)}>
        {(s) => (
          <g>
            {KEYS.map((m) => {
              const phi = METALS[m].phi
              const f0 = phi / (H_OVER_E * 1e14)
              return <line key={m} x1={s.sx(f0)} y1={s.sy(0)} x2={s.sx(9)} y2={s.sy(H_OVER_E * 9e14 - phi)} stroke="var(--border-strong)" strokeDasharray="3 3" />
            })}
            {HG_LINES.map((l) => (
              <line key={l} x1={s.sx(freqHz(l) / 1e14)} y1={s.bottom} x2={s.sx(freqHz(l) / 1e14)} y2={s.bottom - 4} stroke="var(--text-muted)" />
            ))}
          </g>
        )}
      </ExPlot>
      <p className="fig-dm-readout">
        <span>h from the slope: <b>{hText}</b></span>
        <span>Work function: <b>{phiText}</b></span>
      </p>
      <SettledReadout text={text} />
    </div>
  )
}
