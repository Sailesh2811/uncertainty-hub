import { useState } from 'react'
import { simplex, pointAt, FACTORY } from '../../../lib/optimisation/linear.js'
import LpPlot from './LpPlot.jsx'
import LpTableau from './LpTableau.jsx'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - the simplex method on the factory, one tableau per step. Each
 * pivot moves from one corner to a neighbouring corner with a higher Z; the
 * line on the plot is the path. The largest-coefficient rule takes 2 pivots;
 * Bland's rule takes 3 and still ends at (2, 6).
 */

const RULES = [['dantzig', 'Largest coefficient'], ['bland', 'Bland’s rule']]
const RUNS = { dantzig: simplex(FACTORY), bland: simplex(FACTORY, { rule: 'bland' }) }

export default function LpSimplex() {
  const [rule, setRule] = useState('dantzig')
  const [k, setK] = useState(0)
  const res = RUNS[rule]
  const last = res.steps.length - 1
  const at = Math.min(k, last)
  const step = res.steps[at]
  const path = res.steps.slice(0, at + 1).map((s) => pointAt(res, s).map((v) => v.valueOf()))
  const here = pointAt(res, step)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Rule">
        {RULES.map(([v, l]) => (
          <button key={v} type="button" className={`fig-dm-chip${v === rule ? ' is-on' : ''}`} aria-pressed={v === rule} onClick={() => { setRule(v); setK(0) }}>{l}</button>
        ))}
      </div>
      <div className="fig-dm-controls">
        <OsSlider label="Tableau" value={at} min={0} max={last} step={1} onChange={setK} aria="Tableau number" show={(v) => `${v} of ${last}`} />
      </div>
      <LpPlot lp={FACTORY} box={[7, 10]} path={path} label={`Tableau ${at}: the corner (${here.join(', ')}) with Z = ${step.z}.`} />
      <LpTableau res={res} step={step} caption={`Tableau ${at} of the factory`} />
      <p className="fig-dm-readout">
        <span>Corner: <b>({here.map(String).join(', ')})</b></span>
        <span>Z: <b>{String(step.z)}</b></span>
        <span>Pivots in all: <b>{res.pivots}</b></span>
      </p>
      <SettledReadout text={`Tableau ${at}: corner (${here.join(', ')}), Z ${step.z}.`} />
    </div>
  )
}
