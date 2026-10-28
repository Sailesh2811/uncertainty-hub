import { useDeferredValue, useMemo, useState } from 'react'
import { simulateRB, interleavedEstimate } from '../../../lib/quantum/benchmarking.js'
import BenchRbPlot from './BenchRbPlot.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - interleaved randomised benchmarking.
 *
 * The reference run uses random Cliffords with error r_C each. The
 * interleaved run puts the target gate (an X with its own error r_X) after
 * every random Clifford. The ratio of the two decay rates gives
 * r_X ≈ (1 − p_int/p)/2, with the Magesan et al. 2012 interval around it.
 *
 * This is the chapter's heaviest figure: each run is 30 sequences at ten
 * lengths up to 1500 Cliffords, and the interleaved run doubles the steps.
 * It is simulateInterleaved split in two, with identical arguments, so the
 * reference run is memoised on r_C alone and moving the r_X slider reruns
 * only the interleaved one. The slider values are deferred, so the thumb
 * keeps moving while a run is computed.
 */

const RUN = { eps: 0, sequences: 30, shots: 100, seed: 1 }

export default function BenchInterleaved() {
  const [rc, setRc] = useState(0.002)
  const [rx, setRx] = useState(0.001)
  const rcRun = useDeferredValue(rc)
  const rxRun = useDeferredValue(rx)
  const ref = useMemo(() => simulateRB({ ...RUN, noise: { rDep: rcRun } }), [rcRun])
  const int = useMemo(() => simulateRB({ ...RUN, noise: { rDep: rcRun }, interleave: { rDep: rxRun } }), [rcRun, rxRun])
  const res = { ref, int }
  const estimate = useMemo(() => interleavedEstimate(ref.fit.p, int.fit.p), [ref, int])

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Clifford error r<sub>C</sub></span>
          <input type="range" min="0.0005" max="0.005" step="0.0005" value={rc} onChange={(e) => setRc(Number(e.target.value))}
            aria-label="Clifford error" aria-valuetext={rc.toFixed(4)} />
          <b>{rc.toFixed(4)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>Target gate error r<sub>X</sub></span>
          <input type="range" min="0" max="0.005" step="0.0005" value={rx} onChange={(e) => setRx(Number(e.target.value))}
            aria-label="Target gate error" aria-valuetext={rx.toFixed(4)} />
          <b>{rx.toFixed(4)}</b>
        </label>
      </div>

      <BenchRbPlot showEach={false} runs={[
        { result: res.ref, color: 'var(--ch-accent)', name: 'reference' },
        { result: res.int, color: 'var(--text-secondary)', name: 'interleaved' },
      ]} label={`Two decays. Reference p ${res.ref.fit.p.toFixed(5)}, interleaved p ${res.int.fit.p.toFixed(5)}. Estimated gate error ${estimate.r.toFixed(5)}.`} />

      <p className="fig-dm-readout">
        <span>p: <b>{res.ref.fit.p.toFixed(5)}</b>, p<sub>int</sub>: <b>{res.int.fit.p.toFixed(5)}</b></span>
        <span>Estimate r<sub>X</sub>: <b>{estimate.r.toFixed(5)}</b> (true {rxRun.toFixed(4)})</span>
        <span>Guaranteed range: <b>{estimate.low.toFixed(4)}</b> to <b>{estimate.high.toFixed(4)}</b></span>
      </p>
      <SettledReadout text={`Interleaved RB estimates the gate error at ${estimate.r.toFixed(5)}, true ${rxRun.toFixed(4)}, guaranteed between ${estimate.low.toFixed(4)} and ${estimate.high.toFixed(4)}.`} />
    </div>
  )
}
