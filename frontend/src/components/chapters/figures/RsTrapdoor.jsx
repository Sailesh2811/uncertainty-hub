import { useState } from 'react'
import { trialDivision, pollardRho } from '../../../lib/pqc/rsa.js'
import { Chips } from './snShared.jsx'
import { grouped, TARGETS } from './rsShared.js'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - the trapdoor RSA is built on: multiplying two primes is one step,
 * finding them again is a search. Each row is counted by lib/pqc/rsa.js on
 * the modulus chosen, so the gap grows in front of the reader.
 */

const FACTORS = { 3233: [61, 53], 10403: [101, 103], 1000036000099: [1000003, 1000033] }

export default function RsTrapdoor() {
  const [N, setN] = useState(3233)
  const [p, q] = FACTORS[N]
  const td = trialDivision(N)
  const rho = pollardRho(N)

  return (
    <div className="fig-dm-panel">
      <Chips label="Modulus" options={TARGETS.map((t) => ({ value: t.N, label: t.label }))} value={N} onChange={setN} />
      <table className="fig-bell-table" aria-label="Work to multiply and to factor">
        <thead>
          <tr><th scope="col">Direction</th><th scope="col">Method</th><th scope="col">Work</th></tr>
        </thead>
        <tbody>
          <tr><td>Multiply</td><td>{grouped(p)} × {grouped(q)}</td><td>1 multiplication</td></tr>
          <tr><td>Factor</td><td>Trial division</td><td>{grouped(td.divisions)} divisions</td></tr>
          <tr><td>Factor</td><td>Pollard rho</td><td>{grouped(rho.steps)} steps</td></tr>
        </tbody>
      </table>
      <p className="fig-dm-readout">
        <span>N: <b>{grouped(N)}</b></span>
        <span>Smallest factor found: <b>{grouped(td.factor)}</b></span>
      </p>
      <SettledReadout text={`Factoring ${N} takes ${td.divisions} divisions by trial division and ${rho.steps} steps by Pollard rho.`} />
    </div>
  )
}
