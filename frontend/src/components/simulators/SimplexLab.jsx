import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import LpPlot from '../chapters/figures/LpPlot.jsx'
import LpTableau from '../chapters/figures/LpTableau.jsx'
import { PROBLEMS, BEALE, rowText, objectiveText } from '../chapters/figures/lpShared.js'
import {
  simplex, vertices, bestVertex, pointAt, shadowPrices, dualOf, rhsRange, FACTORY,
} from '../../lib/optimisation/linear.js'

/*
 * The simplex lab: the Linear Programming lesson on three benches.
 *
 * Graphical: a two-variable problem with editable profits and right-hand
 * sides; the region, its corners, the profit line through the best corner,
 * and what the simplex method reports.
 * Tableau: step the simplex method one tableau at a time on any of the
 * problems, with the largest-coefficient or Bland's rule and Big M or
 * two-phase starts.
 * Duality: the factory and its dual side by side as the plant hours change,
 * with the shadow prices and the range each one holds over.
 *
 * Every number comes from lib/optimisation/linear.js, in exact fractions.
 */

const MODES = [['graph', 'Graphical'], ['tableau', 'Tableau'], ['dual', 'Duality']]
const TWO_D = ['factory', 'diet', 'tied', 'unbounded', 'infeasible']
const STATUS = {
  optimal: 'Optimal',
  infeasible: 'Infeasible: no point meets every constraint',
  unbounded: 'Unbounded: Z can grow for ever',
  cycling: 'Cycling: a basis came back',
}

function pill(on) {
  return {
    padding: '6px 12px',
    minHeight: 36,
    borderRadius: 4,
    border: `1px solid ${on ? 'var(--accent)' : 'var(--border)'}`,
    background: on ? 'var(--accent)' : 'var(--surface-soft)',
    color: on ? 'var(--on-accent)' : 'var(--text-secondary)',
    fontFamily: 'var(--font-mono)',
    fontSize: 13,
    cursor: 'pointer',
  }
}

const Fact = ({ label, children }) => (
  <div>
    <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
    <dd className="font-mono" style={{ margin: 0 }}>{children}</dd>
  </div>
)

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }
const note = { margin: 0, fontSize: 12, color: 'var(--text-muted)' }

function Pills({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 110 }}>{label}</span>
      {options.map(([v, l]) => (
        <button key={String(v)} type="button" aria-pressed={value === v} onClick={() => onChange(v)} style={pill(value === v)}>{l}</button>
      ))}
    </div>
  )
}

function Dial({ label, value, min, max, onChange }) {
  return (
    <label style={{ ...row, fontSize: 13 }}>
      <span style={{ minWidth: 150 }}>{label}</span>
      <input type="range" min={min} max={max} step="1" value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label} aria-valuetext={String(value)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 30, textAlign: 'right' }}>{value}</span>
    </label>
  )
}

function GraphBench() {
  const [key, setKey] = useState('factory')
  const base = PROBLEMS[key]
  const [c, setC] = useState(base.lp.c)
  const [b, setB] = useState(base.lp.b)
  const pick = (k) => { setKey(k); setC(PROBLEMS[k].lp.c); setB(PROBLEMS[k].lp.b) }
  const lp = { ...base.lp, c, b }
  const res = simplex(lp)
  const corners = vertices(lp)
  const best = res.status === 'optimal' ? bestVertex(lp) : null
  const ties = best ? corners.filter((p) => p.z.eq(best.z)) : []

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Pills label="Problem" options={TWO_D.map((k) => [k, PROBLEMS[k].label])} value={key} onChange={pick} />
      <p style={note}>{objectiveText(lp)}, subject to {lp.A.map((a, i) => rowText(a, lp.rel[i], b[i])).join('; ')}; x1, x2 ≥ 0.</p>
      <Dial label="Objective coefficient c1" value={c[0]} min={0} max={8} onChange={(v) => setC([v, c[1]])} />
      <Dial label="Objective coefficient c2" value={c[1]} min={0} max={8} onChange={(v) => setC([c[0], v])} />
      {b.map((v, i) => (
        <Dial key={i} label={`Right-hand side b${i + 1}`} value={v} min={-4} max={30} onChange={(nv) => setB(b.map((x, k) => (k === i ? nv : x)))} />
      ))}
      <LpPlot lp={lp} box={base.box} isoZ={best ? best.z.valueOf() : null} mark={best ? [best.x.valueOf(), best.y.valueOf()] : null}
        label={`${base.label}: ${STATUS[res.status]}${best ? `, best Z ${best.z}` : ''}.`} />
      <dl style={facts}>
        <Fact label="Simplex reports">{STATUS[res.status]}</Fact>
        <Fact label="Corner points">{corners.length}</Fact>
        <Fact label="Best Z">{best ? String(best.z) : '·'}</Fact>
        <Fact label="Best corners">{ties.length ? ties.map((p) => `(${p.x}, ${p.y})`).join(' and ') : '·'}</Fact>
      </dl>
      <SettledReadout text={`${base.label}: ${STATUS[res.status]}${best ? `, best Z ${best.z} at ${ties.map((p) => `(${p.x}, ${p.y})`).join(' and ')}` : ''}.`} />
    </div>
  )
}

