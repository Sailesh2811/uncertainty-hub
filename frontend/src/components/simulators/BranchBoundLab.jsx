import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import BbPlane from '../chapters/figures/BbPlane.jsx'
import BbTreeDiagram from '../chapters/figures/BbTreeDiagram.jsx'
import { STATUS, pt, num, cutText } from '../chapters/figures/bbShared.js'
import {
  EXAMPLE, XY, roundings, integerPoints, branchAndBound, knapsackProblem, cuttingPlanes, polygon2D, boundRows,
} from '../../lib/optimisation/integer.js'

/*
 * The branch-and-bound lab: the Integer Programming lesson on three benches.
 *
 * Plane: the running example (maximise 5x + 8y, x + y ≤ 6, 5x + 9y ≤ 45).
 * Show the four roundings of the LP optimum against the integer optimum, or
 * step through branch and bound and see each node's region.
 *
 * Tree: branch and bound on the running example or the six-item knapsack,
 * depth-first or best-first; step through the nodes and read the count,
 * the incumbents and where the optimum was found.
 *
 * Cuts: add Gomory cuts to the running example one at a time.
 *
 * Every number comes from lib/optimisation/integer.js.
 */

const MODES = [['plane', 'Plane'], ['tree', 'Tree'], ['cuts', 'Cuts']]
const ROUND = roundings()
const BEST = integerPoints().best
const RUNS = {
  example: {
    depth: branchAndBound(EXAMPLE, { order: 'depth', names: XY }),
    best: branchAndBound(EXAMPLE, { order: 'best', names: XY }),
  },
  knapsack: {
    depth: branchAndBound(knapsackProblem(), { order: 'depth' }),
    best: branchAndBound(knapsackProblem(), { order: 'best' }),
  },
}
const CP = cuttingPlanes(EXAMPLE)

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

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 96 }}>{label}</span>
      {options.map(([k, l]) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} style={pill(value === k)}>{l}</button>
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

function Stepper({ value, max, onChange }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 96 }}>Nodes solved</span>
      <input type="range" min={1} max={max} step={1} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label="Nodes solved" aria-valuetext={`${value} of ${max}`} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 56, textAlign: 'right' }}>{value} of {max}</span>
    </label>
  )
}

const boundText = (node) => (node.branch === 'root'
  ? 'root'
  : node.bounds.map((b) => `${XY[b.j]} ${b.op === '<=' ? '≤' : '≥'} ${b.k}`).join(', '))

function PlaneBench() {
  const [view, setView] = useState('round')
  const run = RUNS.example.depth
  const [k, setK] = useState(1)
  const node = run.nodes[k - 1]
  const region = polygon2D(EXAMPLE, boundRows(node.bounds))

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Show" options={[['round', 'Roundings'], ['branch', 'Branch and bound']]} value={view} onChange={setView} />
      {view === 'branch' && <Stepper value={k} max={run.count} onChange={setK} />}
      <BbPlane rem={20} region={view === 'branch' ? region : null}
        label={view === 'round'
          ? `LP optimum ${pt(ROUND.lp)}; roundings ${ROUND.out.map((o) => `${pt(o.p)} ${o.feasible ? 'feasible' : 'infeasible'}`).join(', ')}; integer optimum ${pt(BEST.p)}.`
          : `Node ${k}: ${boundText(node)}, ${STATUS[node.status].label}.`}>
        {({ sx, sy }) => (view === 'round'
          ? (
            <g>
              {ROUND.out.map((o) => (o.feasible
                ? <circle key={o.p.join()} cx={sx(o.p[0])} cy={sy(o.p[1])} r="5" fill="none" stroke="var(--text-secondary)" strokeWidth="1.3" />
                : <path key={o.p.join()} d={`M${sx(o.p[0]) - 4} ${sy(o.p[1]) - 4} l8 8 m-8 0 l8 -8`} stroke="var(--text-secondary)" strokeWidth="1.5" />))}
              <circle cx={sx(BEST.p[0])} cy={sy(BEST.p[1])} r="6" fill="none" stroke="var(--accent)" strokeWidth="1.6" />
              <rect x={sx(ROUND.lp[0]) - 3.5} y={sy(ROUND.lp[1]) - 3.5} width="7" height="7" fill="var(--accent)" />
            </g>
          )
          : (node.x ? <rect x={sx(node.x[0]) - 3.5} y={sy(node.x[1]) - 3.5} width="7" height="7" fill="var(--accent)" /> : null))}
      </BbPlane>
      {view === 'round' ? (
        <dl style={facts}>
          <Fact id="lp" label="LP optimum">{pt(ROUND.lp)}</Fact>
          <Fact id="lpz" label="LP value (the bound)">{num(ROUND.z)}</Fact>
          {ROUND.out.map((o) => (
            <Fact key={o.p.join()} id={`round-${o.p.join('-')}`} label={`Rounding ${pt(o.p)}`}>
              {o.feasible ? `feasible, z = ${o.z}` : `infeasible: 5x + 9y = ${5 * o.p[0] + 9 * o.p[1]} > 45`}
            </Fact>
          ))}
          <Fact id="best" label="Integer optimum">{pt(BEST.p)}, z = {BEST.z}</Fact>
        </dl>
      ) : (
        <dl style={facts}>
          <Fact id="node" label="Node">{boundText(node)}</Fact>
          <Fact id="nodelp" label="LP point">{node.x ? pt(node.x) : 'none'}</Fact>
          <Fact id="nodez" label="LP value">{node.z === null ? 'none' : num(node.z, 2)}</Fact>
          <Fact id="nodestatus" label="Status">{STATUS[node.status].label}</Fact>
        </dl>
      )}
      <SettledReadout text={view === 'round'
        ? `LP optimum ${pt(ROUND.lp)} worth ${num(ROUND.z)}; the integer optimum is ${pt(BEST.p)} worth ${BEST.z}.`
        : `Node ${k} of ${run.count}: ${boundText(node)}, ${STATUS[node.status].label}.`} />
    </div>
  )
}

