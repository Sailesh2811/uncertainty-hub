import { useState } from 'react'
import SettledReadout from './SettledReadout'
import { bits, simonRun, gf2Rref, simonExpectedRuns } from '../../../lib/quantum/queryComplexity.js'

/**
 * Fig. - the equations narrowing down s.
 *
 * Four bits, hidden s = 1011. Each press is one run of Simon's circuit: one
 * query, one outcome z, one equation z·s = 0. The list shows each equation,
 * whether it added anything (a z already in the span of the earlier ones,
 * 0000 included, adds nothing), and the nonzero strings still consistent with
 * all of them, found by Gaussian elimination over GF(2). Three independent
 * equations leave one candidate, which is s.
 */

const N = 4
const S = 0b1011

export default function QuerySimonSolver() {
  const [seed, setSeed] = useState(1)
  const [shown, setShown] = useState(0)
  const run = simonRun(N, S, seed)
  const steps = run.steps.slice(0, shown)
  const last = steps[steps.length - 1]
  const candidates = last ? last.candidates : Array.from({ length: 2 ** N - 1 }, (_, i) => i + 1)
  const done = last && last.candidates.length === 1
  const reduced = gf2Rref(steps.map((st) => st.z), N).rows

  const status = done
    ? `Solved after ${shown} queries: s = ${bits(candidates[0], N)}.`
    : `${shown} queries, ${candidates.length} candidates left.`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row">
          <button type="button" className="fig-dm-chip" onClick={() => setShown((k) => Math.min(k + 1, run.steps.length))} disabled={done}>
            Run once
          </button>
          <button type="button" className="fig-dm-chip" onClick={() => setShown(0)}>Reset</button>
          <button type="button" className="fig-dm-chip" onClick={() => { setSeed((x) => x + 1); setShown(0) }}>New seed ({seed})</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(10rem, 1fr))', gap: '0.8rem' }}>
        <div>
          <p className="fig-dm-grid-title">Equations z·s = 0</p>
          <ol className="fig-dm-note" style={{ margin: 0, paddingLeft: '1.4rem', minHeight: '6rem' }}>
            {steps.map((st, i) => (
              <li key={i} style={{ color: st.fresh ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                {bits(st.z, N)} {st.fresh ? '(new)' : '(adds nothing)'}
              </li>
            ))}
          </ol>
          <p className="fig-dm-note" style={{ marginTop: 6 }}>
            Reduced: {reduced.length ? reduced.map((r) => bits(r, N)).join(', ') : 'none yet'}
          </p>
        </div>
        <div>
          <p className="fig-dm-grid-title">Candidates for s</p>
          <p className="fig-dm-note" style={{ wordBreak: 'break-word' }}>
            {candidates.map((c) => (
              <span key={c} style={{ marginRight: 8, color: c === S && done ? 'var(--signal)' : undefined }}>{bits(c, N)}</span>
            ))}
          </p>
        </div>
      </div>

      <p className="fig-dm-readout">
        <span>{status}</span>
        <span>Expected queries for 4 bits: <b>{simonExpectedRuns(N).toFixed(3)}</b></span>
      </p>
      <SettledReadout text={status} />
    </div>
  )
}
