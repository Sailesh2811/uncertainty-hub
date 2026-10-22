/**
 * "The chapter on one page" for the hardware chapters: each claim the chapter
 * made, next to what it rests on (a formula, a measurement, a figure). Plain
 * text only in both columns, so the recap reads aloud the same as it looks.
 */
export default function HardwareRecap({ caption, rows }) {
  return (
    <div className="hw-recap">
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
