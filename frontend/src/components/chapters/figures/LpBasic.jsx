import { useState } from 'react'
import { basicSolutions, FACTORY } from '../../../lib/optimisation/linear.js'
import LpPlot from './LpPlot.jsx'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - basic solutions. In standard form the factory has 5 variables and
 * 3 equations. Choose 3 variables to be basic, set the other 2 to zero, and
 * solve: that is a basic solution. Of the 10 choices, 2 cannot be solved,
 * 3 give a negative value, and 5 are feasible. Those 5 are exactly the 5
 * corners of the region.
 */

const ALL = basicSolutions(FACTORY)

export default function LpBasic() {
  const [k, setK] = useState(ALL.findIndex((s) => s.basis.join(',') === 'x1,x2,s1'))
  const s = ALL[k]
  const verdict = s.singular ? 'Cannot be solved' : s.feasible ? 'Feasible: a corner' : 'Infeasible: a value is negative'

  return (
    <div className="fig-dm-panel">
      <label className="fig-dm-slider" style={{ gridTemplateColumns: 'minmax(5.5rem, auto) 1fr' }}>
        <span>Basic variables</span>
        <select value={k} onChange={(e) => setK(Number(e.target.value))} aria-label="Basic variables">
          {ALL.map((b, i) => <option key={b.basis.join(',')} value={i}>{b.basis.join(', ')}</option>)}
        </select>
      </label>
      <LpPlot lp={FACTORY} box={[7, 10]}
        mark={!s.singular && s.x[0].valueOf() >= 0 && s.x[1].valueOf() >= 0 && s.x[0].valueOf() <= 7 && s.x[1].valueOf() <= 10 ? [s.x[0].valueOf(), s.x[1].valueOf()] : null}
        label={`Basic variables ${s.basis.join(', ')}: ${verdict}.`} />
      {s.singular ? (
        <p className="fig-dm-readout"><span>These three columns are not independent, so the equations have no unique solution.</span></p>
      ) : (
        <p className="fig-dm-readout">
          {['x1', 'x2', 's1', 's2', 's3'].map((nm, j) => <span key={nm}>{nm}: <b>{String(s.values[j])}</b></span>)}
        </p>
      )}
      <p className="fig-dm-note">{verdict}. Of all 10 choices, {ALL.filter((b) => b.feasible).length} are feasible, {ALL.filter((b) => !b.singular && !b.feasible).length} infeasible and {ALL.filter((b) => b.singular).length} cannot be solved.</p>
      <SettledReadout text={`Basis ${s.basis.join(', ')}: ${verdict}.`} />
    </div>
  )
}
