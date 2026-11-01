import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  markowitz, cardinalitySolve, basketNames, weight, CARD, shotsFor, cities, distances, tspExact, twoOptRuns,
  annealTsp, tspQubo, capacityExact, openNames, SITES,
} from '../../lib/optimisation/applications.js'
import {
  num, pct, int, Q_CHOICES, LAM_CHOICES, A_CHOICES, SCALE_CHOICES, CITY_CHOICES, SEED_CHOICES, solverRows,
} from '../chapters/figures/oaShared.js'

/*
 * The optimisation case lab: the Optimisation in Practice lesson on three
 * benches, every solver on the same instance.
 *
 * Portfolio: risk aversion q for the four-asset Markowitz problem (weights,
 * return, risk), then the hold-two-of-five QUBO at a chosen penalty λ: the
 * QUBO's own best basket, the best valid basket, and the chance per sample
 * of the optimum for a random valid basket, one annealing run and QAOA at
 * depth 1 and 2 with the X and XY mixers.
 *
 * TSP: 5 or 6 seeded cities. Exact tour, 2-opt from 20 random starts, and 40
 * annealing runs on the n²-variable QUBO at penalty weight A.
 *
 * Capacity: a fixed-cost scale; the cheapest plan by full enumeration.
 *
 * Every number comes from lib/optimisation/applications.js.
 */

const MODES = [['portfolio', 'Portfolio'], ['tsp', 'TSP'], ['capacity', 'Capacity']]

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

const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }
const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const cell = { padding: '4px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)' }

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 96 }}>{label}</span>
      {options.map((o) => (
        <button key={String(o.value)} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)} style={pill(value === o.value)}>{o.label}</button>
      ))}
    </div>
  )
}

function Fact({ id, label, children }) {
  return (
    <div>
      <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
      <dd className="font-mono" style={{ margin: 0, overflowWrap: 'anywhere' }} data-fact={id}>{children}</dd>
    </div>
  )
}

function PortfolioBench() {
  const [q, setQ] = useState(5)
  const [lam, setLam] = useState(0.1)
  const m = markowitz(q)
  const c = cardinalitySolve(lam)
  const rows = solverRows(lam)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <span className="section-eyebrow">Four assets, all the money invested, short selling allowed</span>
      <Choice label="Risk aversion" options={Q_CHOICES} value={q} onChange={setQ} />
      <dl style={facts}>
        <Fact id="weights" label="Weights TECH, BANK, GOLD, BOND">{m.w.map((v) => num(v, 3)).join(', ')}</Fact>
        <Fact id="bond" label="BOND weight">{num(m.w[3], 3)}</Fact>
        <Fact id="ret" label="Expected return">{pct(m.ret, 2)}</Fact>
        <Fact id="risk" label="Risk">{pct(m.risk, 2)}</Fact>
      </dl>
      <span className="section-eyebrow">Five assets, hold exactly {CARD.B}</span>
      <Choice label="Penalty" options={LAM_CHOICES} value={lam} onChange={setLam} />
      <dl style={facts}>
        <Fact id="qubo-best" label="Lowest-energy basket">{basketNames(c.best).join(' + ')}</Fact>
        <Fact id="qubo-size" label="Assets in it">{weight(c.best)} {c.feasibleBest ? '(meets the budget)' : '(breaks the budget)'}</Fact>
        <Fact id="valid-best" label="Best valid basket">{basketNames(c.bestFeasible).join(' + ')}</Fact>
        <Fact id="greedy" label="Greedy rule">{basketNames(c.greedy).join(' + ')}</Fact>
      </dl>
      <div style={{ overflowX: 'auto' }}>
        <table aria-label="Solvers on the same portfolio" style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
          <thead>
            <tr style={{ color: 'var(--text-muted)' }}>
              <th scope="col" style={{ ...cell, textAlign: 'left' }}>Solver</th>
              <th scope="col" style={cell}>Chance of optimum</th>
              <th scope="col" style={cell}>Samples for 99%</th>
              <th scope="col" style={cell}>Meets budget</th>
              <th scope="col" style={cell}>Ratio</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} style={{ borderTop: '1px solid var(--border)' }} data-solver={r.label}>
                <th scope="row" style={{ ...cell, textAlign: 'left' }}>{r.label}</th>
                <td style={cell}>{num(r.p, 3)}</td>
                <td style={cell}>{Number.isFinite(shotsFor(r.p)) ? int(shotsFor(r.p)) : 'never'}</td>
                <td style={cell}>{r.valid == null ? '·' : num(r.valid, 3)}</td>
                <td style={cell}>{r.ratio == null ? '·' : num(r.ratio, 3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        QAOA here is an exact simulation with no noise, its angles tuned for the lowest average energy. The XY mixer never leaves the budget, so λ only changes the scale its angles are tuned on.
      </p>
      <SettledReadout text={`q ${q}: BOND weight ${num(m.w[3], 3)}. Penalty ${lam}: lowest basket ${basketNames(c.best).join(' and ')}.`} />
    </div>
  )
}

