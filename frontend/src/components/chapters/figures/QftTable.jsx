import { useState } from 'react'

/**
 * Fig. — the chapter on one page, arranged as claim against reality.
 *
 * Most summary tables in this course list steps. This one lists beliefs,
 * because the QFT is the first topic in the track where the common
 * understanding is not merely incomplete but wrong, and a reader who leaves
 * with "it is an exponentially fast FFT" has learned something they will have
 * to unlearn before they can read anything serious about Shor.
 *
 * So each row is a sentence a reader might repeat after a short account of the
 * algorithm, and the second column is what is actually true. Selecting a row
 * gives the reason. The facts panel underneath is the ordinary reference.
 */

const CLAIMS = [
  {
    claim: 'It is an exponentially faster FFT',
    truth: 'No',
    why: 'The transform itself is cheap, and it sits between two expensive steps. Loading an arbitrary vector of 2^n amplitudes costs about 2^n gates, and reading the transformed amplitudes back out costs a number of shots that grows with N. Neither cost appears in the gate count, and together they are larger than the classical transform.',
  },
  {
    claim: 'It computes the Fourier transform of your data',
    truth: 'Yes, but',
    why: 'It really does apply the discrete Fourier matrix to the amplitudes, exactly and unitarily. What it does not do is give them to you. The result is a quantum state, and the only thing you can do with a state is measure it, which returns one index.',
  },
  {
    claim: 'The output is entangled',
    truth: 'No',
    why: 'The transform of a basis state factors completely into n independent single qubit states, each holding one binary fraction of x. That is the product form, and it is the reason a quadratic circuit is enough. Check it by reading any wire’s Bloch length: it is 1.',
  },
  {
    claim: 'You can see the answer by measuring',
    truth: 'Not directly',
    why: 'Every output amplitude of the transform of a basis state has the same magnitude, so a measurement in the computational basis is uniformly random regardless of the input. The answer is entirely in the phases, and phases are not what a measurement returns.',
  },
  {
    claim: 'The swaps at the end matter',
    truth: 'Only for bookkeeping',
    why: 'The construction naturally produces the register in reverse bit order, and the swaps put it back. They change no phase and no probability, and a compiler usually removes them by relabelling the wires instead.',
  },
  {
    claim: 'It is worth building anyway',
    truth: 'Yes',
    why: 'Because periodic structure survives it as position. A state spread over every multiple of r transforms into peaks at multiples of N over r, so one measurement is informative about r. That is period finding, and it is what Shor’s algorithm is built on.',
  },
]

const FACTS = [
  { k: 'What it is', v: 'The discrete Fourier matrix, applied to 2^n amplitudes as a unitary' },
  { k: 'On a basis state', v: 'Equal magnitudes everywhere, phases winding x times across the register' },
  { k: 'Product form', v: 'n independent wires, wire j holding the binary fraction of x to j places' },
  { k: 'Circuit', v: 'One H per wire, one controlled rotation per pair, then swaps' },
  { k: 'Cost', v: 'About n squared over two gates, or n log n if the tiny rotations are dropped' },
  { k: 'Cannot', v: 'Load arbitrary data cheaply, or hand back the transformed amplitudes' },
  { k: 'Can', v: 'Turn a period into a measurable position' },
  { k: 'Used by', v: 'Phase estimation, and through it Shor’s algorithm' },
]

export default function QftTable() {
  const [open, setOpen] = useState(null)

  return (
    <div className="fig10-panel fig-qft-table">
      <table className="fig10-table fig-qft-claims">
        <thead>
          <tr><th>What people say</th><th>True?</th></tr>
        </thead>
        <tbody>
          {CLAIMS.map((row, i) => (
            <tr
              key={row.claim}
              className={i === open ? 'is-current' : ''}
            >
              <th scope="row">
                <button type="button" className="chapter-row-pick" aria-pressed={i === open} onClick={() => setOpen(i === open ? null : i)}>{row.claim}</button>
              </th>
              <td className={row.truth === 'No' ? 'is-neg' : 'is-key'}>{row.truth}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="fig10-label">Select a row for the reason.</p>

      {open !== null && (
        <p className={`fig10-verdict${CLAIMS[open].truth === 'No' ? ' is-warn' : ' is-on'}`}>
          {CLAIMS[open].why}
        </p>
      )}

      <dl className="fig10-readout fig-qft-facts">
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
