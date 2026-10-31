import { useState } from 'react'
import { shorClassical, successFraction, gcd } from '../../../lib/pqc/rsa.js'
import { Chips } from './snShared.jsx'
import { REASONS } from './rsShared.js'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - the classical half of Shor's algorithm. A quantum computer's only
 * job is the order r of a mod N. Given r, two gcds give the factors, unless
 * r is odd or a^(r/2) is −1 mod N, in which case another a is tried. The
 * order here is found by brute force, which is exactly the step that is
 * hopeless classically at real key sizes.
 */

const MODULI = [15, 21, 3233]
const BASES = { 15: [2, 7, 14], 21: [2, 4, 5, 8, 10, 13], 3233: [2, 3, 5, 7] }

export default function RsOrder() {
  const [N, setN] = useState(21)
  const [a, setA] = useState(2)
  const base = BASES[N].includes(a) ? a : BASES[N][0]
  const run = shorClassical(N, base)
  const succ = successFraction(N)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Modulus N" options={MODULI.map((m) => ({ value: m, label: `N = ${m}` }))} value={N}
          onChange={(m) => { setN(m); setA(BASES[m][0]) }} />
        <Chips label="Base a" options={BASES[N].map((b) => ({ value: b, label: `a = ${b}` }))} value={base} onChange={setA} />
      </div>
      <p className="fig-dm-readout">
        <span>Order r: <b>{run.r ?? '·'}</b></span>
        <span>a<sup>r/2</sup> mod N: <b>{run.half ?? '·'}</b></span>
        <span>Factors: <b>{run.factors ? run.factors.join(' × ') : 'none'}</b></span>
      </p>
      <p className="fig-dm-note">{REASONS[run.reason]}</p>
      <p className="fig-dm-readout">
        <span>Bases that work: <b>{succ.good} of {succ.total}</b></span>
        <span>gcd(a, N): <b>{gcd(base, N)}</b></span>
      </p>
      <SettledReadout text={`N ${N}, a ${base}: order ${run.r ?? 'none'}, ${run.factors ? `factors ${run.factors.join(' and ')}` : 'no factors'}.`} />
    </div>
  )
}
