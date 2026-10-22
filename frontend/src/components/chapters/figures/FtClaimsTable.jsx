/**
 * Fig. - the chapter on one page: each claim the chapter made, next to the
 * figure or derivation it rests on.
 *
 * This used to be a "what people say, and is it true" table, which restated
 * the inline traps a second time. The traps stay where they were taught; this
 * is the recap. FT_CLAIMS in faultTolerance.js is still pinned by its test.
 */

const ROWS = [
  { claim: 'Error correction is a property of a code. Fault tolerance is a property of the circuits that run it.', rests: 'The fault spread figure: one X fault on a shared ancilla lands on four data qubits of a distance 3 code.' },
  { claim: 'A gadget is fault tolerant when one fault inside it leaves at most one error per code block.', rests: 'The cat state ancilla in the same figure, where each ancilla controls one CNOT and one fault reaches one data qubit.' },
  { claim: 'Below threshold, concatenation drives the logical error rate down doubly exponentially at polylogarithmic cost.', rests: 'The recursion p_L = p_th (p / p_th)^(2^L) and the concatenation figure, with 7^L qubits per logical qubit.' },
  { claim: 'The surface code is the default because its threshold, near 10^-2, is a hundred times higher than concatenation.', rests: 'The same recursion with p_th = 10^-4, set against hardware at about 10^-3.' },
  { claim: 'No code has a transversal universal gate set, so some gate is always built another way.', rests: 'The Eastin-Knill theorem, and the transversal gate table: Steane lacks T, Reed-Muller lacks H.' },
  { claim: 'Magic state distillation turns 15 states with error p into one with error 35 p^3, using only Clifford gates.', rests: 'The distillation figure, including the fixed point near 0.169 above which rounds make things worse.' },
  { claim: 'A computation spends two budgets: about 2d^2 physical qubits per logical qubit, and about d code cycles per non-Clifford gate.', rests: 'The resource table, which reproduces the published code distance of 27 for RSA-2048 from logical counts alone.' },
]

export default function FtClaimsTable() {
  return (
    <div className="fig12-panel fig-ft-claims-panel">
      <table className="fig12-table fig-ft-claims">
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
