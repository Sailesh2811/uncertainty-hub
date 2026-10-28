import { useState } from 'react'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the four conditions of the fine print.
 *
 * Toggle each of the four conditions Aaronson listed in 2015. The verdict
 * says what the speedup still needs: all four must hold for the exponential
 * advantage over a classical solver to survive. A fifth switch marks a
 * low-rank A, where a classical sampling algorithm (dequantization) can match
 * the quantum one even when the four hold.
 */

const CONDITIONS = [
  { k: 'load', label: 'b loads in polylog N steps', fail: 'Loading b costs about N steps, as much as reading it classically.' },
  { k: 'access', label: 'A is sparse or block-encoded', fail: 'Simulating exp(iAt) for a dense A without special structure costs about N per step.' },
  { k: 'kappa', label: 'κ grows at most polylog N', fail: 'The run time grows with κ, and a κ near N cancels the log N.' },
  { k: 'read', label: 'Only ⟨x|M|x⟩ is needed', fail: 'Writing out all N entries of x needs at least about N runs.' },
]

export default function HhlFinePrint() {
  const [on, setOn] = useState({ load: true, access: true, kappa: true, read: true })
  const [lowRank, setLowRank] = useState(false)
  const failed = CONDITIONS.filter((c) => !on[c.k])
  const verdict = failed.length
    ? `The exponential speedup is gone: ${failed.length} of 4 conditions fail.`
    : lowRank
      ? 'All four hold, but A is low rank: a classical sampling algorithm can match the quantum one up to polynomial factors.'
      : 'All four hold: an exponential speedup is possible, as far as anyone has shown.'

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls" role="group" aria-label="Conditions">
        {CONDITIONS.map((c) => (
          <button key={c.k} type="button" className={`fig-dm-chip${on[c.k] ? ' is-on' : ''}`} aria-pressed={on[c.k]}
            onClick={() => setOn((prev) => ({ ...prev, [c.k]: !prev[c.k] }))} style={{ textAlign: 'left' }}>
            {on[c.k] ? 'Holds: ' : 'Fails: '}{c.label}
          </button>
        ))}
        <button type="button" className={`fig-dm-chip${lowRank ? ' is-on' : ''}`} aria-pressed={lowRank}
          onClick={() => setLowRank((v) => !v)} style={{ textAlign: 'left' }}>
          {lowRank ? 'A is low rank' : 'A is full rank'}
        </button>
      </div>

      <div style={{ borderLeft: '3px solid var(--ch-accent)', paddingLeft: 10, fontSize: 13 }}>
        <p style={{ margin: 0, color: 'var(--text-primary)' }}>{verdict}</p>
        {failed.length > 0 && (
          <ul style={{ margin: '6px 0 0', paddingLeft: 18, color: 'var(--text-secondary)' }}>
            {failed.map((c) => <li key={c.k}>{c.fail}</li>)}
          </ul>
        )}
      </div>
      <SettledReadout text={verdict} />
    </div>
  )
}
