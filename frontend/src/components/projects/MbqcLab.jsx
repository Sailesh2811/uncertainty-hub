import { useMemo, useState } from 'react'
import {
  Dices, RotateCcw, Compass, Wand2, ArrowLeft, ArrowRight, Check, Target, Network, Gauge, FastForward, Grid3x3,
} from 'lucide-react'
import {
  runWire, allPatterns, patternSummary, runPair, purityA, bloch, sampleOutcome, seededRng,
  flipBit, DEFAULT_ANGLES, PAIR_ORDER, bondProbability, percolate, spanningFraction, SQUARE_BOND_THRESHOLD,
} from '../../lib/quantum/mbqcProject.js'
import { railKeyDown } from './labRail.js'
import { useLabTasks } from './labTasks.js'

// Interactive instrument for the cluster-state-mbqc project, the capstone of
// the Alternative Models of Computation course. Four modules:
//
//   1. **Wire**: five qubits in a line, input on q0. Set α, β, γ; measure
//      q0 to q3 one at a time with seeded outcomes; the angle used (sign
//      flipped by feed-forward when adaptation is on), the byproduct frame
//      X^x Z^z, and the corrected output against Rx(γ)Rz(β)Rx(α).
//   2. **Every outcome**: all 16 outcome patterns, with and without adaptation.
//   3. **Two wires**: two three-qubit wires joined by a rung; the byproducts
//      on each wire and the fidelity with H⊗H, CZ, H⊗H.
//   4. **Fusion lattice**: bonds made by fusion with success p_f, photons that
//      survive with probability η, so each bond exists with p_f η². A seeded
//      12 × 12 grid with its spanning cluster, and a sweep of the spanning
//      fraction over three grid sizes against the square threshold 1/2.
//
// Numerics live in lib/quantum/mbqcProject.js, in the code track's convention
// (basis (|0⟩ ± e^(−iθ)|1⟩)/√2, qubit 0 leftmost, the same as the lesson's
// mbqc.js), so a number read here is the number the code prints. The
// percolation numbers are sampled with the lab's own seeded generator, so
// they agree with the code track's statistically, not digit for digit.

const STAGES = [
  { id: 'wire', label: 'Wire' },
  { id: 'all', label: 'Every outcome' },
  { id: 'pair', label: 'Two wires' },
  { id: 'lattice', label: 'Fusion lattice' },
]

const GRID = 12
const SWEEP_SIZES = [8, 16, 32]
const SWEEP_TRIALS = 200

