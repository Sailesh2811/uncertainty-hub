import { useState } from 'react'

/**
 * Fig. — the chapter on one page, arranged as claim against reality.
 *
 * Phase estimation collects a different kind of misunderstanding from the one
 * chapter 10 corrected. Nobody thinks it is secretly classical. What readers
 * do think, and what short accounts encourage, is that it is a general
 * eigenvalue solver: hand it a matrix, receive its eigenvalues. Every row here
 * that says "no" is a version of that.
 *
 * The three real preconditions are worth stating together, because an
 * application only works when it can meet all three: you need U as a circuit,
 * you need its powers cheaply, and you need a state close to the eigenvector
 * you care about. Chemistry meets the first two and struggles with the third,
 * which is the whole reason the variational methods in the next lesson exist.
 */

const CLAIMS = [
  {
    claim: 'It finds the eigenvalues of any matrix',
    truth: 'No',
    why: 'It reads the phase of a unitary, and only of a unitary. A general matrix is not unitary and has no phase to read. A Hamiltonian is turned into one by simulating its time evolution first, which is a whole separate circuit and the subject of a later lesson.',
  },
  {
    claim: 'It needs the eigenvector to start with',
    truth: 'Yes, or close to it',
    why: 'The circuit as written assumes the second register holds an eigenvector. Feed it a superposition of several and the result is still meaningful: the register reads one of the eigenphases, chosen at random with probability equal to that eigenvector\'s weight in the state you fed it. So a state with a large overlap on the eigenvector you want is enough. A state with tiny overlap means many repetitions.',
  },
  {
    claim: 'The eigenvector is used up',
    truth: 'No',
    why: 'Every operation touching it is controlled and every one leaves it unchanged, because it is an eigenvector. That is what makes the algorithm possible at all: one copy serves all n counting qubits, and it comes out ready to be used again.',
  },
  {
    claim: 'More counting qubits means more precision',
    truth: 'Yes, and more work',
    why: 'Each qubit halves the spacing of the grid, so the precision really is exponential in n. It also doubles the number of applications of U, so the circuit depth is exponential in n too. The precision is not free, it is bought at a fixed exchange rate.',
  },
  {
    claim: 'The answer can be wrong',
    truth: 'Yes',
    why: 'When phi is not exactly representable the register can report a neighbouring value, or occasionally a distant one. The chance of landing on one of the two nearest values is at least 81 percent whatever phi is, and extra counting qubits or repeated runs push that as close to certainty as you like.',
  },
  {
    claim: 'It is the same thing as the QFT',
    truth: 'Not the same, built on it',
    why: 'The kickbacks put the counting register into exactly the state the QFT of the answer would be. The inverse transform then reads that state as a number. So the QFT is the readout half of this algorithm, and the kickback ladder is the half that has anything to do with U.',
  },
]

const FACTS = [
  { k: 'What it reads', v: 'phi in U|u⟩ = e^(2 pi i phi)|u⟩, one number between 0 and 1' },
  { k: 'Registers', v: 'n counting qubits, plus whatever U acts on' },
  { k: 'Circuit', v: 'Hadamards, controlled U^(2^j) for each j, then the inverse QFT' },
  { k: 'Resolution', v: '1 over 2^n, so n bits of phi' },
  { k: 'Cost', v: '2^n minus 1 applications of U, and about n squared over two readout gates' },
  { k: 'Needs', v: 'U as a circuit, its powers cheaply, and a state overlapping the eigenvector' },
  { k: 'Guarantee', v: 'At least 81 percent on one of the two nearest values, for every phi' },
  { k: 'Used by', v: 'Shor, amplitude estimation, and quantum chemistry energies' },
]

export default function QpeTable() {
  const [open, setOpen] = useState(null)

  return (
    <div className="fig11-panel">
      <table className="fig11-table fig-qpe-claims">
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

      <p className="fig11-label">Select a row for the reason.</p>

      {open !== null && (
        <p className={`fig11-verdict${CLAIMS[open].truth === 'No' ? ' is-warn' : ' is-on'}`}>
          {CLAIMS[open].why}
        </p>
      )}

      <dl className="fig11-readout fig-qpe-facts">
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
