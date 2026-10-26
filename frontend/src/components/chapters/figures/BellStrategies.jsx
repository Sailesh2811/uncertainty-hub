import { useState } from 'react'
import SettledReadout from './SettledReadout'

/**
 * Fig. - every prepared list of answers gives S = ±2.
 *
 * A local strategy fixes four answers in advance: A0 and A1 for Alice's two
 * settings, B0 and B1 for Bob's. Toggle them. The four products are the four
 * correlators of one run, and S = A0B0 + A0B1 + A1B0 − A1B1 is always +2 or
 * −2: whichever way the toggles go, one of B0 + B1 and B0 − B1 is zero and
 * the other is ±2. A random mix of lists averages these, so it stays within
 * 2 as well.
 */

const KEYS = ['A0', 'A1', 'B0', 'B1']
const sign = (v) => (v > 0 ? '+1' : '−1')
const num = (x) => (x === 0 ? '0' : `${x < 0 ? '−' : ''}${Math.abs(x)}`)

export default function BellStrategies() {
  const [v, setV] = useState({ A0: 1, A1: 1, B0: 1, B1: 1 })
  const terms = [
    { k: 'A0 B0', val: v.A0 * v.B0, s: 1 },
    { k: 'A0 B1', val: v.A0 * v.B1, s: 1 },
    { k: 'A1 B0', val: v.A1 * v.B0, s: 1 },
    { k: 'A1 B1', val: v.A1 * v.B1, s: -1 },
  ]
  const S = terms.reduce((acc, t) => acc + t.s * t.val, 0)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Pre-agreed answers">
        {KEYS.map((k) => (
          <button key={k} type="button" aria-pressed={v[k] > 0} className={`fig-dm-chip${v[k] > 0 ? ' is-on' : ''}`}
            onClick={() => setV((prev) => ({ ...prev, [k]: -prev[k] }))}>
            {k} = {sign(v[k])}
          </button>
        ))}
      </div>

      <div className="fig-dm-eigs">
        {terms.map((t) => (
          <div key={t.k} className="fig-dm-eig">
            <span className="fig-dm-eig-key">{t.s < 0 ? '− ' : '+ '}{t.k}</span>
            <span className="fig-dm-eig-track">
              <span className={`fig-dm-eig-fill${t.s * t.val < 0 ? ' is-neg' : ''}`} style={{ width: '50%', [t.s * t.val < 0 ? 'right' : 'left']: '50%' }} />
            </span>
            <b>{sign(t.s * t.val)}</b>
          </div>
        ))}
      </div>

      <p className="fig-dm-readout">
        <span>B0 + B1 = <b>{num(v.B0 + v.B1)}</b></span>
        <span>B0 − B1 = <b>{num(v.B0 - v.B1)}</b></span>
        <span>S = <b>{num(S)}</b></span>
      </p>
      <SettledReadout text={`Answers ${KEYS.map((k) => `${k} ${sign(v[k])}`).join(', ')}: S is ${S}.`} />
    </div>
  )
}
