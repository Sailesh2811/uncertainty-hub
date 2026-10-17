import { useState } from 'react'
import { CLAIMS } from './shor.js'

/**
 * Fig. - the chapter on one page, arranged as claim against reality.
 *
 * Shor's algorithm is described badly more often than it is described, and the
 * two sentences that do the most damage are the first two rows here. "A
 * quantum computer factors the number" removes the reduction, which is most of
 * the algorithm. "It tries every exponent at once" removes the interference,
 * which is all of the speedup. Both are repeated constantly, including in
 * places that should know better.
 *
 * Selecting a row gives the reason it holds or fails. The panel underneath is
 * the ordinary reference summary a reader would want to keep.
 */

const FACTS = [
  { k: 'The problem', v: 'Factor N. Reduced, entirely classically, to finding the order of a random a modulo N' },
  { k: 'The quantum part', v: 'Period finding: one register of exponents, one of residues, and an inverse Fourier transform' },
  { k: 'The trick', v: 'A comb of spacing r transforms into peaks of spacing 2^n over r, whatever the comb offset is' },
  { k: 'The measurement', v: 'One integer k, near a multiple of 2^n over r. Not the period, and not certain' },
  { k: 'The classical finish', v: 'Continued fractions on k over 2^n gives r, then gcd of a^(r/2) plus or minus 1 with N' },
  { k: 'Failure modes', v: 'An outcome with no usable fraction, an odd order, or a^(r/2) equal to minus one' },
  { k: 'The cost', v: 'About 3n logical qubits and 0.3 n cubed Toffoli gates, dominated by modular exponentiation' },
  { k: 'The consequence', v: 'RSA, Diffie-Hellman and elliptic curve cryptography all fall to it, once such a machine exists' },
]

export default function ShorTable() {
  const [open, setOpen] = useState(null)

  return (
    <div className="fig12-panel fig-shor-claims-panel">
      <table className="fig12-table fig-shor-claims">
        <thead>
          <tr><th>What people say</th><th>True?</th></tr>
        </thead>
        <tbody>
          {CLAIMS.map((row, i) => (
            <tr
              key={row.id}
              className={i === open ? 'is-current' : ''}
            >
              <th scope="row">
                <button type="button" className="chapter-row-pick" aria-pressed={i === open} onClick={() => setOpen(i === open ? null : i)}>{row.text}</button>
              </th>
              <td className={row.holds ? 'is-key' : 'is-neg'}>{row.holds ? 'Yes' : 'No'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="fig12-label">Select a row for the reason.</p>

      {open !== null && (
        <p className={`fig12-verdict${CLAIMS[open].holds ? ' is-on' : ' is-warn'}`}>
          {CLAIMS[open].why}
        </p>
      )}

      <dl className="fig12-readout fig-shor-facts">
        {FACTS.map((f) => (
          <div key={f.k}>
            <dt>{f.k}</dt>
            <dd>{f.v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