function TspBench() {
  const [n, setN] = useState(5)
  const [seed, setSeed] = useState(1)
  const [A, setA] = useState(1)
  const D = distances(cities(n, seed))
  const ex = tspExact(D)
  const two = twoOptRuns(D, 20, 1)
  const hits = two.filter((L) => Math.abs(L - ex.length) < 1e-9).length
  const sa = annealTsp(D, A, 40, 1)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Cities" options={CITY_CHOICES} value={n} onChange={setN} />
      <Choice label="Placement" options={SEED_CHOICES} value={seed} onChange={setSeed} />
      <dl style={facts}>
        <Fact id="exact" label="Shortest tour (exact)">{num(ex.length)}, tour {ex.tour.join('')}</Fact>
        <Fact id="tours" label="Distinct tours checked">{ex.distinct}</Fact>
        <Fact id="twoopt" label="2-opt reached it">{hits} of 20 starts</Fact>
        <Fact id="vars" label="QUBO variables">{tspQubo(D, 1).vars}</Fact>
      </dl>
      <Choice label="Penalty weight" options={A_CHOICES} value={A} onChange={setA} />
      <dl style={facts}>
        <Fact id="valid" label="Annealing runs ending on a valid tour">{sa.feasible} of {sa.runs}</Fact>
        <Fact id="shortest" label="Runs ending on the shortest tour">{sa.optimal} of {sa.runs}</Fact>
        <Fact id="best-valid" label="Best valid tour found">{Number.isFinite(sa.bestFeasible) ? num(sa.bestFeasible) : 'none'}</Fact>
      </dl>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        A is measured in units of the longest distance between two cities.
      </p>
      <SettledReadout text={`${n} cities, seed ${seed}: shortest ${num(ex.length)}. Penalty ${A}: ${sa.feasible} valid and ${sa.optimal} shortest of ${sa.runs} runs.`} />
    </div>
  )
}

function CapacityBench() {
  const [scale, setScale] = useState(1)
  const r = capacityExact(scale)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Fixed costs" options={SCALE_CHOICES} value={scale} onChange={setScale} />
      <dl style={facts}>
        <Fact id="open" label="Sites to open">{openNames(r.open).join(' and ')}</Fact>
        <Fact id="cost" label="Total cost">{num(r.cost)}</Fact>
        <Fact id="split" label="Fixed plus serving">{num(r.fixed)} + {num(r.serve)}</Fact>
        <Fact id="loads" label="Loads">{SITES.map((s, f) => `${s.name} ${r.load[f]} of ${s.cap}`).join(', ')}</Fact>
        <Fact id="checked" label="Plans checked, valid">{int(r.candidates)}, {r.feasible}</Fact>
      </dl>
      <SettledReadout text={`Fixed costs times ${scale}: open ${openNames(r.open).join(' and ')}, cost ${num(r.cost)}.`} />
    </div>
  )
}

export default function OptimisationCaseLab({ lesson }) {
  const [mode, setMode] = useState('portfolio')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />
      <div role="group" aria-label="Bench" style={row}>
        {MODES.map(([k, l]) => (
          <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} style={pill(mode === k)}>{l}</button>
        ))}
      </div>
      {mode === 'portfolio' && <PortfolioBench />}
      {mode === 'tsp' && <TspBench />}
      {mode === 'capacity' && <CapacityBench />}
    </div>
  )
}
