import { useState } from 'react'
import { vertices, bestVertex, FACTORY } from '../../../lib/optimisation/linear.js'
import LpPlot from './LpPlot.jsx'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - the graphical method. The dashed line is every plan with profit Z.
 * Raise Z and the line slides out parallel to itself; the last point of the
 * region it touches is the optimum, and it is always a corner. Change the
 * profits and a different corner wins; at 3 and 2 the line lies along an
 * edge and two corners tie.
 */

const PROFITS = [
  { key: '35', label: 'Profit 3 and 5', c: [3, 5] },
  { key: '32', label: 'Profit 3 and 2', c: [3, 2] },
  { key: '15', label: 'Profit 1 and 5', c: [1, 5] },
]

export default function LpCorners() {
  const [key, setKey] = useState('35')
  const [z, setZ] = useState(20)
  const c = PROFITS.find((p) => p.key === key).c
  const lp = { ...FACTORY, c }
  const corners = vertices(lp)
  const best = bestVertex(lp)
  const top = best.z.valueOf()
  const touches = corners.filter((p) => p.z.valueOf() >= z - 1e-9)
  const ties = corners.filter((p) => p.z.eq(best.z))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Profits">
        {PROFITS.map((p) => (
          <button key={p.key} type="button" className={`fig-dm-chip${p.key === key ? ' is-on' : ''}`} aria-pressed={p.key === key} onClick={() => setKey(p.key)}>
            {p.label}
          </button>
        ))}
      </div>
      <div className="fig-dm-controls">
        <OsSlider label="Profit line Z" value={z} min={0} max={45} step={1} onChange={setZ} aria="Profit line Z" />
      </div>
      <LpPlot lp={lp} box={[7, 10]} isoZ={z} mark={z >= top - 1e-9 && z <= top + 1e-9 ? [best.x.valueOf(), best.y.valueOf()] : null}
        label={`The factory region with the line Z = ${z}. The best corner is (${best.x}, ${best.y}) with Z = ${best.z}.`} />
      <table className="fig-bell-table" aria-label="Profit at each corner">
        <thead><tr><th scope="col">Corner (x1, x2)</th><th scope="col">Z</th></tr></thead>
        <tbody>
          {corners.map((p) => (
            <tr key={`${p.x},${p.y}`}>
              <td>({String(p.x)}, {String(p.y)})</td>
              <td>{p.z.eq(best.z) ? <b>{String(p.z)}</b> : String(p.z)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="fig-dm-readout">
        <span>Best Z: <b>{String(best.z)}</b></span>
        <span>Corners reaching Z ≥ {z}: <b>{touches.length}</b></span>
        <span>Best corners: <b>{ties.map((p) => `(${p.x}, ${p.y})`).join(' and ')}</b></span>
      </p>
      <SettledReadout text={`Profits ${c.join(' and ')}: best Z ${best.z} at ${ties.map((p) => `(${p.x}, ${p.y})`).join(' and ')}.`} />
    </div>
  )
}
