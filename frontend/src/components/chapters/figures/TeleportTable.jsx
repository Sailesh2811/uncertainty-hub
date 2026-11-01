import { useState } from 'react'
import {
  BRANCHES, SAMPLE_STATES, blochOf, blochOfAmps, branchState, correct, fidelityOf,
} from './teleport.js'

/**
 * Fig. — the whole protocol as one table, every branch and every state.
 *
 * The closing table follows each of Alice's four outcomes from her reading to
 * Bob's finished qubit, and the toggle switches between what Bob would have
 * without the correction and what he has with it.
 *
 * Both columns matter. Without the correction the fidelities are scattered and
 * mostly poor, which is what makes the two classical bits necessary rather
 * than a formality. With it, every row reads 1.000, for every state on the
 * picker, which is the claim the whole chapter has been building.
 */

export default function TeleportTable() {
  const [corrected, setCorrected] = useState(true)
  const [stateId, setStateId] = useState('odd')

  const sample = SAMPLE_STATES.find((s) => s.id === stateId)
  const want = blochOf(sample.theta, sample.phi)

  const rows = BRANCHES.map((b) => {
    const { p, amps } = branchState(sample.theta, sample.phi, b.q0, b.q1)
    const finalAmps = corrected ? correct(amps, b.gates) : amps
    const got = blochOfAmps(finalAmps)
    return { ...b, p, got, fid: fidelityOf(got, want) }
  })

  const allPerfect = rows.every((r) => r.fid > 0.999)

  return (
    <div className="fig8-panel fig-tt">
      <div className="fig8-chips" role="group" aria-label="What to show">
        <button
          type="button"
          className={`fig8-chip${corrected ? ' is-active' : ''}`}
          onClick={() => setCorrected(true)}
        >
          After Bob applies the correction
        </button>
        <button
          type="button"
          className={`fig8-chip${!corrected ? ' is-active' : ''}`}
          onClick={() => setCorrected(false)}
        >
          If he skipped it
        </button>
      </div>

      <div className="fig8-chips">
        <span className="fig8-label is-inline">Teleporting</span>
        {SAMPLE_STATES.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`fig8-chip${s.id === stateId ? ' is-active' : ''}`}
            onClick={() => setStateId(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <table className="fig8-table fig-tt-table">
        <thead>
          <tr>
            <th scope="col">Alice reads</th>
            <th scope="col">Chance</th>
            <th scope="col">Bob applies</th>
            <th scope="col">He ends with</th>
            <th scope="col">Fidelity</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.bits} className={r.fid > 0.999 ? '' : 'is-off'}>
              <th scope="row">{r.bits}</th>
              <td>{r.p.toFixed(2)}</td>
              <td>{corrected ? r.fix : 'nothing'}</td>
              <td>({r.got.x.toFixed(2)}, {r.got.y.toFixed(2)}, {r.got.z.toFixed(2)})</td>
              <td className="is-key">{r.fid.toFixed(3)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="fig8-note">
        The target is ({want.x.toFixed(2)}, {want.y.toFixed(2)}, {want.z.toFixed(2)}).
        Alice&apos;s bits are written q0 then q1, and the ket label is not used
        anywhere in this table for the reason the Superdense Coding lesson gave.
      </p>

      <p className={`fig8-verdict${corrected && allPerfect ? ' is-on' : ' is-warn'}`}>
        {corrected
          ? 'Every row reads 1.000, on every state in the picker. Not close, not on average: the same state Alice started with, whichever way her measurement happened to fall.'
          : 'Without the correction, one branch in four is right by luck and the rest are wrong. That is what the two classical bits are buying, and it is why the protocol cannot finish before they arrive.'}
      </p>
    </div>
  )
}