/** A seeded square grid: kept bonds, the spanning cluster drawn in the accent colour. */
function LatticeDiagram({ grid }) {
  const { L, bonds, spanning, spans } = grid
  const step = 300 / (L - 1)
  const pos = (i) => [30 + (i % L) * step, 20 + Math.floor(i / L) * step]
  return (
    <svg viewBox="0 0 360 340" style={{ ...svgStyle, maxWidth: 320 }} role="img"
      aria-label={`A ${L} by ${L} grid with ${bonds.length} of ${2 * L * (L - 1)} bonds made; ${spans ? 'a cluster joins the left edge to the right edge' : 'no cluster joins the left edge to the right edge'}`}>
      <line x1={22} x2={22} y1={14} y2={326} stroke="var(--text-muted)" strokeWidth="1" strokeDasharray="3 3" />
      <line x1={338} x2={338} y1={14} y2={326} stroke="var(--text-muted)" strokeWidth="1" strokeDasharray="3 3" />
      {bonds.map(([a, b]) => {
        const [x1, y1] = pos(a)
        const [x2, y2] = pos(b)
        const hot = spanning.has(a)
        return <line key={`${a}-${b}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={hot ? 'var(--accent)' : 'var(--text-muted)'} strokeWidth={hot ? 3 : 1.4} />
      })}
      {Array.from({ length: L * L }, (_, i) => {
        const [x, y] = pos(i)
        return <circle key={i} cx={x} cy={y} r={spanning.has(i) ? 3.6 : 2.6} fill={spanning.has(i) ? 'var(--accent)' : 'var(--text-muted)'} />
      })}
    </svg>
  )
}

const svgStyle = { display: 'block', margin: '0 auto', width: '100%', maxWidth: 400, height: 'auto' }
const fmt = (v, d = 4) => (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d)
const sgn = (v) => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(2)}`
const vec = (b) => `(${fmt(b.x, 2)}, ${fmt(b.y, 2)}, ${fmt(b.z, 2)})`.replace(/-/g, '−')
const exact = (f) => f > 1 - 1e-9
/** A Pauli power as text: X⁰ or X¹ (string props cannot carry <sup>). */
const sup = (b) => (b ? '¹' : '⁰')

/** One draw for outcome k of run `seed`, so a run replays the same way. */
const drawFor = (seed, k) => seededRng(seed * 101 + k)()

function Node({ x, y, label, status, m, sub }) {
  const measured = status === 'measured'
  const fill = measured ? 'var(--signal)' : 'var(--bg-card)'
  const stroke = status === 'next' ? 'var(--accent)' : status === 'output' ? 'var(--text-primary)' : measured ? 'var(--signal)' : 'var(--text-muted)'
  return (
    <g>
      <circle cx={x} cy={y} r="15" fill={fill} stroke={stroke} strokeWidth={status === 'next' || status === 'output' ? 2.4 : 1.4}
        strokeDasharray={status === 'output' ? '4 3' : undefined} />
      <text x={x} y={y + 4} textAnchor="middle" className="tomo-axis" style={{ fill: measured ? 'var(--bg-card)' : 'var(--text-primary)', fontWeight: 600 }}>
        {measured ? m : label}
      </text>
      {sub && <text x={x} y={y + 31} textAnchor="middle" className="tomo-axis">{sub}</text>}
    </g>
  )
}

/** The five-qubit line, measured qubits filled with their outcome. */
function WireDiagram({ steps }) {
  const xs = [40, 120, 200, 280, 360]
  const y = 34
  return (
    <svg viewBox="0 0 400 84" style={svgStyle} role="img" aria-label={`Five qubits in a line, ${steps.length} of 4 measured`}>
      {xs.slice(0, 4).map((x, i) => <line key={x} x1={x} x2={xs[i + 1]} y1={y} y2={y} stroke="var(--text-muted)" strokeWidth="1.6" />)}
      {xs.map((x, i) => {
        const st = steps[i]
        const status = i === 4 ? 'output' : st ? 'measured' : i === steps.length ? 'next' : 'idle'
        const sub = i === 4 ? 'output' : st ? `θ ${sgn(st.used)}` : i === 0 ? 'input' : ''
        return <Node key={x} x={x} y={y} label={`q${i}`} status={status} m={st?.m} sub={sub} />
      })}
    </svg>
  )
}

/** Two three-qubit wires and the rung between their middle qubits. */
function PairDiagram({ outcomes, rung }) {
  const xs = [80, 200, 320]
  const ys = [26, 102]
  const pos = (q) => [xs[q % 3], ys[Math.floor(q / 3)]]
  const done = new Map(PAIR_ORDER.slice(0, outcomes.length).map((q, k) => [q, outcomes[k]]))
  const next = PAIR_ORDER[outcomes.length]
  const bonds = [[0, 1], [1, 2], [3, 4], [4, 5], ...(rung ? [[1, 4]] : [])]
  return (
    <svg viewBox="0 0 400 146" style={svgStyle} role="img" aria-label={`Two wires of three qubits${rung ? ' joined by a rung' : ' with no rung'}, ${outcomes.length} of 4 measured`}>
      {bonds.map(([a, b]) => {
        const [x1, y1] = pos(a)
        const [x2, y2] = pos(b)
        return <line key={`${a}${b}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={a === 1 && b === 4 ? 'var(--accent)' : 'var(--text-muted)'} strokeWidth="1.6" />
      })}
      <text x={20} y={ys[0] + 4} className="tomo-axis">A</text>
      <text x={20} y={ys[1] + 4} className="tomo-axis">B</text>
      {[0, 1, 2, 3, 4, 5].map((q) => {
        const [x, y] = pos(q)
        const status = q === 2 || q === 5 ? 'output' : done.has(q) ? 'measured' : q === next ? 'next' : 'idle'
        return <Node key={q} x={x} y={y} label={`q${q}`} status={status} m={done.get(q)} />
      })}
    </svg>
  )
}

function Slider({ label, value, shown, sub, min, max, step, onChange, valuetext }) {
  return (
    <label className="qrng-shots">
      <span><Gauge size={13} /> {label}: <strong>{shown}</strong>{sub && <span className="qrng-shots-sub"> {sub}</span>}</span>
      <input type="range" min={min} max={max} step={step} value={value} aria-valuetext={valuetext ?? shown}
        onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

const ANGLE_MAX = 3.14

export default function MbqcLab() {
  const [stage, setStage] = useState('wire')
  const [angles, setAngles] = useState({ ...DEFAULT_ANGLES })
  const [adapt, setAdapt] = useState(true)
  const [seed, setSeed] = useState(1)
  const [outcomes, setOutcomes] = useState([])
  const [pairSeed, setPairSeed] = useState(1)
  const [pairOut, setPairOut] = useState([])
  const [rung, setRung] = useState(true)
  const [seenAll, setSeenAll] = useState(false)
  const [pFusion, setPFusion] = useState(0.5)
  const [eta, setEta] = useState(0.95)
  const [gridSeed, setGridSeed] = useState(1)
  const [sweep, setSweep] = useState(null)

  const pBond = bondProbability(pFusion, eta)
  const grid = useMemo(() => percolate(GRID, bondProbability(pFusion, eta), seededRng(9000 + gridSeed)), [pFusion, eta, gridSeed])

  function openStage(id) {
    setStage(id)
    if (id === 'all') setSeenAll(true)
  }
  function setFusion(v) { setPFusion(v); setSweep(null) }
  function setSurvival(v) { setEta(v); setSweep(null) }
  function runSweep() {
    setSweep({ p: pBond, rows: SWEEP_SIZES.map((L, i) => ({ L, f: spanningFraction(L, pBond, SWEEP_TRIALS, 31 + i) })) })
  }

  const wire = useMemo(() => runWire({ angles, outcomes, adapt }), [angles, outcomes, adapt])
  const wireDone = outcomes.length === 4
  const rows = useMemo(() => ({ on: allPatterns(true, angles), off: allPatterns(false, angles) }), [angles])
  const summary = useMemo(() => ({ on: patternSummary(true, angles), off: patternSummary(false, angles) }), [angles])
  const pair = useMemo(() => runPair({ outcomes: pairOut, rung }), [pairOut, rung])
  const pairDone = pairOut.length === 4

  function setAngle(key, v) { setAngles((a) => ({ ...a, [key]: v })); setOutcomes([]) }
  function measureNext() {
    if (wireDone) return
    const k = outcomes.length
    setOutcomes([...outcomes, sampleOutcome(wire.nextP0, drawFor(seed, k))])
  }
  function runToEnd() {
    let ms = [...outcomes]
    while (ms.length < 4) {
      const r = runWire({ angles, outcomes: ms, adapt })
      ms = [...ms, sampleOutcome(r.nextP0, drawFor(seed, ms.length))]
    }
    setOutcomes(ms)
  }
  function newRun() { setSeed((s) => s + 1); setOutcomes([]) }
  function measurePair() {
    if (pairDone) return
    setPairOut([...pairOut, sampleOutcome(pair.nextP0, drawFor(pairSeed + 500, pairOut.length))])
  }
  function pairToEnd() {
    let ms = [...pairOut]
    while (ms.length < 4) {
      const r = runPair({ outcomes: ms, rung })
      ms = [...ms, sampleOutcome(r.nextP0, drawFor(pairSeed + 500, ms.length))]
    }
    setPairOut(ms)
  }
  function newPair() { setPairSeed((s) => s + 1); setPairOut([]) }

  const frame = useMemo(() => (wire.steps.length ? wire.steps[wire.steps.length - 1].frame : { x: 0, z: 0 }), [wire])
  const earlyOne = outcomes.slice(0, 3).some((m) => m === 1)
  const flips = wire.steps.filter((s) => s.flipped).length
  const pairPurity = pairDone ? purityA(pair.corrected) : null

  // ── The coach: one next action, read off the current state ──────────────
  const coach = useMemo(() => {
    if (stage === 'wire') {
      if (!outcomes.length) return { text: `The wire should apply Rx(${fmt(angles.gamma, 2)}) Rz(${fmt(angles.beta, 2)}) Rx(${fmt(angles.alpha, 2)}) to the input on q0. Measure q0 at angle 0. That moves the input one qubit along, to q1, with an H applied and a random extra flip (the byproduct).`, cta: { label: 'Measure next', do: 'next' } }
      if (!wireDone) {
        const st = wire.steps[wire.steps.length - 1]
        return {
          text: `q${st.k} gave ${st.m} (probability ${st.p.toFixed(2)}). The byproduct is now X${sup(frame.x)} Z${sup(frame.z)}. ${!adapt ? `Adaptation is off, so q${outcomes.length} keeps ${sgn(wire.nextAngle)}.` : flipBit(outcomes.length, outcomes) ? (Math.abs(wire.nextAngle) < 0.005 ? `The X part reaching q${outcomes.length} is 1, but its angle is 0, so the flip changes nothing.` : `The X part reaching q${outcomes.length} is 1, so it is measured at ${sgn(wire.nextAngle)} instead of ${sgn(-wire.nextAngle)}.`) : `The X part reaching q${outcomes.length} is 0, so it is measured at ${sgn(wire.nextAngle)}.`}`,
          cta: { label: 'Measure next', do: 'next' },
        }
      }
      if (exact(wire.fidelity)) {
        return adapt
          ? { text: `Fidelity ${fmt(wire.fidelity, 6)} after undoing X${sup(frame.x)} Z${sup(frame.z)}${flips ? `, with ${flips} angle${flips > 1 ? 's' : ''} flipped on the way` : ''}. Switch off Adapt angles and try new runs until an early outcome is 1.`, cta: { label: 'Switch off adaptation', do: 'adaptOff' } }
          : { text: `Fidelity ${fmt(wire.fidelity, 6)}: ${earlyOne ? 'the sign flips this pattern needed happen to change nothing at these angles' : 'q0 to q2 all gave 0, so no angle needed a flip'}. Start a new run.`, cta: { label: 'New run', do: 'new' } }
      }
      return { text: `Fidelity ${fmt(wire.fidelity)}: an early outcome of 1 reached a later rotation and turned its sign. The correction at the end cannot undo that. Switch adaptation back on, then compare all 16 patterns.`, cta: !adapt ? { label: 'Switch on adaptation', do: 'adaptOn' } : null, jump: 'all' }
    }
    if (stage === 'all') {
      const fails = 16 - summary.off.right
      return {
        text: `With adaptation ${summary.on.right} of 16 patterns are exact. Without it ${summary.off.right} are, the worst gives ${fmt(summary.off.min)} and the average is ${fmt(summary.off.mean)}. Every pattern is equally likely (1 in 16), so fixed angles at these settings give the wrong rotation in ${Math.round((100 * fails) / 16)}% of runs.`,
        jump: 'pair',
      }
    }
    if (stage === 'lattice') {
      const where = pBond > SQUARE_BOND_THRESHOLD + 1e-9 ? 'above' : pBond < SQUARE_BOND_THRESHOLD - 1e-9 ? 'below' : 'exactly at'
      const lead = `Each bond forms with chance ${pFusion.toFixed(2)} × ${eta.toFixed(2)}² = ${pBond.toFixed(4)}, ${where} the threshold of 1/2 for a square grid.`
      if (!sweep) return { text: `${lead} Run the sweep to see how often grids of side 8, 16 and 32 have a cluster joining left to right.`, cta: { label: 'Run the sweep', do: 'sweep' } }
      const [small, , big] = sweep.rows
      const trend = big.f < small.f ? 'falls' : big.f > small.f ? 'rises' : 'stays level'
      const read = `The share of grids that are joined from side to side ${trend} from ${small.f.toFixed(2)} at side 8 to ${big.f.toFixed(2)} at side 32.`
      if (where === 'below') {
        if (pFusion < 0.75) return { text: `${lead} ${read} Below 1/2 that share heads to 0 as the grid grows: large grids break into pieces. Try boosted fusion, which succeeds 3/4 of the time.`, cta: { label: 'Use boosted fusion (0.75)', do: 'boost' } }
        if (eta < 0.95) return { text: `${lead} ${read} Even boosted fusion falls below 1/2 at this loss. Cut the loss to 5%.`, cta: { label: 'Set survival to 0.95', do: 'lessLoss' } }
        return { text: `${lead} ${read} Below 1/2 that share heads to 0 as the grid grows, so this hardware cannot grow a large square cluster.` }
      }
      if (where === 'above' && eta > 0.8) return { text: `${lead} ${read} Above 1/2 that share heads to 1 as the grid grows. Now lose 20% of the photons.`, cta: { label: 'Set survival to 0.80', do: 'moreLoss' } }
      return { text: `${lead} ${read} ${where === 'above' ? 'Above 1/2 that share heads to 1 as the grid grows. A photonic machine has to stay on this side.' : 'At the threshold the share stays near one half at every size, and any loss at all pushes it below.'}` }
    }
    if (!pairDone) return { text: `Measure q${PAIR_ORDER[pairOut.length]} at angle 0. ${rung ? 'The rung between q1 and q4 is the only bond between the wires.' : 'With no rung the wires never touch.'}`, cta: { label: 'Measure next', do: 'pairNext' } }
    if (rung) return { text: `Fidelity ${fmt(pair.fidelity, 6)} with H on both, CZ, H on both, and wire A's purity is ${fmt(pairPurity)}, below 1, which means the two outputs are entangled. Remove the rung and run again.`, cta: { label: 'Remove the rung', do: 'rungOff' } }
    return { text: `Without the rung the fidelity is ${fmt(pair.fidelity)} and wire A's purity is ${fmt(pairPurity)}: two wires with nothing between them stay independent (a product state). One bond is what makes a two-qubit gate.`, cta: { label: 'Put the rung back', do: 'rungOn' } }
  }, [stage, outcomes, angles, wire, wireDone, frame, adapt, flips, earlyOne, summary, pairOut, rung, pairDone, pair, pairPurity, pBond, pFusion, eta, sweep])

  function runCoach(cta) {
    if (cta.do === 'next') measureNext()
    else if (cta.do === 'adaptOff') { setAdapt(false); newRun() }
    else if (cta.do === 'adaptOn') { setAdapt(true); setOutcomes([]) }
    else if (cta.do === 'new') newRun()
    else if (cta.do === 'pairNext') measurePair()
    else if (cta.do === 'rungOff') { setRung(false); setPairOut([]) }
    else if (cta.do === 'rungOn') { setRung(true); setPairOut([]) }
    else if (cta.do === 'sweep') runSweep()
    else if (cta.do === 'boost') setFusion(0.75)
    else if (cta.do === 'lessLoss') setSurvival(0.95)
    else if (cta.do === 'moreLoss') setSurvival(0.8)
  }

  const stageDone = {
    wire: wireDone && exact(wire.fidelity) && adapt,
    all: seenAll,
    pair: pairDone && rung && exact(pair.fidelity),
    lattice: !!sweep && sweep.p > SQUARE_BOND_THRESHOLD && sweep.rows[2].f > sweep.rows[0].f,
  }
  const stageIdx = STAGES.findIndex((s) => s.id === stage)

  // What the guide's lab steps wait for (the brief's "done": "lab:...").
  useLabTasks({
    broken: wireDone && !adapt && !exact(wire.fidelity),
    norung: pairDone && !rung,
    sweep: !!sweep,
  })

  const announcement = stage === 'wire' && wireDone ? `Fidelity ${fmt(wire.fidelity)} with the target rotation.`
    : stage === 'pair' && pairDone ? `Fidelity ${fmt(pair.fidelity)} with the circuit.`
      : stage === 'lattice' && sweep ? `Spanning fraction ${sweep.rows.map((r) => r.f.toFixed(2)).join(', ')} for sides 8, 16 and 32.` : ''

  return (
    <div className="qrng-lab tomo-lab mbqc-lab">
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Network size={14} /> Computing by measuring</span>
          <span className="qrng-lamps">
            {stage === 'lattice' ? (
              <span className={`qrng-lamp is-${pBond > SQUARE_BOND_THRESHOLD ? 'ok' : 'warn'}`}>
                <span className="qrng-lamp-dot" /> {pBond > SQUARE_BOND_THRESHOLD ? 'Above threshold' : pBond < SQUARE_BOND_THRESHOLD ? 'Below threshold' : 'At threshold'}
              </span>
            ) : (
              <span className={`qrng-lamp is-${adapt ? 'ok' : 'warn'}`}>
                <span className="qrng-lamp-dot" /> {adapt ? 'Adapting angles' : 'Fixed angles'}
              </span>
            )}
            <span className="sr-only" role="status">{announcement}</span>
            {stage === 'wire' && wireDone && (
              <span className={`qrng-lamp is-${exact(wire.fidelity) ? 'ok' : 'warn'}`}>
                <span className="qrng-lamp-dot" /> F = {fmt(wire.fidelity)}
              </span>
            )}
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> compute using measurements alone. Apply a rotation along a wire of five entangled
            qubits, fix the random flips by choosing later angles, join two wires into a two-qubit gate, and see when a
            large cluster can still be built from photons that are sometimes lost.
          </span>
        </p>

        {stage === 'wire' && (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">Match to the target (fidelity)</span>
              <span className="qrng-readout-value">{wireDone ? fmt(wire.fidelity) : '--'}</span>
              <span className="qrng-readout-meta">
                {outcomes.length ? <>outcomes {outcomes.join('')} · byproduct X<sup>{frame.x}</sup> Z<sup>{frame.z}</sup></> : 'Nothing measured yet'}
              </span>
            </div>
            <div className="tomo-sweep-wrap">
              <span className="qrng-screen-label">The wire (filled: measured, with its result. Ring: next)</span>
              <WireDiagram steps={wire.steps} />
              {wireDone && (
                <span className="qrng-readout-meta">
                  Bloch vector: output {vec(bloch(wire.corrected))}, target {vec(bloch(wire.target))}
                </span>
              )}
            </div>
          </div>
        )}

        {stage === 'all' && (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">Patterns that give the exact answer</span>
              <span className="qrng-readout-value">{summary.on.right} / 16</span>
              <span className="qrng-readout-meta">without adaptation {summary.off.right} / 16, worst {fmt(summary.off.min)}</span>
            </div>
            <div className="grover-table-wrap" tabIndex={0} role="region" aria-label="Fidelity for every outcome pattern, scrolls sideways">
              <table className="grover-table">
                <thead>
                  <tr><th>outcomes</th><th>angles used</th><th>fidelity, adapted</th><th>fidelity, fixed</th></tr>
                </thead>
                <tbody>
                  {rows.on.map((r, i) => (
                    <tr key={r.bits} className={r.bits === outcomes.join('') ? 'is-current' : undefined}>
                      <td>{r.bits}</td>
                      <td>{r.used.slice(1).map(sgn).join(' ')}</td>
                      <td>{fmt(r.fidelity)}</td>
                      <td>{fmt(rows.off[i].fidelity)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {stage === 'pair' && (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">Match to the circuit (fidelity)</span>
              <span className="qrng-readout-value">{pairDone ? fmt(pair.fidelity) : '--'}</span>
              <span className="qrng-readout-meta">
                {pairDone
                  ? <>X<sup>{pair.correction.xa}</sup> Z<sup>{pair.correction.za}</sup> on A · X<sup>{pair.correction.xb}</sup> Z<sup>{pair.correction.zb}</sup> on B · purity of A {fmt(pairPurity)}</>
                  : `${pairOut.length} of 4 measured`}
              </span>
            </div>
            <div className="tomo-sweep-wrap">
              <span className="qrng-screen-label">Two wires {rung ? 'and the rung' : 'with no rung'} (outputs q2 and q5)</span>
              <PairDiagram outcomes={pairOut} rung={rung} />
            </div>
          </div>
        )}

        {stage === 'lattice' && (
          <div className="qrng-screen">
            <div className="qrng-readout">
              <span className="qrng-screen-label">Chance a bond forms</span>
              <span className="qrng-readout-value">{pBond.toFixed(4)}</span>
              <span className="qrng-readout-meta">
                p<sub>f</sub> η² with p<sub>f</sub> = {pFusion.toFixed(2)}, η = {eta.toFixed(2)} · threshold 1/2 ·
                {' '}this {GRID} × {GRID} grid {grid.spans ? 'is joined side to side' : 'is not joined side to side'}
              </span>
            </div>
            <div className="tomo-sweep-wrap">
              <span className="qrng-screen-label">One random grid (highlighted: the cluster that joins left to right)</span>
              <LatticeDiagram grid={grid} />
            </div>
          </div>
        )}

        <div className="qrng-transport">
          {stage === 'lattice' ? (
            <>
              <Slider label="Fusion success" value={pFusion} shown={pFusion.toFixed(2)} sub={<>p<sub>f</sub></>} min={0.3} max={1} step={0.01}
                onChange={setFusion} valuetext={`fusion success ${pFusion.toFixed(2)}`} />
              <Slider label="Photon survival" value={eta} shown={eta.toFixed(2)} sub="η" min={0.7} max={1} step={0.01}
                onChange={setSurvival} valuetext={`photon survival ${eta.toFixed(2)}`} />
            </>
          ) : stage === 'pair' ? (
            <label className="tomo-switch">
              <input type="checkbox" checked={rung} onChange={(e) => { setRung(e.target.checked); setPairOut([]) }} />
              Rung (a bond) between q1 and q4
            </label>
          ) : (
            <label className="tomo-switch">
              <input type="checkbox" checked={adapt} onChange={(e) => { setAdapt(e.target.checked); setOutcomes([]) }} />
              Adapt angles (feed-forward)
            </label>
          )}
          <div className="qrng-control-btns">
            {stage === 'wire' && (
              <>
                <button type="button" className="qrng-btn-ghost" onClick={runToEnd} disabled={wireDone}><FastForward size={15} /> To the end</button>
                <button type="button" className="qrng-btn-primary" onClick={wireDone ? newRun : measureNext}>
                  <Dices size={16} /> {wireDone ? 'New run' : `Measure q${outcomes.length}`}
                </button>
              </>
            )}
            {stage === 'pair' && (
              <>
                <button type="button" className="qrng-btn-ghost" onClick={pairToEnd} disabled={pairDone}><FastForward size={15} /> To the end</button>
                <button type="button" className="qrng-btn-primary" onClick={pairDone ? newPair : measurePair}>
                  <Dices size={16} /> {pairDone ? 'New run' : `Measure q${PAIR_ORDER[pairOut.length]}`}
                </button>
              </>
            )}
            {stage === 'lattice' && (
              <>
                <button type="button" className="qrng-btn-ghost" onClick={() => setGridSeed((g) => g + 1)}><Grid3x3 size={15} /> New grid</button>
                <button type="button" className="qrng-btn-primary" onClick={runSweep} disabled={!!sweep}>
                  <FastForward size={16} /> Run the sweep
                </button>
              </>
            )}
            {stage !== 'lattice' && (
              <button
                type="button" className="qrng-btn-ghost qrng-btn-icon"
                onClick={() => { setOutcomes([]); setPairOut([]) }}
                disabled={!outcomes.length && !pairOut.length} aria-label="Clear outcomes" title="Clear outcomes"
              >
                <RotateCcw size={14} />
              </button>
            )}
          </div>
        </div>
      </div>

      {coach && (
        <div className="qrng-coach">
          <span className="qrng-coach-icon"><Compass size={15} /></span>
          <p className="qrng-coach-text">
            <span className="qrng-coach-label">Next step</span>
            {coach.text}
          </p>
          <div className="qrng-coach-actions">
            {coach.cta && (
              <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={() => runCoach(coach.cta)}>
                <Wand2 size={13} /> {coach.cta.label}
              </button>
            )}
            {coach.jump && coach.jump !== stage && (
              <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => openStage(coach.jump)}>
                Open {STAGES.find((s) => s.id === coach.jump).label} <ArrowRight size={13} />
              </button>
            )}
          </div>
        </div>
      )}

      <div className="qrng-modules">
        <nav className="qrng-rail" role="tablist" aria-label="Lab modules" onKeyDown={railKeyDown}>
          {STAGES.map((st, i) => (
            <button
              key={st.id}
              type="button"
              role="tab"
              aria-selected={stage === st.id}
              tabIndex={stage === st.id ? 0 : -1}
              className={`qrng-rail-step${stageDone[st.id] ? ' is-done' : ''}${stage === st.id ? ' is-active' : ''}`}
              onClick={() => openStage(st.id)}
            >
              <span className="qrng-rail-num">{stageDone[st.id] ? <Check size={11} aria-hidden="true" /> : i + 1}</span>
              <span className="qrng-rail-label">{st.label}</span>
              {stageDone[st.id] && <span className="sr-only"> (complete)</span>}
              {st.id === 'wire' && <span className="qrng-rail-note">{outcomes.length} of 4</span>}
              {st.id === 'all' && <span className="qrng-rail-note">16 patterns</span>}
              {st.id === 'pair' && <span className="qrng-rail-note">{rung ? 'rung on' : 'no rung'}</span>}
              {st.id === 'lattice' && <span className="qrng-rail-note">bond {pBond.toFixed(2)}</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          {(stage === 'wire' || stage === 'all') && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">The rotation to apply</span>
                <span className="qrng-stage-note">Rx(γ) Rz(β) Rx(α), measured as angles 0, α, β, γ on q0 to q3.</span>
              </header>
              <div className="tomo-device">
                {[['alpha', 'α'], ['beta', 'β'], ['gamma', 'γ']].map(([key, sym]) => (
                  <Slider key={key} label={`Angle ${sym}`} value={angles[key]} shown={`${fmt(angles[key], 2).replace('-', '−')} rad`}
                    min={-ANGLE_MAX} max={ANGLE_MAX} step={0.05} onChange={(v) => setAngle(key, v)}
                    valuetext={`${angles[key].toFixed(2)} radians`} />
                ))}
              </div>
              <p className="qrng-fault-hint">
                Measuring at angle θ means asking which of the two states (|0⟩ ± e<sup>−iθ</sup>|1⟩)/√2 the qubit is in:
                outcome 0 for + and 1 for −. Each step applies X<sup>m</sup> H R<sub>z</sub>(θ), where m is the outcome. The
                X<sup>m</sup> is the byproduct: an extra flip that happens when m = 1. A flip that reaches a later
                R<sub>z</sub> turns its sign. Adapting the angles (feed-forward) cancels this: q1 is flipped on m<sub>0</sub>,
                q2 on m<sub>1</sub> and q3 on m<sub>0</sub> ⊕ m<sub>2</sub>. The byproduct left at the end is
                X<sup>x</sup> Z<sup>z</sup> with x = m<sub>1</sub> ⊕ m<sub>3</sub> and z = m<sub>0</sub> ⊕ m<sub>2</sub>, and it is undone there.
              </p>
              {stage === 'wire' && wire.steps.length > 0 && (
                <p className="qrng-alpha-note">
                  Angles used: {wire.steps.map((s) => `q${s.k} ${sgn(s.used)}${s.flipped ? ' (flipped)' : ''}`).join(', ')}.
                  The input is cos(0.4)|0⟩ + e<sup>0.9i</sup> sin(0.4)|1⟩, as in the code track.
                </p>
              )}
            </section>
          )}

          {stage === 'pair' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Two wires</span>
                <span className="qrng-stage-note">Wire A is q0, q1, q2; wire B is q3, q4, q5. Measured in the order q0, q3, q1, q4, all at angle 0.</span>
              </header>
              <p className="qrng-fault-hint">
                Each measurement at angle 0 applies H. With the rung in place, the outputs hold the inputs after H on both, CZ, H on both.
                The rung also spreads byproducts: CZ turns an X on one wire into X there and Z on the other. The byproduct is
                X<sup>a2 ⊕ b1</sup> Z<sup>a1</sup> on A and X<sup>b2 ⊕ a1</sup> Z<sup>b1</sup> on B. Wire B&apos;s input is cos(1)|0⟩ + e<sup>−0.5i</sup> sin(1)|1⟩.
              </p>
            </section>
          )}

          {stage === 'lattice' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">How often a grid is joined side to side</span>
                <span className="qrng-stage-note">{SWEEP_TRIALS} random grids for each size, at bond chance {pBond.toFixed(4)}.</span>
              </header>
              {sweep ? (
                <div className="grover-table-wrap" tabIndex={0} role="region" aria-label="Spanning fraction for each grid size">
                  <table className="grover-table">
                    <thead><tr><th>grid side</th><th>bonds tried</th><th>share joined</th><th>± 1 standard error</th></tr></thead>
                    <tbody>
                      {sweep.rows.map((r) => (
                        <tr key={r.L}>
                          <td>{r.L}</td>
                          <td>{2 * r.L * (r.L - 1)}</td>
                          <td>{r.f.toFixed(3)}</td>
                          <td>{Math.sqrt((r.f * (1 - r.f)) / SWEEP_TRIALS).toFixed(3)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="qrng-alpha-note">Press Run the sweep. Changing either slider clears the table, because the table is for one bond chance only.</p>
              )}
              <p className="qrng-fault-hint">
                Model: each bond is one fusion, a joint measurement of two photons, tried once. The bond forms when both
                photons arrive (chance η each) and the fusion succeeds (p<sub>f</sub>), independently of every other bond. On a
                very large square grid, a cluster crossing from side to side appears exactly when the bond chance passes 1/2.
                This is called the percolation threshold. Left out: loss of the photons that stay in the cluster, gate errors,
                and the damage a failed fusion does to its neighbours. Real designs use three-dimensional grids, whose threshold
                is lower (about 0.249 for the simple cubic grid), and let error correction handle the failed fusions.
              </p>
            </section>
          )}

          <footer className="qrng-module-nav">
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => stageIdx > 0 && openStage(STAGES[stageIdx - 1].id)} disabled={stageIdx === 0}>
              <ArrowLeft size={13} /> {stageIdx > 0 ? STAGES[stageIdx - 1].label : 'Back'}
            </button>
            <span className="qrng-module-count">{stageIdx + 1} / {STAGES.length}</span>
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => stageIdx < STAGES.length - 1 && openStage(STAGES[stageIdx + 1].id)} disabled={stageIdx === STAGES.length - 1}>
              {stageIdx < STAGES.length - 1 ? STAGES[stageIdx + 1].label : 'Next'} <ArrowRight size={13} />
            </button>
          </footer>
        </div>
      </div>
    </div>
  )
}
