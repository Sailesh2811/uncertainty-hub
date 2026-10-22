/**
 * "The chapter on one page" for the multi qubit course (registers, superdense
 * coding, teleportation, networking): each claim the chapter made, next to the
 * part and the reason it rests on. Plain text only, so the recap reads aloud
 * the same as it looks. The misconceptions stay inline as Trap boxes in their
 * own parts; this table restates claims, not traps.
 */
export default function ProtocolRecap({ caption, rows }) {
  return (
    <div className="pr-recap">
      <table>
        {caption && <caption>{caption}</caption>}
        <thead>
          <tr>
            <th scope="col">Part</th>
            <th scope="col">Claim</th>
            <th scope="col">What it rests on</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.claim}>
              <td className="pr-recap-part">{r.part}</td>
              <th scope="row">{r.claim}</th>
              <td>{r.rests}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