function TreeBench() {
  const [problem, setProblem] = useState('knapsack')
  const [order, setOrder] = useState('depth')
  const run = RUNS[problem][order]
  const [k, setK] = useState(null)
  const shown = k === null || k > run.count ? run.count : k
  const visible = run.nodes.slice(0, shown)
  const found = visible.filter((n) => n.status === 'integer')
  const at = run.nodes.findIndex((n) => n.status === 'integer' && n.z === run.best.z) + 1
  const current = visible[visible.length - 1]
  const pick = (setter) => (v) => { setter(v); setK(null) }

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Problem" options={[['example', 'Running example'], ['knapsack', 'Knapsack']]} value={problem} onChange={pick(setProblem)} />
      <Choice label="Node order" options={[['depth', 'Depth-first'], ['best', 'Best-first']]} value={order} onChange={pick(setOrder)} />
      <Stepper value={shown} max={run.count} onChange={setK} />
      <BbTreeDiagram nodes={run.nodes} shown={shown} values={problem === 'example'} edgeLabels={problem === 'example'}
        rem={problem === 'knapsack' && order === 'depth' ? 30 : 20}
        label={`${order === 'depth' ? 'Depth-first' : 'Best-first'} search of the ${problem === 'example' ? 'running example' : 'knapsack'}: ${shown} of ${run.count} nodes shown.`} />
      <dl style={facts}>
        <Fact id="count" label="Nodes to finish">{run.count}</Fact>
        <Fact id="foundat" label={`Optimum ${run.best.z} found at node`}>{at}</Fact>
        <Fact id="incumbents" label="Incumbents so far">{found.length ? found.map((n) => n.z).join(', ') : 'none'}</Fact>
        <Fact id="current" label={`Node ${shown}`}>{current.branch}: {STATUS[current.status].label}{current.z === null ? '' : `, LP ${num(current.z, 2)}`}</Fact>
      </dl>
      <SettledReadout text={`${order === 'depth' ? 'Depth-first' : 'Best-first'}: ${run.count} nodes; the optimum ${run.best.z} is found at node ${at}.`} />
    </div>
  )
}

function CutsBench() {
  const [k, setK] = useState(0)
  const cuts = CP.rounds.slice(0, k).map((r) => r.cut)
  const round = CP.rounds[k]
  const region = polygon2D(EXAMPLE, cuts.map((c) => ({ a: c.a, op: '>=', b: c.b })))

  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <div style={row}>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setK((v) => v + 1)} disabled={round.integral}>Add a cut</button>
        <button type="button" className="btn-secondary btn-sm" onClick={() => setK(0)} disabled={k === 0}>Reset</button>
      </div>
      <BbPlane rem={20} region={k ? region : null} cuts={cuts}
        label={`${k} cuts. LP optimum ${pt(round.x)}, value ${num(round.z)}.`}>
        {({ sx, sy }) => <rect x={sx(round.x[0]) - 3.5} y={sy(round.x[1]) - 3.5} width="7" height="7" fill="var(--accent)" />}
      </BbPlane>
      <dl style={facts}>
        <Fact id="cuts" label="Cuts added">{k}</Fact>
        <Fact id="cutlp" label="LP optimum">{pt(round.x)}</Fact>
        <Fact id="cutz" label="LP value">{num(round.z)}</Fact>
        <Fact id="whole" label="Whole numbers">{round.integral ? 'yes' : 'no'}</Fact>
        <Fact id="lastcut" label="Last cut">{k ? cutText(cuts[k - 1]) : 'none'}</Fact>
      </dl>
      <SettledReadout text={`${k} cuts: LP optimum ${pt(round.x)} worth ${num(round.z)}.`} />
    </div>
  )
}

export default function BranchBoundLab({ lesson }) {
  const [mode, setMode] = useState('plane')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />
      <Choice label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'plane' && <PlaneBench />}
      {mode === 'tree' && <TreeBench />}
      {mode === 'cuts' && <CutsBench />}
    </div>
  )
}
