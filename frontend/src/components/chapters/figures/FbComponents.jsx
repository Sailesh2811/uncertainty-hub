import { WDM_COMPONENTS } from '../../../lib/comm/fibres.js'

/**
 * Fig. - The parts of a WDM system, as a table: what each does and a typical
 * scale. The values are typical ranges, not one product.
 */
export default function FbComponents() {
  return (
    <div className="fig-nm-recap">
      <table>
        <thead>
          <tr>
            <th scope="col">Part</th>
            <th scope="col">What it does</th>
            <th scope="col">Typical scale</th>
          </tr>
        </thead>
        <tbody>
          {WDM_COMPONENTS.map((c) => (
            <tr key={c.name}>
              <th scope="row">{c.name}</th>
              <td>{c.does}</td>
              <td>{c.typical}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
