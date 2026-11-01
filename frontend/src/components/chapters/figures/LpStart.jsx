import { useState } from 'react'
import { simplex, pointAt, DIET } from '../../../lib/optimisation/linear.js'
import LpPlot from './LpPlot.jsx'
import LpTableau from './LpTableau.jsx'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - starting the diet problem, where the origin is not feasible. Each
 * ≥ row gets a surplus and an artificial variable, and the artificials make
 * the first basis. Big M charges each artificial a huge cost M in the
 * objective; two-phase first minimises the artificials alone, then switches
 * to the real cost. Both leave the origin, pass (0, 2), and end at
 * (6/5, 8/5) with cost 36/5.
 */

const METHODS = [['bigM', 'Big M'], ['twoPhase', 'Two-phase']]
const RUNS = { bigM: simplex(DIET, { method: 'bigM' }), twoPhase: simplex(DIET, { method: 'twoPhase' }) }

export default function LpStart() {
  const [method, setMethod] = useState('bigM')
  const [k, setK] = useState(0)
  const res = RUNS[method]
  const last = res.steps.length - 1
  const at = Math.min(k, last)
  const step = res.steps[at]
  const path = res.steps.slice(0, at + 1).map((s) => pointAt(res, s).map((v) => v.valueOf()))
  const here = pointAt(res, step)
  const cost = here.reduce((s, v, j) => s.add(v.mul(DIET.c[j])), here[0].sub(here[0]))
  const artificialsLeft = step.basis.filter((j) => res.cols[j].kind === 'artificial').length

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Method">
        {METHODS.map(([v, l]) => (
          <button key={v} type="button" className={`fig-dm-chip${v === method ? ' is-on' : ''}`} aria-pressed={v === method} onClick={() => { setMethod(v); setK(0) }}>{l}</button>
        ))}
      </div>
      <div className="fig-dm-controls">
        <OsSlider label="Tableau" value={at} min={0} max={last} step={1} onChange={setK} aria="Tableau number" show={(v) => `${v} of ${last}`} />
      </div>
      <LpPlot lp={DIET} box={[7, 6]} path={path} label={`Tableau ${at}: x = (${here.join(', ')}).`} />
      <LpTableau res={res} step={step} caption={`Tableau ${at} of the diet problem`} />
      <p className="fig-dm-readout">
        <span>Point: <b>({here.map(String).join(', ')})</b></span>
        <span>Real cost there: <b>{String(cost)}</b></span>
        <span>Artificials still basic: <b>{artificialsLeft}</b></span>
        {method === 'twoPhase' && <span>Phase: <b>{step.phase}</b></span>}
      </p>
      <SettledReadout text={`${method === 'bigM' ? 'Big M' : 'Two-phase'}, tableau ${at}: point (${here.join(', ')}), ${artificialsLeft} artificials basic.`} />
    </div>
  )
}
