import { CLAIMS } from '../../../lib/ft/roadmap.js'

/**
 * Fig. - Four advantage claims and what classical computing answered.
 *
 * One row per claim, dated, with the task, the claim as its authors made it
 * and the classical reply. The pattern is the content: every finite claim so
 * far has been narrowed by better classical algorithms, while none of the
 * replies refutes the asymptotic argument.
 */
export default function NrClaims() {
  return (
    <div className="fig-nm-recap">
      <table>
        <thead>
          <tr>
            <th scope="col">Year and device</th>
            <th scope="col">The claim</th>
            <th scope="col">The classical reply</th>
          </tr>
        </thead>
        <tbody>
          {CLAIMS.map((c) => (
            <tr key={c.who}>
              <th scope="row">{c.year}, {c.who}. <span style={{ fontWeight: 400 }}>{c.task}</span></th>
              <td>{c.claim}</td>
              <td>{c.reply}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
