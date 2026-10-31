import { ROADMAPS } from '../../../lib/ft/roadmap.js'

/**
 * Fig. - Roadmaps as the companies stated them.
 *
 * One row per company: what it said it would build, and when it said so.
 * Every row is a plan, not a result, and the caption says to read it that
 * way.
 */
export default function NrRoadmap() {
  return (
    <div className="fig-nm-recap">
      <table>
        <thead>
          <tr>
            <th scope="col">Company</th>
            <th scope="col">What it said it would build</th>
            <th scope="col">When it said so</th>
          </tr>
        </thead>
        <tbody>
          {ROADMAPS.map((r) => (
            <tr key={r.who}>
              <th scope="row">{r.who}</th>
              <td>{r.said}</td>
              <td>{r.when}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