const TAB_PROBLEMS = [['factory', 'Factory'], ['diet', 'Diet'], ['unbounded', 'Unbounded'], ['infeasible', 'Infeasible'], ['beale', 'Beale']]

function TableauBench() {
  const [key, setKey] = useState('factory')
  const [rule, setRule] = useState('dantzig')
  const [method, setMethod] = useState('bigM')
  const [k, setK] = useState(0)
  const lp = key === 'beale' ? BEALE : PROBLEMS[key].lp
  const res = simplex(lp, { rule, method })
  const last = res.steps.length - 1
  const at = Math.min(k, last)
  const step = res.steps[at]
  const here = pointAt(res, step)
  const reset = (f) => (v) => { f(v); setK(0) }

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Pills label="Problem" options={TAB_PROBLEMS} value={key} onChange={reset(setKey)} />
      <Pills label="Entering rule" options={[['dantzig', 'Largest coefficient'], ['bland', 'Bland']]} value={rule} onChange={reset(setRule)} />
      <Pills label="Start" options={[['bigM', 'Big M'], ['twoPhase', 'Two-phase']]} value={method} onChange={reset(setMethod)} />
      <div style={row}>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setK(Math.max(0, at - 1))} disabled={at === 0}>Previous tableau</button>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setK(Math.min(last, at + 1))} disabled={at === last}>Next tableau</button>
        <span className="font-mono" aria-live="polite">Tableau {at} of {last}</span>
      </div>
      <LpTableau res={res} step={step} caption={`Tableau ${at}`} status={at === last ? res.status : null} />
      <dl style={facts}>
        <Fact label="Point (decision variables)">({here.map(String).join(', ')})</Fact>
        <Fact label="Z row value">{String(step.z)}</Fact>
        <Fact label="Pivots in all">{res.pivots}</Fact>
        <Fact label="Simplex reports">{STATUS[res.status]}</Fact>
      </dl>
      <p style={note}>For a min problem the solver maximises −Z, so the Z row holds −cost. Big M shows M as a symbol: −4M + 3 means minus four M plus three.</p>
      <SettledReadout text={`Tableau ${at} of ${last}: point (${here.join(', ')}), Z row value ${step.z}. ${STATUS[res.status]}.`} />
    </div>
  )
}

function DualBench() {
  const [b, setB] = useState([4, 12, 18])
  const lp = { ...FACTORY, b }
  const primal = simplex(lp)
  const dual = simplex(dualOf(lp), { method: 'twoPhase' })
  const y = shadowPrices(primal)
  const range = rhsRange(lp, 1)

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <p style={note}>Factory: max Z = 3x1 + 5x2. Dual: min W = b1 y1 + b2 y2 + b3 y3, with y1 + 3y3 ≥ 3 and 2y2 + 2y3 ≥ 5.</p>
      {['Plant 1 hours b1', 'Plant 2 hours b2', 'Plant 3 hours b3'].map((l, i) => (
        <Dial key={l} label={l} value={b[i]} min={0} max={[10, 24, 30][i]} onChange={(v) => setB(b.map((x, k) => (k === i ? v : x)))} />
      ))}
      <dl style={facts}>
        <Fact label="Primal optimum Z">{String(primal.z)}</Fact>
        <Fact label="Dual optimum W">{String(dual.z)}</Fact>
        <Fact label="Plan x">({primal.x.map(String).join(', ')})</Fact>
        <Fact label="Dual solution y">({dual.x.map(String).join(', ')})</Fact>
        <Fact label="Shadow prices">({y.map(String).join(', ')})</Fact>
        <Fact label="Range for b2">{`${range.low} to ${range.high === Infinity ? '∞' : range.high}`}</Fact>
      </dl>
      <SettledReadout text={`Hours ${b.join(', ')}: Z ${primal.z}, W ${dual.z}, shadow prices ${y.join(', ')}.`} />
    </div>
  )
}

export default function SimplexLab({ lesson }) {
  const [mode, setMode] = useState('graph')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />
      <Pills label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'graph' && <GraphBench />}
      {mode === 'tableau' && <TableauBench />}
      {mode === 'dual' && <DualBench />}
    </div>
  )
}
