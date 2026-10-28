import { useState } from 'react'
import { confusion, mitigateCounts } from '../../../lib/quantum/readoutMitigation.js'
import RunBars, { RunLegend } from './RunBars.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - inverting the confusion matrix.
 *
 * The readout errors are fixed at P(1|0) = 0.02 and P(0|1) = 0.05. Choose how
 * many of 1,000 shots read 0. The chart shows the raw estimate, M⁻¹ applied to
 * it (which can go negative near the edges), and the nearest probability
 * vector, each with ±1 standard error where it has one.
 */

const P10 = 0.02
const P01 = 0.05
const N = 1000
const M = confusion(P10, P01)
const SERIES = [
  { name: 'raw', color: 'var(--signal)' },
  { name: 'M⁻¹ × raw', color: 'var(--ch-accent)' },
  { name: 'nearest probabilities', color: 'var(--ch-accent)', outline: true },
]
const fmt = (v) => `${v < -5e-5 ? '−' : ''}${Math.abs(v).toFixed(4)}`

export default function RunMitigation() {
  const [n0, setN0] = useState(600)
  const m = mitigateCounts({ 0: n0, 1: N - n0 }, M)
  const negative = m.mitigated.some((x) => x < -1e-12)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Shots read 0</span>
          <input type="range" min="0" max={N} step="5" value={n0} onChange={(e) => setN0(Number(e.target.value))}
            aria-label="Shots read 0 out of 1000" aria-valuetext={`${n0}`} />
          <b>{n0}</b>
        </label>
        <p className="fig-dm-note">P(1|0) = 0.02, P(0|1) = 0.05, so det M = 1 − 0.02 − 0.05 = 0.93.</p>
      </div>

      <RunBars labels={['0', '1']}
        series={[
          { ...SERIES[0], values: m.raw, errors: m.rawError },
          { ...SERIES[1], values: m.mitigated, errors: m.mitigatedError },
          { ...SERIES[2], values: m.clipped },
        ]}
        max={1.05}
        title={`Raw P(0) ${m.raw[0].toFixed(3)}, mitigated ${fmt(m.mitigated[0])}, nearest probability ${m.clipped[0].toFixed(4)}.`} />
      <RunLegend series={SERIES} />

      <p className="fig-dm-readout">
        <span>raw P(0): <b>{m.raw[0].toFixed(3)} ± {m.rawError[0].toFixed(4)}</b></span>
        <span>M⁻¹: <b>{fmt(m.mitigated[0])}, {fmt(m.mitigated[1])}</b> ± {m.mitigatedError[0].toFixed(4)}</span>
        <span>nearest: <b>{m.clipped[0].toFixed(4)}, {m.clipped[1].toFixed(4)}</b></span>
        {negative && <span>A negative entry: not a probability.</span>}
      </p>
      <SettledReadout text={`${n0} of 1000 read 0. Mitigated P(0) ${fmt(m.mitigated[0])}, P(1) ${fmt(m.mitigated[1])}.${negative ? ' One entry is negative.' : ''}`} />
    </div>
  )
}
