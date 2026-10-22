/**
 * Fig. - the chapter on one page: each claim the chapter made, next to the
 * figure or derivation it rests on.
 *
 * This used to be a "what people say, and is it true" table, which restated
 * the inline traps a second time. The traps stay where they were taught; this
 * is the recap. TQC_CLAIMS in topological.js is still pinned by its test.
 */

const ROWS = [
  { claim: 'Inside the topological phase, |mu| < 2t, a Kitaev chain leaves one unpaired Majorana mode at each end.', rests: 'The Hamiltonian rewritten in Majorana halves, and the splitting figure, where the line goes flat once mu passes 2t.' },
  { claim: 'The splitting between the two qubit states falls exponentially with wire length, by mu / 2t per site.', rests: 'Exact diagonalization in the splitting figure; the slope is checked against mu / 2t in its test.' },
  { claim: 'Four anyons share exactly two states, so four anyons are one qubit, and no single anyon holds any of it.', rests: 'The fusion rules and the fusion space count, which grows by 1.414 per Ising anyon and 1.618 per Fibonacci anyon.' },
  { claim: 'A braid gate depends only on which strands crossed, so there is no pulse parameter to calibrate.', rests: 'The braid figure, where the matrix is computed from the crossing sequence and nothing else.' },
  { claim: 'Ising braiding reaches exactly 24 gates, the single qubit Clifford group, and never comes closer to T than 0.2759.', rests: 'Exact group closure in the reach figure, which stops growing at braid length four.' },
  { claim: 'Fibonacci braiding is universal on its own.', rests: 'The same search on the same targets, where the Fibonacci distance is still falling when the search ends.' },
  { claim: 'The total error has a floor, exp(-gap / kT), that wire length does not lower.', rests: 'The two channel figure, where the splitting crosses the thermal floor at a finite length.' },
]

export default function TqcClaimsTable() {
  return (
    <div className="fig12-panel fig-tqc-table">
      <table className="fig12-table fig-tqc-claims">
        <thead>
          <tr><th scope="col">Claim</th><th scope="col">What it rests on</th></tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row.claim}>
              <th scope="row">{row.claim}</th>
              <td>{row.rests}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
