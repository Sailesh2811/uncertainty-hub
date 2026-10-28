import { useDeferredValue, useMemo, useState } from 'react'
import { simulateRB } from '../../../lib/quantum/benchmarking.js'
import BenchRbPlot from './BenchRbPlot.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a simulated randomised benchmarking experiment.
 *
 * Thirty random Clifford sequences at each length, each closed by the
 * Clifford that inverts it, 100 shots each, with depolarising error r after
 * every Clifford and SPAM error ε. The fit A p^m + B gives r = (1 − p)/2.
 * Everything comes from simulateRB in benchmarking.js, seeded.
 */

export default function BenchRb() {
  const [r, setR] = useState(0.002)
  const [eps, setEps] = useState(0.03)
  const [seed, setSeed] = useState(1)
  // A run is about 135,000 Clifford steps; defer the dial values so the thumbs keep
  // moving while it computes. The result is the same simulateRB call.
  const rRun = useDeferredValue(r)
  const epsRun = useDeferredValue(eps)
  const res = useMemo(() => simulateRB({ noise: { rDep: rRun, theta: 0 }, eps: epsRun, seed }), [rRun, epsRun, seed])
  const { fit } = res

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Error per Clifford r</span>
          <input type="range" min="0.0005" max="0.008" step="0.0005" value={r} onChange={(e) => setR(Number(e.target.value))}
            aria-label="Error per Clifford r" aria-valuetext={r.toFixed(4)} />
          <b>{r.toFixed(4)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>SPAM ε</span>
          <input type="range" min="0" max="0.05" step="0.005" value={eps} onChange={(e) => setEps(Number(e.target.value))}
            aria-label="SPAM error epsilon" aria-valuetext={eps.toFixed(3)} />
          <b>{eps.toFixed(3)}</b>
        </label>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setSeed((s) => s + 1)}>New random sequences</button>
      </div>

      <BenchRbPlot runs={[{ result: res, color: 'var(--ch-accent)' }]}
        label={`Survival against sequence length with the fitted decay. Fitted p ${fit.p.toFixed(5)}, so r ${fit.r.toFixed(5)} against the true ${rRun.toFixed(4)}.`} />

      <p className="fig-dm-readout">
        <span>Fitted p: <b>{fit.p.toFixed(5)}</b></span>
        <span>Fitted r = (1 − p)/2: <b>{fit.r.toFixed(5)}</b></span>
        <span>A: <b>{fit.A.toFixed(3)}</b>, B: <b>{fit.B.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`True error ${rRun.toFixed(4)}, SPAM ${epsRun.toFixed(3)}: the fit gives r ${fit.r.toFixed(5)}, A ${fit.A.toFixed(3)} and B ${fit.B.toFixed(3)}.`} />
    </div>
  )
}
