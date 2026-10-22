/**
 * "The chapter on one page" for the variational and applied course (VQE,
 * QAOA, Hamiltonian simulation and the three research chapters that follow
 * them): each claim the chapter made, next to what it rests on (a proof, a
 * figure, a measured number). It replaces the old claims-and-traps tables,
 * because those restated the inline Traps a second time. Plain text in both
 * columns, so the recap reads aloud the same as it looks.
 */
export default function VariationalRecap({ rows }) {
  return (
    <div className="va-recap">
      <table>
        <thead>
          <tr>
            <th scope="col">Claim</th>
            <th scope="col">What it rests on</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.claim}>
              <th scope="row">{r.claim}</th>
              <td>{r.rests}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
