import { useState } from 'react'
import { correlator, noisyBell } from '../../../lib/quantum/e91.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the six setting pairs of E91 and what each round is for.
 *
 * Alice picks 0° or 90°; Bob picks 0°, 45° or −45° (Bloch angles). Both at 0°
 * is a key round. Bob at ±45° is a test round, one of the four CHSH
 * correlators. Alice at 90° with Bob at 0° is discarded. Click a cell for
 * its correlator E = v cos(a − b) on a Werner pair of visibility v.
 */

const ALICE = [0, 90]
const BOB = [0, 45, -45]

function role(a, b) {
  if (b === 0) return a === 0 ? 'key' : 'discard'
  return 'test'
}
const LABEL = { key: 'Key round', test: 'Test round', discard: 'Discarded' }
const deg = (x) => `${x < 0 ? '−' : ''}${Math.abs(x)}°`
const fmt = (x) => `${x < -5e-4 ? '−' : ''}${Math.abs(x).toFixed(3)}`

export default function E91Rounds() {
  const [pick, setPick] = useState({ a: 0, b: 0 })
  const [v, setV] = useState(1)
  const rho = noisyBell(v)
  const E = correlator(rho, pick.a, pick.b)
  const r = role(pick.a, pick.b)
  const use = r === 'key'
    ? `The bits agree with probability ${((1 + E) / 2).toFixed(3)}; the disagreements are the key error Q = ${fmt((1 - E) / 2)}.`
    : r === 'test'
      ? `E enters S${pick.a === 90 && pick.b === -45 ? ' with a minus sign' : ''}.`
      : 'Neither key nor test: the settings are announced and the round is dropped.'

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Visibility v</span>
          <input type="range" min="0" max="1" step="0.01" value={v} onChange={(e) => setV(Number(e.target.value))}
            aria-label="Visibility v" aria-valuetext={v.toFixed(2)} />
          <b>{v.toFixed(2)}</b>
        </label>
      </div>

      <div role="group" aria-label="Setting pairs" style={{ display: 'grid', gridTemplateColumns: 'auto repeat(3, minmax(0, 1fr))', gap: '0.35rem', alignItems: 'center', fontFamily: 'var(--font-mono)', fontSize: 'var(--text-2xs)' }}>
        <span />
        {BOB.map((b) => <span key={b} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Bob {deg(b)}</span>)}
        {ALICE.map((a) => [
          <span key={`l${a}`} style={{ color: 'var(--text-muted)' }}>Alice {deg(a)}</span>,
          ...BOB.map((b) => {
            const on = pick.a === a && pick.b === b
            return (
              <button key={`${a}${b}`} type="button" aria-pressed={on} className={`fig-dm-chip${on ? ' is-on' : ''}`}
                onClick={() => setPick({ a, b })} style={{ opacity: role(a, b) === 'discard' && !on ? 0.6 : 1 }}>
                {LABEL[role(a, b)]}
              </button>
            )
          }),
        ])}
      </div>

      <p className="fig-dm-readout">
        <span>E({deg(pick.a)}, {deg(pick.b)}) = <b>{fmt(E)}</b></span>
        <span>{use}</span>
      </p>
      <SettledReadout text={`Alice ${deg(pick.a)}, Bob ${deg(pick.b)}: ${LABEL[r]}. E is ${fmt(E)}.`} />
    </div>
  )
}
