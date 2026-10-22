/**
 * "The chapter on one page" for the Quantum Foundations chapters: each claim
 * the chapter made, next to what it rests on (a part, a figure, a formula).
 * Plain text only in both columns, so the recap reads aloud the same as it
 * looks. Traps are not restated here; they stay inline where they were met.
 */
export default function FoundationsRecap({ caption, rows }) {
  return (
    <div className="fnd-recap">
      <table>
        {caption && <caption>{caption}</caption>}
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
