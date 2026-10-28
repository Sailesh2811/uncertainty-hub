import { useMemo, useState } from 'react'
import { snapshotDevice } from '../../../lib/quantum/deviceSnapshot.js'
import {
  CIRCUITS, predictRun, simulateRun, labels, tvd, countBand, expectedShotTvd,
} from '../../../lib/quantum/readoutMitigation.js'
import { seededRng } from '../../../lib/quantum/densityMatrix.js'
import RunBars, { RunLegend } from './RunBars.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - judging a run against its prediction.
 *
 * A Bell pair on ibm_torino's best two qubits. The shaded band on each
 * outcome is the prediction's two-sigma shot-noise band, N·p ± 2√(Np(1 − p)),
 * drawn as a fraction of the shots. The bars are one run of the simulator
 * with the snapshot's noise standing in for the chip; "Another run" draws a
 * new one. The readout compares the run's total variation distance from the
 * prediction with what shot noise alone would give.
 */

const SERIES = [
  { name: 'predicted', color: 'var(--text-muted)', outline: true },
  { name: 'this run', color: 'var(--signal)' },
]
const DEVICE = snapshotDevice('ibm_torino')
const PRED = predictRun(CIRCUITS.bell, DEVICE)

export default function RunJudge() {
  const [shots, setShots] = useState(1024)
  const [seed, setSeed] = useState(1)
  const run = useMemo(() => simulateRun(CIRCUITS.bell, DEVICE, shots, seededRng(seed)), [shots, seed])
  const bands = PRED.predicted.map((p) => {
    const b = countBand(p, shots)
    return { low: Math.max(0, b.low / shots), high: b.high / shots }
  })
  const d = tvd(run.raw, PRED.predicted)
  const floor = expectedShotTvd(PRED.predicted, shots)
  const outside = labels(2).filter((_, i) => run.raw[i] < bands[i].low - 1e-12 || run.raw[i] > bands[i].high + 1e-12)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Shots">
          {[256, 1024, 4096].map((n) => (
            <button key={n} type="button" className={`fig-dm-chip${shots === n ? ' is-on' : ''}`} aria-pressed={shots === n} onClick={() => { setShots(n); setSeed(1) }}>
              {n.toLocaleString('en-US')} shots
            </button>
          ))}
          <button type="button" className="fig-dm-chip" onClick={() => setSeed((s) => s + 1)}>Another run</button>
        </div>
      </div>

      <RunBars labels={labels(2)} bands={bands}
        series={[{ ...SERIES[0], values: PRED.predicted }, { ...SERIES[1], values: run.raw }]}
        max={0.6}
        title={`Run ${seed} of ${shots} shots: total variation distance from the prediction ${d.toFixed(4)}.`} />
      <RunLegend series={SERIES} />

      <p className="fig-dm-readout">
        <span>run {seed}: <b>{labels(2).map((l) => `${l}: ${run.counts[l] || 0}`).join(', ')}</b></span>
        <span>TVD to prediction <b>{d.toFixed(4)}</b>, shot noise alone about <b>{floor.toFixed(4)}</b></span>
        <span>{outside.length ? `outside the band: ${outside.join(', ')}` : 'every outcome inside its band'}</span>
      </p>
      <SettledReadout text={`Run ${seed}, ${shots} shots: distance from prediction ${d.toFixed(4)}, shot noise alone about ${floor.toFixed(4)}.`} />
    </div>
  )
}
