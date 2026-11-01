import { useState } from 'react'
import { fermatPasses, millerRabinPasses, trialDivision } from '../../../lib/pqc/rsa.js'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - two tests for "is n prime?" with the base 2. Fermat's test asks
 * whether 2^(n−1) mod n is 1. Miller-Rabin asks a stricter question about the
 * same power. 561 is the smallest number that fools Fermat for every base
 * that shares no factor with it; Miller-Rabin catches it with base 2.
 */

const NUMBERS = [61, 341, 561, 3233, 7919]

const verdict = (pass) => (pass ? 'probably prime' : 'composite')

export default function RsPrimality() {
  const [n, setN] = useState(561)
  const f = fermatPasses(n, 2)
  const mr = millerRabinPasses(n, 2)
  const td = trialDivision(n)
  const truth = td.factor === null ? 'prime' : `composite, ${td.factor} × ${n / td.factor}`

  return (
    <div className="fig-dm-panel">
      <Chips label="Number n" options={NUMBERS.map((v) => ({ value: v, label: `n = ${v}` }))} value={n} onChange={setN} />
      <table className="fig-bell-table" aria-label="Two primality tests with base 2">
        <thead>
          <tr><th scope="col">Test, base 2</th><th scope="col">Says</th></tr>
        </thead>
        <tbody>
          <tr><td>Fermat</td><td>{verdict(f)}</td></tr>
          <tr><td>Miller-Rabin</td><td>{verdict(mr)}</td></tr>
          <tr><td>Trial division (the truth)</td><td>{truth}</td></tr>
        </tbody>
      </table>
      <SettledReadout text={`${n}: Fermat says ${verdict(f)}, Miller-Rabin says ${verdict(mr)}. In fact ${truth}.`} />
    </div>
  )
}
