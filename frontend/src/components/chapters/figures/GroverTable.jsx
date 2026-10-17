import { useState } from 'react'

/**
 * Fig. — the chapter on one page, arranged as claim against reality.
 *
 * Grover attracts a specific set of half-true sentences, and they are half-true
 * in a way that matters: "searches a database in root N" is close enough to
 * pass in conversation and wrong in the two places that decide whether the
 * algorithm can be used on a given problem. A reader who leaves with it will
 * reach for Grover on a sorted index and be surprised.
 *
 * So each row is a sentence a reader might repeat after a short account, and
 * the second column is what is actually the case. Selecting a row gives the
 * reason. The facts panel underneath is the ordinary reference summary.
 */

const CLAIMS = [
  {
    claim: 'It searches a database in root N time',
    truth: 'No',
    why: 'It makes about root N calls to a checker. If the data really is a list in memory, then loading it into a quantum register costs about N operations first, which drowns the saving. Grover pays off when the checker is a computation, such as testing a key or checking a formula, and no list exists at all.',
  },
  {
    claim: 'The oracle looks the answer up',
    truth: 'No',
    why: 'The oracle is a circuit that recognises an answer, and it is built from the problem. It flips the sign of any input it accepts. If you already had something that could look the answer up, you would not need to search.',
  },
  {
    claim: 'It checks every candidate at once',
    truth: 'Not usefully',
    why: 'One oracle call does act on every candidate at once, and the result is invisible: all it does is put a sign on the marked amplitude, and probabilities cannot see signs. The work is done by the diffusion steps, which turn that sign into height, and there are about root N of those.',
  },
  {
    claim: 'More iterations give a better answer',
    truth: 'No',
    why: 'The iteration is a rotation by a fixed angle. Past the best count the state rotates beyond the marked item and the chance of success falls. At N = 4, two iterations put you back at 25 percent, which is where you started.',
  },
  {
    claim: 'It returns the right answer with certainty',
    truth: 'Almost never',
    why: 'The best whole number of iterations usually lands slightly short of a right angle, so success is high but not 1. N = 4 is the exception where it lands exactly. In practice you measure, check the result with the same checker, and repeat if it fails.',
  },
  {
    claim: 'It breaks AES-128 down to 64 bits of work',
    truth: 'On paper',
    why: 'The query count is 2^64, and those queries are full reversible evaluations of AES that have to run one after another on error corrected hardware. Sequential 2^64 is not a computation anyone can run. Doubling the key length is the standard response, and it is cheap.',
  },
  {
    claim: 'Nothing beats it for this problem',
    truth: 'Yes',
    why: 'Any quantum algorithm with nothing but the checker needs about root N queries, which was proved before Grover was found. So the algorithm is optimal, and the quadratic factor is the whole of what unstructured search can ever give.',
  },
]

const FACTS = [
  { k: 'The problem', v: 'Find an input a checker accepts, with no structure to exploit' },
  { k: 'Classical cost', v: 'About N over 2 queries on average, N in the worst case' },
  { k: 'Quantum cost', v: 'About (pi/4) root N oracle calls, and the same number of diffusion steps' },
  { k: 'The oracle', v: 'Flips the sign of a marked state and changes no probability' },
  { k: 'The diffusion', v: 'Reflects every amplitude about their mean, turning sign into height' },
  { k: 'Together', v: 'A rotation by 2 asin(root M over N) per iteration, in a plane' },
  { k: 'Stop at', v: 'k about (pi/4) root (N over M), known before the run starts' },
  { k: 'Fails when', v: 'M is unknown, or the checker is expensive, or the data has to be loaded' },
]

export default function GroverTable() {
  const [open, setOpen] = useState(null)

  return (
    <div className="fig12-panel fig-grv-table">
      <table className="fig12-table fig-grv-claims">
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

      <p className="fig12-label">Select a row for the reason.</p>

      {open !== null && (
        <p className={`fig12-verdict${CLAIMS[open].truth === 'No' ? ' is-warn' : ' is-on'}`}>
          {CLAIMS[open].why}
        </p>
      )}

      <dl className="fig12-readout fig-grv-facts">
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
