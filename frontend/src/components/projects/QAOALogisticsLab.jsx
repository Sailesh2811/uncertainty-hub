import { useMemo, useState } from 'react'
import {
  Factory, Dices, RotateCcw, Compass, Wand2, ArrowLeft, ArrowRight, Check, Target,
  Plus, Minus, Boxes, Gauge, Cpu, Layers, Mountain,
} from 'lucide-react'
import {
  buildTable, criticalLambda, buildQubo, quboToIsing, qaoaProbs, summarise, baselines,
  lptSchedule, optimise, lambdaSweep, gammaWindow, circuitCost, noisyProbs, sampleShots,
  scheduleLabel, analyse, OBJECTIVES, MIXERS, MACHINES,
} from '../../lib/quantum/scheduling.js'
import { circuitFidelity, TOPOLOGIES } from '../../lib/quantum/qaoa.js'
import { railKeyDown } from './labRail.js'
import { useLabTasks } from './labTasks.js'

// Interactive instrument for the scheduling project (advanced).
//
// The old lab and code track had three faults. At the default penalty
// (λ = 6 with the sum-of-squares objective) the cheapest state was an illegal
// schedule, so a perfect optimiser would have returned garbage; the λ slider
// stopped at 30 although λ had to exceed 28. The code's RZ/RZZ cost layer left
// out the single-Z terms that the quadratic terms produce, so it was not
// exp(-iγf). And nothing compared QAOA with guessing. The bench now shares
// lib/quantum/scheduling.js's convention with the code and has four modules:
//
//   1. **Encoding**: jobs, the objective, the QUBO, and the critical penalty λ*.
//   2. **Penalty**: λ, and a sweep that tunes p = 1 at every λ and shows the
//      chance of a legal and of an optimal schedule.
//   3. **Circuit**: the mixer (X + penalty, or XY that stays legal), the depth,
//      the optimiser, the p = 1 landscape and one layer drawn as a circuit.
//   4. **Hardware**: connectivity, CNOT and readout error, the CNOT count after
//      routing, and a comparison of both mixers at p = 1 to 3 on that device.

const SHOT_MIN = 100
const SHOT_MAX = 10000
const SHOT_STEP = 100
const MIN_JOBS = 2
const MAX_JOBS = 4
const P_MAX = 3

const STAGES = [
  { id: 'encoding', label: 'Encoding' },
  { id: 'penalty', label: 'Penalty' },
  { id: 'circuit', label: 'Circuit' },
  { id: 'hardware', label: 'Hardware' },
]

const START_ANGLES = { gammas: [0.04], betas: [0.5] }
const REALISTIC = { topology: 'line', eps2: 0.01, readout: 0.02 }

const pct = (v, d = 1) => `${(v * 100).toFixed(d)}%`
const fmtLambda = (v) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : Math.abs(v * 3 - Math.round(v * 3)) < 1e-9 ? `${Math.round(v * 3)}/3` : v.toFixed(2))
const mixerLabel = (id) => MIXERS.find((m) => m.id === id).label
const configKey = (jobs, objective, lambda, mixer, p) => `${jobs.join(',')}|${objective}|${mixer === 'xy' ? '-' : lambda}|${mixer}|${p}`

/* The schedule as a Gantt chart: one row per machine, one block per job. A
   job on both machines is drawn on both; a job on neither is listed below. */
function Gantt({ jobs, x }) {
  const a = analyse(jobs, x)
  const scale = 100 / Math.max(1, a.loads[0], a.loads[1])
  const missing = jobs.map((_, j) => j).filter((j) => !((x >> (2 * j)) & 1) && !((x >> (2 * j + 1)) & 1))
  return (
    <div className="jss-gantt" role="img" aria-label={`Machine A ${a.loads[0]}h, machine B ${a.loads[1]}h`}>
      {MACHINES.map((name, m) => (
        <div key={name} className="jss-gantt-row">
          <span className="jss-gantt-name">{name}</span>
          <span className="jss-gantt-track">
            {jobs.map((p, j) => ((x >> (2 * j + m)) & 1 ? (
              <span key={j} className="jss-gantt-job" style={{ width: `${p * scale}%` }} title={`Job ${j + 1}: ${p}h`}>J{j + 1}</span>
            ) : null))}
          </span>
          <span className="jss-gantt-load">{a.loads[m]}h</span>
        </div>
      ))}
      {missing.length > 0 && <span className="jss-gantt-missing">not scheduled: {missing.map((j) => `J${j + 1}`).join(', ')}</span>}
    </div>
  )
}

/* One layer as a circuit. Start: H on every qubit, or per job H, CNOT, X to
   make (|01> + |10>)/√2. Cost: rz for each single-Z field, a ZZ block (two
   dots joined) per coupling. Mixer: rx on every qubit, or an XY block on each
   job's pair. */
function LayerCircuit({ n, mixer, fields, couplings, p }) {
  const rowH = 24
  const x0 = 46
  const col = 26
  const startCols = mixer === 'xy' ? 3 : 1
  const fieldCols = fields.length ? 1 : 0
  const cols = startCols + fieldCols + couplings.length + 2
  const W = x0 + col * cols + 16
  const H = rowH * n + 24
  const y = (q) => 14 + q * rowH
  const cx = (k) => x0 + col * k + 10
  const costStart = startCols
  const mixCol = startCols + fieldCols + couplings.length
  const box = (k, q, label, key, w = 20) => (
    <g key={key} className="mc-circuit-gate">
      <rect x={cx(k) - w / 2} y={y(q) - 9} width={w} height="18" rx="4" />
      <text x={cx(k)} y={y(q) + 3.5} textAnchor="middle">{label}</text>
    </g>
  )
  const jobs = n / 2
  return (
    <div className="mc-circuit" tabIndex={0} role="region" aria-label="QAOA layer circuit, scrolls sideways">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: `${W}px` }} role="img" aria-label={`One layer on ${n} qubits: ${couplings.length} ZZ blocks and the ${mixer === 'xy' ? 'XY' : 'X'} mixer, repeated ${p} times`}>
        {Array.from({ length: n }, (_, q) => (
          <g key={q}>
            <text className="mc-circuit-label" x="2" y={y(q) + 4}>J{(q >> 1) + 1}{MACHINES[q & 1]}</text>
            <line className="mc-circuit-wire" x1={x0 - 6} y1={y(q)} x2={W - 6} y2={y(q)} />
          </g>
        ))}
        {mixer === 'xy' ? Array.from({ length: jobs }, (_, j) => (
          <g key={`prep${j}`}>
            {box(0, 2 * j, 'H', `h${j}`)}
            <g className="mc-circuit-zz jss-cnot">
              <line x1={cx(1)} y1={y(2 * j)} x2={cx(1)} y2={y(2 * j + 1) + 7} />
              <circle cx={cx(1)} cy={y(2 * j)} r="3.5" />
              <circle className="jss-target" cx={cx(1)} cy={y(2 * j + 1)} r="7" />
              <line x1={cx(1) - 7} y1={y(2 * j + 1)} x2={cx(1) + 7} y2={y(2 * j + 1)} />
            </g>
            {box(2, 2 * j + 1, 'X', `x${j}`)}
          </g>
        )) : Array.from({ length: n }, (_, q) => box(0, q, 'H', `h${q}`))}
        <rect className="mc-circuit-layer" x={cx(costStart) - 14} y="2" width={cx(mixCol) - cx(costStart) + 28} height={H - 18} rx="6" />
        {fields.map(({ v }) => box(costStart, v, 'RZ', `rz${v}`, 22))}
        {couplings.map(({ u, v }, k) => (
          <g key={`${u}-${v}`} className="mc-circuit-zz">
            <line x1={cx(costStart + fieldCols + k)} y1={y(u)} x2={cx(costStart + fieldCols + k)} y2={y(v)} />
            <circle cx={cx(costStart + fieldCols + k)} cy={y(u)} r="3.5" />
            <circle cx={cx(costStart + fieldCols + k)} cy={y(v)} r="3.5" />
          </g>
        ))}
        {mixer === 'xy' ? Array.from({ length: jobs }, (_, j) => (
          <g key={`xy${j}`} className="mc-circuit-gate">
            <rect x={cx(mixCol) - 11} y={y(2 * j) - 9} width="22" height={rowH + 18} rx="4" />
            <text x={cx(mixCol)} y={(y(2 * j) + y(2 * j + 1)) / 2 + 3.5} textAnchor="middle">XY</text>
          </g>
        )) : Array.from({ length: n }, (_, q) => box(mixCol, q, 'RX', `rx${q}`, 22))}
        {Array.from({ length: n }, (_, q) => (
          <g key={`m${q}`} className="mc-circuit-gate mc-circuit-meter">
            <rect x={cx(mixCol + 1) - 10} y={y(q) - 9} width="20" height="18" rx="4" />
            <path d={`M ${cx(mixCol + 1) - 6} ${y(q) + 4} A 6 6 0 0 1 ${cx(mixCol + 1) + 6} ${y(q) + 4}`} />
          </g>
        ))}
        <text className="mc-circuit-label" x={(cx(costStart) + cx(mixCol)) / 2} y={H - 4} textAnchor="middle">one layer, repeated p = {p} times</text>
      </svg>
    </div>
  )
}

/* Chance of a legal and of an optimal schedule against λ, p = 1 tuned at each
   point. Same hue for both, told apart by mark and stroke. */
function SweepChart({ rows, lambdaMax, critical, current, randomLegal, onPick }) {
  const W = 360
  const H = 190
  const L = 34
  const R = 12
  const T = 10
  const B = 30
  const px = (l) => L + (l / lambdaMax) * (W - L - R)
  const py = (v) => T + (1 - v) * (H - T - B)
  const path = (key) => rows.map((r, k) => `${k ? 'L' : 'M'} ${px(r.lambda).toFixed(1)} ${py(r[key]).toFixed(1)}`).join(' ')
  return (
    <div className="jss-scroll">
      <svg viewBox={`0 0 ${W} ${H}`} className="jss-chart" role="group" aria-label="Chance of a legal and of an optimal schedule against the penalty weight. Pick a point to use its weight.">
        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
          <g key={v}>
            <line className="jss-grid" x1={L} x2={W - R} y1={py(v)} y2={py(v)} />
            <text className="jss-axis" x={L - 5} y={py(v) + 3} textAnchor="end">{v}</text>
          </g>
        ))}
        <line className="jss-ref" x1={L} x2={W - R} y1={py(randomLegal)} y2={py(randomLegal)} />
        <text className="jss-axis" x={W - R} y={py(randomLegal) + 12} textAnchor="end">random legal guess</text>
        {critical <= lambdaMax && (
          <g>
            <line className="jss-crit" x1={px(critical)} x2={px(critical)} y1={T} y2={H - B} />
            <text className="jss-axis" x={px(critical) + 4} y={T + 9}>λ*</text>
          </g>
        )}
        <line className="jss-here" x1={px(Math.min(current, lambdaMax))} x2={px(Math.min(current, lambdaMax))} y1={T} y2={H - B} />
        <path className="jss-line-legal" d={path('legal')} />
        <path className="jss-line-opt" d={path('opt')} />
        {rows.map((r) => (
          <g key={r.lambda} className="jss-pick" onClick={() => onPick(r)} role="button" tabIndex={0} aria-pressed={r.lambda === current} aria-label={`λ = ${r.lambda}: legal ${pct(r.legal)}, optimal ${pct(r.opt)}`} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(r) } }}>
            <rect className="jss-dot-legal" x={px(r.lambda) - 3} y={py(r.legal) - 3} width="6" height="6" />
            <circle className="jss-dot-opt" cx={px(r.lambda)} cy={py(r.opt)} r="3.5" />
          </g>
        ))}
        <line className="jss-axis-line" x1={L} x2={W - R} y1={H - B} y2={H - B} />
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <text key={f} className="jss-axis" x={px(f * lambdaMax)} y={H - B + 13} textAnchor="middle">{Math.round(f * lambdaMax)}</text>
        ))}
        <text className="jss-axis" x={(L + W - R) / 2} y={H - 3} textAnchor="middle">penalty weight λ</text>
      </svg>
      <p className="jss-legend">
        <span><svg width="14" height="10" aria-hidden="true"><circle className="jss-dot-opt" cx="7" cy="5" r="3.5" /></svg> optimal schedule</span>
        <span><svg width="14" height="10" aria-hidden="true"><rect className="jss-dot-legal" x="4" y="2" width="6" height="6" /></svg> legal schedule</span>
      </p>
    </div>
  )
}

export default function QAOALogisticsLab({ rng = Math.random }) {
  const [stage, setStage] = useState('encoding')
  const [jobs, setJobs] = useState([3, 2, 4])
  const [objective, setObjective] = useState('imbalance')
  const [lambda, setLambda] = useState(0)
  const [mixer, setMixer] = useState('x')
  const [angles, setAngles] = useState(START_ANGLES)
  const [tunedFor, setTunedFor] = useState(null)
  const [device, setDevice] = useState({ topology: 'all', eps2: 0, readout: 0 })
  const [shots, setShots] = useState(2000)
  const [sample, setSample] = useState(null)
  const [sweep, setSweep] = useState(null)
  const [compare, setCompare] = useState(null)

  const p = angles.gammas.length
  const table = useMemo(() => buildTable(jobs, objective, lambda), [jobs, objective, lambda])
  const crit = useMemo(() => criticalLambda(jobs, objective), [jobs, objective])
  const ising = useMemo(() => quboToIsing(buildQubo(jobs, objective, mixer === 'xy' ? 0 : lambda)), [jobs, objective, lambda, mixer])
  const qubo = useMemo(() => buildQubo(jobs, objective, lambda), [jobs, objective, lambda])
  const quboIsing = useMemo(() => quboToIsing(qubo), [qubo])
  const probs = useMemo(() => qaoaProbs(table, angles.gammas, angles.betas, mixer), [table, angles, mixer])
  const ideal = useMemo(() => summarise(table, probs), [table, probs])
  const base = useMemo(() => baselines(table), [table])
  const lpt = useMemo(() => lptSchedule(jobs), [jobs])
  const cost = useMemo(() => circuitCost(jobs, objective, lambda, mixer, p, device.topology), [jobs, objective, lambda, mixer, p, device.topology])
  const fidelity = circuitFidelity(cost.cx, cost.oneQ, device.eps2)
  const devProbs = useMemo(() => noisyProbs(probs, fidelity, device.readout), [probs, fidelity, device.readout])
  const dev = useMemo(() => summarise(table, devProbs), [table, devProbs])
  const isIdealDevice = device.eps2 === 0 && device.readout === 0
  const lambdaMax = Math.max(60, Math.ceil((4 * crit.lambda) / 10) * 10)
  const optObjective = crit.opt
  const tuned = tunedFor === configKey(jobs, objective, lambda, mixer, p)
  const below = mixer === 'x' && lambda <= crit.lambda + 1e-12

  const mostLikelyLegal = useMemo(() => {
    let bx = -1
    for (let x = 0; x < probs.length; x++) if (table.feasible[x] && (bx < 0 || probs[x] > probs[bx])) bx = x
    return bx
  }, [probs, table])
  const shownX = sample && sample.bestX >= 0 ? sample.bestX : mostLikelyLegal

  const land = useMemo(() => {
    if (stage !== 'circuit') return null
    const G = gammaWindow(table, mixer)
    const cols = 36
    const rows = 24
    const grid = []
    let best = { v: Infinity, g: 0, b: 0 }
    let worst = -Infinity
    for (let r = 0; r < rows; r++) {
      const b = ((r + 0.5) / rows) * Math.PI
      const row = []
      for (let c = 0; c < cols; c++) {
        const g = ((c + 0.5) / cols) * G
        const v = summarise(table, qaoaProbs(table, [g], [b], mixer)).cost
        row.push(v)
        if (v < best.v) best = { v, g, b }
        if (v > worst) worst = v
      }
      grid.push(row)
    }
    return { grid, cols, rows, G, best, worst }
  }, [stage, table, mixer])

  // ── Changes throw away what they made stale ──────────────────────────────
  function changeInstance(nextJobs, nextObjective) {
    setJobs(nextJobs); setObjective(nextObjective)
    setSample(null); setSweep(null); setCompare(null)
  }
  function changeLambda(next) { setLambda(next); setSample(null); setCompare(null) }
  function changeMixer(next) { setMixer(next); setSample(null) }
  function changeAngles(next) { setAngles(next); setSample(null) }
  function changeDevice(patch) { setDevice((d) => ({ ...d, ...patch })); setSample(null); setCompare(null) }

  function setJobDur(j, delta) {
    changeInstance(jobs.map((d, i) => (i === j ? Math.max(1, Math.min(6, d + delta)) : d)), objective)
  }
  function changeJobCount(delta) {
    const next = Math.max(MIN_JOBS, Math.min(MAX_JOBS, jobs.length + delta))
    if (next === jobs.length) return
    changeInstance(next > jobs.length ? [...jobs, 3] : jobs.slice(0, next), objective)
  }

  function runOptimise(nextMixer = mixer, nextLambda = lambda, depth = p) {
    const t = nextLambda === lambda ? table : buildTable(jobs, objective, nextLambda)
    const res = optimise(t, depth, nextMixer, { rng })
    const last = res[res.length - 1]
    changeAngles({ gammas: last.gammas, betas: last.betas })
    setTunedFor(configKey(jobs, objective, nextLambda, nextMixer, depth))
  }
  function setDepth(depth) {
    if (depth === p) return
    const g = angles.gammas.slice(0, depth); const b = angles.betas.slice(0, depth)
    while (g.length < depth) { g.push(0); b.push(0) }
    changeAngles({ gammas: g, betas: b })
  }
  function runSweep() {
    const lams = Array.from({ length: 13 }, (_, k) => Math.round((k * lambdaMax) / 12))
    const rows = lambdaSweep(jobs, objective, lams, { rng })
    const best = rows.reduce((a, b) => (b.opt > a.opt + 1e-9 ? b : a))
    setSweep({ rows, best, lambdaMax })
  }
  function applySweepRow(row) {
    setMixer('x')
    changeLambda(row.lambda)
    changeAngles({ gammas: row.gammas, betas: row.betas })
    setTunedFor(configKey(jobs, objective, row.lambda, 'x', 1))
  }
  function runShots(count = shots) {
    setSample(sampleShots(table, devProbs, count, rng))
  }
  function runCompare() {
    const rows = []
    for (const m of ['x', 'xy']) {
      const res = optimise(table, P_MAX, m, { rng })
      for (const r of res) {
        const c = circuitCost(jobs, objective, lambda, m, r.p, device.topology)
        const F = circuitFidelity(c.cx, c.oneQ, device.eps2)
        const s = summarise(table, noisyProbs(qaoaProbs(table, r.gammas, r.betas, m), F, device.readout))
        rows.push({ mixer: m, p: r.p, gammas: r.gammas, betas: r.betas, cx: c.cx, F, legal: s.legal, opt: s.opt, optGivenLegal: s.optGivenLegal })
      }
    }
    const best = rows.reduce((a, b) => (b.opt > a.opt + 1e-9 ? b : a))
    setCompare({ rows, best })
  }
  function applyCompareRow(row) {
    changeMixer(row.mixer)
    changeAngles({ gammas: row.gammas, betas: row.betas })
    setTunedFor(configKey(jobs, objective, lambda, row.mixer, row.p))
  }
  function clickLandscape(e) {
    const r = e.currentTarget.getBoundingClientRect()
    const g = Math.min(0.999, Math.max(0, (e.clientX - r.left) / r.width)) * land.G
    const b = Math.min(0.999, Math.max(0, 1 - (e.clientY - r.top) / r.height)) * Math.PI
    changeAngles({ gammas: [g], betas: [b] })
  }

  // ── The coach: one next action, read off the current state ──────────────
  const aboveLambda = Math.floor(crit.lambda) + 1
  const witnessCost = crit.witness >= 0 ? table.cost[crit.witness] : 0
  const coach = useMemo(() => {
    if (below) {
      const w = crit.witness >= 0 ? scheduleLabel(jobs, crit.witness).join(' ') : ''
      return {
        text: `At λ = ${lambda} an illegal schedule is cheapest: ${w} (× is both machines, · is neither) costs ${witnessCost.toFixed(1)}, ${witnessCost < optObjective - 1e-9 ? 'less than' : 'as little as'} the best legal schedule's ${optObjective}. Even a perfect optimiser could return it. The penalty weight λ must be above the critical value λ* = ${fmtLambda(crit.lambda)}.`,
        cta: { label: `Set λ to ${aboveLambda}`, do: 'lambdaUp' },
        jump: 'penalty',
      }
    }
    if (!tuned) {
      return {
        text: `The circuit's angles are not tuned for this cost. Its average cost is ⟨f⟩ = ${ideal.cost.toFixed(2)}, and random bits give ${table.uniformCost.toFixed(2)}. Let the classical optimiser choose the angles.`,
        cta: { label: `Optimise p = ${p}`, do: 'optimise' },
        jump: 'circuit',
      }
    }
    if (mixer === 'x' && !sweep) {
      return {
        text: `Tuned: ${pct(ideal.legal, 0)} of shots are legal (random bits: ${pct(base.randomBitsLegal)}) and ${pct(ideal.opt, 0)} optimal. Above λ* the cheapest state is legal, but a short circuit does not reach the cheapest state. Does a bigger λ help?`,
        cta: { label: 'Sweep λ at p = 1', do: 'sweep' },
        jump: 'penalty',
      }
    }
    if (mixer === 'x' && lambda !== sweep.best.lambda) {
      return {
        text: `The chance of the optimal schedule peaks at λ = ${sweep.best.lambda} (${pct(sweep.best.opt, 0)}) and then falls back toward ${pct(base.randomLegalOpt, 0)}, which is what a random legal schedule gets. A huge λ makes the legal schedules all look alike to the circuit.`,
        cta: { label: `Use λ = ${sweep.best.lambda}, tuned at p = 1`, do: 'useBestLambda' },
        jump: 'penalty',
      }
    }
    if (mixer === 'x') {
      return {
        text: `The best penalty gives the optimal schedule ${pct(ideal.opt, 0)} of the time. The mixer is the part of the circuit that changes the schedule. One that only ever moves a job from one machine to the other never leaves the legal schedules, so it needs no penalty at all.`,
        cta: { label: 'Switch to the XY mixer and optimise', do: 'xy' },
        jump: 'circuit',
      }
    }
    if (!sample && isIdealDevice) {
      return {
        text: `${pct(dev.opt, 0)} of shots should give an optimal schedule, against ${pct(base.randomLegalOpt, 0)} for a random legal guess. A real device returns one schedule per shot, not probabilities. Run shots.`,
        cta: { label: `Run ${shots.toLocaleString()} shots`, do: 'shots' },
      }
    }
    if (isIdealDevice) {
      return {
        text: `Sampled: optimal in ${pct(sample.optRate)} ± ${pct(sample.optStderr)} of shots, and every shot legal. That was a device with no noise. Put it on realistic hardware.`,
        cta: { label: 'Use a realistic device', do: 'realistic' },
        jump: 'hardware',
      }
    }
    if (!compare) {
      return {
        text: `Here the circuit needs ${cost.cx} CNOTs, so it runs with no error ${pct(fidelity, 0)} of the time, and only ${pct(dev.legal, 0)} of shots are legal: noise breaks the XY guarantee. Which mixer and how many layers win on this device?`,
        cta: { label: 'Compare both mixers at p = 1 to 3', do: 'compare' },
        jump: 'hardware',
      }
    }
    const b = compare.best
    if (b.mixer !== mixer || b.p !== p || !tuned) {
      return {
        text: `On this device the ${mixerLabel(b.mixer)} at p = ${b.p} gives the optimal schedule most often: ${pct(b.opt, 0)} of shots, with ${b.cx} CNOTs.`,
        cta: { label: `Use the ${mixerLabel(b.mixer)} at p = ${b.p}`, do: 'useBest' },
        jump: 'hardware',
      }
    }
    if (!sample) {
      return {
        text: `The model predicts ${pct(dev.opt, 0)} optimal shots on this device. Run shots to see it with an error bar.`,
        cta: { label: `Run ${shots.toLocaleString()} shots`, do: 'shots' },
      }
    }
    return {
      text: `Sampled on this device: ${pct(sample.optRate, 0)} optimal. Illegal shots are easy to spot, so keep only the legal ones: ${pct(sample.optGivenLegal, 0)} of those are optimal. A simple classical rule (place the longest job first) finds a ${lpt.makespan}h schedule at once, and no quantum advantage is known for scheduling.`,
      cta: jobs.length < MAX_JOBS ? { label: 'Add a job', do: 'addJob' } : null,
    }
  }, [below, crit, jobs, lambda, witnessCost, optObjective, aboveLambda, tuned, ideal, table, p, mixer, sweep, base, sample, dev, shots, isIdealDevice, compare, cost.cx, fidelity, lpt.makespan])

  function runCoach(cta) {
    if (cta.do === 'lambdaUp') changeLambda(aboveLambda)
    else if (cta.do === 'optimise') runOptimise()
    else if (cta.do === 'sweep') { runSweep(); setStage('penalty') }
    else if (cta.do === 'useBestLambda') applySweepRow(sweep.best)
    else if (cta.do === 'xy') { changeMixer('xy'); runOptimise('xy') }
    else if (cta.do === 'shots') runShots()
    else if (cta.do === 'realistic') changeDevice(REALISTIC)
    else if (cta.do === 'compare') { runCompare(); setStage('hardware') }
    else if (cta.do === 'useBest') applyCompareRow(compare.best)
    else if (cta.do === 'addJob') changeJobCount(1)
  }

  const stageDone = {
    encoding: lambda > crit.lambda || mixer === 'xy',
    penalty: !!sweep,
    circuit: mixer === 'xy' && tuned,
    hardware: !!compare,
  }
  const stageIdx = STAGES.findIndex((s) => s.id === stage)

  // What the guide's lab steps wait for (the brief's "done": "lab:...").
  useLabTasks({
    legal: lambda > crit.lambda,
    objective: objective !== 'imbalance',
    sweep: !!sweep,
    compare: !!compare,
  })

  // Outcome classes for the display: illegal, then each legal makespan.
  const classes = [{ key: 'illegal', label: '✕', title: 'illegal' }, ...table.makespans.map((m) => ({ key: m, label: `${m}h`, title: `makespan ${m}h` }))]
  const predictedShare = (c) => (c.key === 'illegal' ? dev.illegal : dev.byMakespan.get(c.key))
  const sampledShare = (c) => (!sample ? 0 : (c.key === 'illegal' ? sample.illegal : sample.byMakespan.get(c.key)) / sample.shots)
  const maxBar = Math.max(1e-9, ...classes.map(predictedShare), ...classes.map(sampledShare))
  const readout = sample ? sample.optRate : dev.opt

  // Landscape geometry.
  const LW = 360
  const LH = 200
  const lamp = below
    ? { tone: 'warn', label: 'Cheapest state illegal' }
    : { tone: 'ok', label: mixer === 'xy' ? 'Stays legal' : 'Cheapest state legal' }
  const deviceLamp = isIdealDevice ? { tone: 'idle', label: 'No noise' } : { tone: 'warn', label: `${pct(device.eps2)} CNOT error` }
  const fields = [...ising.h].map((h, v) => ({ v, h })).filter((f) => Math.abs(f.h) > 1e-12)
  const quboMax = Math.max(1e-9, ...[...qubo.linear].map(Math.abs), ...[...qubo.quad.values()].map(Math.abs))
  const n = table.n

  return (
    <div className="qrng-lab mc-lab jss-lab">
      {/* ── Console ── */}
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Factory size={14} /> Scheduling jobs on two machines</span>
          <span className="qrng-lamps">
            <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> {mixer === 'xy' ? 'XY' : 'X'} mixer, p = {p}</span>
            <span className={`qrng-lamp is-${lamp.tone}`}><span className="qrng-lamp-dot" /> {lamp.label}</span>
            <span className={`qrng-lamp is-${deviceLamp.tone}`} role="status"><span className="qrng-lamp-dot" /> {deviceLamp.label}</span>
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> make the circuit return the best schedule more often than
            guessing does. First with a penalty for breaking the rules, then with a mixer that
            cannot break them, then on noisy hardware.
          </span>
        </p>

        <div className="qrng-screen">
          <div className="qrng-readout">
            <span className="qrng-screen-label">Chance a shot is the best schedule</span>
            <span className="qrng-readout-value">{pct(readout)}</span>
            <span className="qrng-readout-meta">
              {sample && <span className="mc-meta-line">± {pct(sample.optStderr)} from {sample.shots.toLocaleString()} shots</span>}
              <span className="mc-meta-line">legal {pct(sample ? sample.legalRate : dev.legal)} (each job on one machine)</span>
              <span className="mc-meta-line">random legal guess {pct(base.randomLegalOpt)}</span>
              <span className="mc-meta-line">random bits {pct(base.randomBitsOpt)}</span>
              {!isIdealDevice && <span className="mc-meta-line">with no noise {pct(ideal.opt)}</span>}
            </span>
          </div>

          <div className="mc-display">
            <span className="qrng-screen-label">Share of shots for each result (✕ illegal, else hours to finish)</span>
            <div className="qrng-bars" style={{ '--_bars': classes.length }}>
              {classes.map((c) => {
                const got = sampledShare(c)
                const pr = predictedShare(c)
                return (
                  <div
                    key={c.key}
                    className={`qrng-bar-col${c.key === table.optMakespan ? ' mc-best' : ''}${c.key === 'illegal' ? ' jss-illegal' : ''}${got === 0 ? ' is-empty' : ''}`}
                    title={`${c.title}: ${sample ? pct(got) : 'no shots'}, predicted ${pct(pr)}`}
                  >
                    <div className="qrng-bar-track">
                      {sample && got > 0 && <span className="qrng-bar-count">{pct(got, 0)}</span>}
                      <div className="qrng-bar-fill" style={{ height: `${(got / (maxBar * 1.2)) * 100}%` }} />
                      <span className="mc-predicted" style={{ bottom: `${(pr / (maxBar * 1.2)) * 100}%` }} />
                    </div>
                    <span className="qrng-bar-label">{c.label}</span>
                  </div>
                )
              })}
            </div>
            {shownX >= 0 && <Gantt jobs={jobs} x={shownX} />}
            <span className="qrng-screen-hint">
              {sample
                ? `The chart above shows the best legal schedule in the last shots. The best possible finishes in ${table.optMakespan}h.`
                : `The chart above shows the most likely legal schedule. The ticks mark the predicted share. Run shots to fill the bars.`}
            </span>
          </div>
        </div>

        <div className="qrng-transport">
          <label className="qrng-shots">
            <span>Shots <strong>{shots.toLocaleString()}</strong></span>
            <input type="range" min={SHOT_MIN} max={SHOT_MAX} step={SHOT_STEP} value={shots} aria-valuetext={`${shots.toLocaleString()} shots`} onChange={(e) => setShots(Number(e.target.value))} />
          </label>
          <div className="qrng-control-btns">
            <button type="button" className="qrng-btn-primary" onClick={() => runShots()}>
              <Dices size={16} /> Run {shots.toLocaleString()} shots
            </button>
            <button type="button" className="qrng-btn-ghost qrng-btn-icon" onClick={() => setSample(null)} disabled={!sample} aria-label="Clear results" title="Clear results">
              <RotateCcw size={14} />
            </button>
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
              <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => setStage(coach.jump)}>
                Open {STAGES.find((s) => s.id === coach.jump).label} <ArrowRight size={13} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── Modules ── */}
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
              onClick={() => setStage(st.id)}
            >
              <span className="qrng-rail-num">{stageDone[st.id] ? <Check size={11} aria-hidden="true" /> : i + 1}</span>
              <span className="qrng-rail-label">{st.label}</span>
              {stageDone[st.id] && <span className="sr-only"> (complete)</span>}
              {st.id === 'encoding' && <span className="qrng-rail-note">{n} qubits</span>}
              {st.id === 'penalty' && <span className="qrng-rail-note">{mixer === 'xy' ? 'not used' : `λ = ${lambda}`}</span>}
              {st.id === 'circuit' && <span className="qrng-rail-note">{mixer === 'xy' ? 'XY' : 'X'}, p = {p}</span>}
              {st.id === 'hardware' && <span className="qrng-rail-note">{cost.cx} CNOTs</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          {stage === 'encoding' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Boxes size={13} /> Jobs and how long each takes</span>
                <span className="qaoa-stepper">
                  <button type="button" onClick={() => changeJobCount(-1)} disabled={jobs.length <= MIN_JOBS} aria-label="Remove a job"><Minus size={13} /></button>
                  <span>{jobs.length} jobs</span>
                  <button type="button" onClick={() => changeJobCount(1)} disabled={jobs.length >= MAX_JOBS} aria-label="Add a job"><Plus size={13} /></button>
                </span>
              </header>
              <div className="jss-jobs">
                {jobs.map((d, j) => (
                  <span key={j} className="qaoa-stepper">
                    <button type="button" onClick={() => setJobDur(j, -1)} disabled={d <= 1} aria-label={`Shorten job ${j + 1}`}><Minus size={12} /></button>
                    <span>J{j + 1} · {d}h</span>
                    <button type="button" onClick={() => setJobDur(j, 1)} disabled={d >= 6} aria-label={`Lengthen job ${j + 1}`}><Plus size={12} /></button>
                  </span>
                ))}
              </div>

              <header className="qrng-stage-head">
                <span className="qrng-register-title">What the circuit minimises (objective)</span>
                <span className="qrng-stage-note">Both rank legal schedules the same way. They differ on illegal ones.</span>
              </header>
              <div className="qrng-source-grid">
                {OBJECTIVES.map((o) => (
                  <button key={o.id} type="button" className={`qrng-source${objective === o.id ? ' is-on' : ''}`} onClick={() => changeInstance(jobs, o.id)} aria-pressed={objective === o.id}>
                    <span className="qrng-source-title">{o.label}</span>
                    <span className="qrng-source-blurb">
                      f = {o.id === 'squares' ? <>L<sub>A</sub>² + L<sub>B</sub>²</> : <>(L<sub>A</sub> − L<sub>B</sub>)²</>} + λ·penalty. λ* = {fmtLambda(criticalLambda(jobs, o.id).lambda)}.
                    </span>
                  </button>
                ))}
              </div>

              <table className="lab-facts">
                <tbody>
                  <tr><th>Qubits (one per job and machine)</th><td>{n}, so {table.dim} bitstrings</td></tr>
                  <tr><th>Legal schedules</th><td>{2 ** jobs.length} of {table.dim} ({pct(base.randomBitsLegal)})</td></tr>
                  <tr><th>Shortest finish time (makespan), by checking all</th><td>{table.optMakespan}h of {table.totalWork}h total work, {table.optCount} optimal schedules</td></tr>
                  <tr><th>Critical penalty weight λ*</th><td>{fmtLambda(crit.lambda)}<br /><small>set by {crit.witness >= 0 ? scheduleLabel(jobs, crit.witness).join(' ') : 'no illegal state'}</small></td></tr>
                  <tr><th>Ising terms at λ = {lambda}</th><td>{quboIsing.couplings.length} ZZ, {[...quboIsing.h].filter((h) => Math.abs(h) > 1e-12).length} single Z</td></tr>
                  <tr><th>Classical rule: longest job first</th><td>{lpt.makespan}h, {scheduleLabel(jobs, lpt.x).join(' ')}</td></tr>
                </tbody>
              </table>

              <header className="qrng-stage-head">
                <span className="qrng-register-title">Cost table (QUBO) at λ = {lambda}</span>
                <span className="qrng-stage-note">Diagonal: a<sub>v</sub>. Above it: b<sub>uv</sub>. Darker is larger; negative numbers are outlined.</span>
              </header>
              <div className="jss-scroll" tabIndex={0} role="region" aria-label="QUBO matrix, scrolls sideways">
                <table className="jss-qubo">
                  <thead>
                    <tr><th />{Array.from({ length: n }, (_, v) => <th key={v}>J{(v >> 1) + 1}{MACHINES[v & 1]}</th>)}</tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: n }, (_, u) => (
                      <tr key={u}>
                        <th>J{(u >> 1) + 1}{MACHINES[u & 1]}</th>
                        {Array.from({ length: n }, (_, v) => {
                          if (v < u) return <td key={v} />
                          const w = v === u ? qubo.linear[u] : qubo.quad.get(`${u}-${v}`) || 0
                          return (
                            <td key={v} className={w < 0 ? 'is-neg' : ''} style={{ '--_w': `${Math.round((Math.abs(w) / quboMax) * 60)}%` }}>
                              {w ? Number(w.toFixed(1)) : '·'}
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="qrng-fault-hint">
                A QUBO writes the cost as a sum over single bits and pairs of bits. Bit 2j is job j
                on machine A and bit 2j + 1 is job j on B, the order Qiskit uses. The constant is
                {qubo.constant}. The sum of squares rewards leaving a job out, so it needs a far
                larger λ before an illegal schedule stops being the cheapest.
              </p>
            </section>
          )}

          {stage === 'penalty' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Gauge size={13} /> Penalty weight λ</span>
                <span className="qrng-stage-note">{mixer === 'xy' ? 'The XY mixer never leaves the legal schedules, so λ changes nothing it sees.' : 'Changing λ throws away the shots and the hardware comparison.'}</span>
              </header>
              <div className="lab-sliders">
                <label className="qrng-shots">
                  <span>Penalty weight λ <strong>{lambda}</strong> (critical value λ* = {fmtLambda(crit.lambda)})</span>
                  <input type="range" min="0" max={lambdaMax} step="1" value={Math.min(lambda, lambdaMax)} aria-valuetext={`penalty weight ${lambda}, critical weight ${fmtLambda(crit.lambda)}`} onChange={(e) => changeLambda(Number(e.target.value))} disabled={mixer === 'xy'} />
                </label>
              </div>
              <table className="lab-facts">
                <tbody>
                  <tr><th>Cheapest state at this λ</th><td>{scheduleLabel(jobs, table.ground).join(' ')}, f = {table.cost[table.ground].toFixed(1)}<br /><small>{table.groundLegal ? 'legal' : 'illegal: λ is too small'}</small></td></tr>
                  <tr><th>Average cost of random bits</th><td>⟨f⟩ = {table.uniformCost.toFixed(2)}</td></tr>
                </tbody>
              </table>

              <div className="bell-angle-actions">
                <button type="button" className="qrng-inline-fix" onClick={runSweep}>Sweep λ from 0 to {lambdaMax} at p = 1</button>
              </div>
              {sweep && (
                <SweepChart
                  rows={sweep.rows}
                  lambdaMax={sweep.lambdaMax}
                  critical={crit.lambda}
                  current={lambda}
                  randomLegal={base.randomLegalOpt}
                  onPick={applySweepRow}
                />
              )}
              <p className="qrng-fault-hint">
                {sweep
                  ? `Each point tunes p = 1 with the X mixer at that λ. Click a point to use it. Best: λ = ${sweep.best.lambda}, optimal ${pct(sweep.best.opt, 0)}, legal ${pct(sweep.best.legal, 0)}.`
                  : 'The sweep tunes p = 1 with the X mixer at 13 values of λ and plots how often a shot is legal and how often it is optimal.'}
                {' '}Below λ* the cheapest state is illegal. Far above it every illegal state is
                expensive, but the legal ones differ by very little compared with λ. The circuit
                then cannot tell them apart and picks among them almost at random.
              </p>
            </section>
          )}

          {stage === 'circuit' && land && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Mixer</span>
              </header>
              <div className="qrng-source-grid">
                {MIXERS.map((m) => (
                  <button key={m.id} type="button" className={`qrng-source${mixer === m.id ? ' is-on' : ''}`} onClick={() => changeMixer(m.id)} aria-pressed={mixer === m.id}>
                    <span className="qrng-source-title">{m.label}</span>
                    <span className="qrng-source-blurb">{m.blurb}</span>
                  </button>
                ))}
              </div>

              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Layers size={13} /> Layers (depth p)</span>
                <span className="qaoa-layer-pick">
                  {Array.from({ length: P_MAX }, (_, i) => i + 1).map((d) => (
                    <button key={d} type="button" className={`qaoa-pill${p === d ? ' is-on' : ''}`} onClick={() => setDepth(d)} aria-pressed={p === d}>p = {d}</button>
                  ))}
                </span>
              </header>
              <div className="mc-angle-list">
                {angles.gammas.map((g, k) => (
                  <span key={k}>γ<sub>{k + 1}</sub> {g.toFixed(4)}, β<sub>{k + 1}</sub> {angles.betas[k].toFixed(3)}</span>
                ))}
                <button type="button" className="qrng-inline-fix" onClick={() => runOptimise()}>Optimise p = {p}</button>
              </div>
              <table className="lab-facts">
                <tbody>
                  <tr><th>Average cost ⟨f⟩ at these angles</th><td>{ideal.cost.toFixed(3)} (random bits {table.uniformCost.toFixed(2)})</td></tr>
                  <tr><th>Legal, optimal</th><td>{pct(ideal.legal)}, {pct(ideal.opt)}</td></tr>
                </tbody>
              </table>

              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Mountain size={13} /> Cost map for one layer</span>
                <span className="qrng-stage-note">
                  Average cost ⟨f⟩ for each pair of angles γ and β. Stronger colour is a lower cost. The ring marks the best cell. Click to set the angles{p > 1 ? ' (this sets p back to 1)' : ''}.
                </span>
              </header>
              <div className="mc-land-wrap">
                <span className="mc-axis-y">β from 0 to π →</span>
                <svg viewBox={`0 0 ${LW} ${LH}`} className="mc-land" onClick={clickLandscape} role="img" aria-label={`p = 1 landscape, best ⟨f⟩ ${land.best.v.toFixed(3)}`}>
                  {land.grid.map((row, r) => row.map((v, c) => (
                    <rect
                      key={`${r}-${c}`}
                      x={(c * LW) / land.cols} y={LH - ((r + 1) * LH) / land.rows} width={LW / land.cols + 0.5} height={LH / land.rows + 0.5}
                      style={{ fill: `color-mix(in srgb, var(--_level-color) ${Math.round(((land.worst - v) / Math.max(1e-9, land.worst - land.best.v)) * 100)}%, var(--surface-canvas))` }}
                    />
                  )))}
                  <circle className="mc-land-peak" cx={(land.best.g / land.G) * LW} cy={LH - (land.best.b / Math.PI) * LH} r="9" />
                  {p === 1 && angles.gammas[0] < land.G && (
                    <circle className="mc-land-here" cx={(angles.gammas[0] / land.G) * LW} cy={LH - ((((angles.betas[0] % Math.PI) + Math.PI) % Math.PI) / Math.PI) * LH} r="5" />
                  )}
                </svg>
                <span className="mc-axis-x">γ from 0 to {land.G.toFixed(3)} →</span>
              </div>
              <p className="qrng-fault-hint">
                {mixer === 'xy'
                  ? `The XY mixer sees only legal schedules, whose costs here differ by multiples of ${Math.round((2 * Math.PI) / land.G)}, so this window is one full period in γ: 2π/${Math.round((2 * Math.PI) / land.G)}.`
                  : `With the X mixer the illegal states spread the costs widely, so only a small γ is useful. The map shows γ up to 4 divided by the spread of f, ${table.spread.toFixed(1)}.`}
              </p>

              <LayerCircuit n={n} mixer={mixer} fields={fields} couplings={ising.couplings} p={p} />
            </section>
          )}

          {stage === 'hardware' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Cpu size={13} /> Device</span>
                <span className="qrng-stage-note">Changing the device clears its shots and comparison.</span>
              </header>
              <div className="qrng-source-grid">
                {TOPOLOGIES.map((t) => (
                  <button key={t.id} type="button" className={`qrng-source${device.topology === t.id ? ' is-on' : ''}`} onClick={() => changeDevice({ topology: t.id })} aria-pressed={device.topology === t.id}>
                    <span className="qrng-source-title">{t.label}</span>
                    <span className="qrng-source-blurb">{t.blurb}</span>
                  </button>
                ))}
              </div>
              <div className="lab-sliders">
                <label className="qrng-shots">
                  <span>Error per CNOT gate <strong>{pct(device.eps2)}</strong></span>
                  <input type="range" min="0" max="0.03" step="0.001" value={device.eps2} aria-valuetext={`${pct(device.eps2)} error per CNOT`} onChange={(e) => changeDevice({ eps2: Number(e.target.value) })} />
                </label>
                <label className="qrng-shots">
                  <span>Readout error <strong>{pct(device.readout)}</strong></span>
                  <input type="range" min="0" max="0.05" step="0.005" value={device.readout} aria-valuetext={`${pct(device.readout)} readout error`} onChange={(e) => changeDevice({ readout: Number(e.target.value) })} />
                </label>
              </div>

              <table className="lab-facts">
                <tbody>
                  <tr><th>Two-qubit terms</th><td>{cost.zz} ZZ{mixer === 'xy' ? ` + ${jobs.length} XY per layer, ${cost.prep} CNOTs to prepare` : ''}</td></tr>
                  <tr><th>CNOTs on this device</th><td>{cost.cx}<br /><small>{cost.method === 'direct' ? '2 per ZZ and per XY, no routing' : `${cost.method}; the other route needs ${cost.method === 'swap network' ? cost.greedy : cost.network}`}</small></td></tr>
                  <tr><th>Chance no CNOT fails, F</th><td>{fidelity.toFixed(3)}</td></tr>
                  <tr><th>Legal, optimal on this device</th><td>{pct(dev.legal)}, {pct(dev.opt)} (with no noise {pct(ideal.opt)})</td></tr>
                  <tr><th>Optimal among legal shots</th><td>{pct(dev.optGivenLegal)} (random legal guess {pct(base.randomLegalOpt)})</td></tr>
                  <tr><th>One qubit per job instead</th><td>{jobs.length} qubits, {(jobs.length * (jobs.length - 1)) / 2} ZZ, no constraint at all</td></tr>
                </tbody>
              </table>

              <div className="bell-angle-actions">
                <button type="button" className="qrng-inline-fix" onClick={runCompare}>Compare both mixers at p = 1 to {P_MAX} on this device</button>
              </div>

              {compare && (
                <div className="jss-scroll" tabIndex={0} role="region" aria-label="Comparison table, scrolls sideways">
                  <table className="mc-sweep jss-compare">
                    <thead>
                      <tr><th>mixer</th><th>layers p</th><th>CNOTs</th><th>no-error chance F</th><th>legal</th><th>optimal</th><th>optimal among legal</th><th /></tr>
                    </thead>
                    <tbody>
                      {compare.rows.map((r) => (
                        <tr key={`${r.mixer}${r.p}`} className={r === compare.best ? 'is-best' : ''}>
                          <td>{r.mixer === 'xy' ? 'XY' : 'X'}</td>
                          <td>{r.p}</td>
                          <td>{r.cx}</td>
                          <td>{r.F.toFixed(3)}</td>
                          <td>{pct(r.legal, 0)}</td>
                          <td>{pct(r.opt, 1)}</td>
                          <td>{pct(r.optGivenLegal, 0)}</td>
                          <td>
                            {r.mixer === mixer && r.p === p && tuned
                              ? <small>current</small>
                              : <button type="button" className="qrng-inline-fix" onClick={() => applyCompareRow(r)}>Use</button>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <p className="qrng-alpha-note">
                Noise model: with chance F no CNOT fails. Otherwise every bit comes out random.
                After that, each bit is misread with the readout error. This is pessimistic, since
                one error in one place does not scramble every qubit. It is also why the XY
                mixer&apos;s guarantee does not survive: random bits are legal only
                {' '}{pct(base.randomBitsLegal)} of the time. The X rows use λ = {lambda}. On a line
                every pair of the {n} qubits must meet once per layer. A swap network does this in {(n * (n - 1)) / 2} blocks
                of 3 CNOTs each, which can beat a general router. For jobs 3, 2, 4 with the imbalance, Qiskit
                at optimisation level 3 needs 51 CNOTs on a line where the swap network needs 45.
              </p>
            </section>
          )}

          <footer className="qrng-module-nav">
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => stageIdx > 0 && setStage(STAGES[stageIdx - 1].id)} disabled={stageIdx === 0}>
              <ArrowLeft size={13} /> {stageIdx > 0 ? STAGES[stageIdx - 1].label : 'Back'}
            </button>
            <span className="qrng-module-count">{stageIdx + 1} / {STAGES.length}</span>
            <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => stageIdx < STAGES.length - 1 && setStage(STAGES[stageIdx + 1].id)} disabled={stageIdx === STAGES.length - 1}>
              {stageIdx < STAGES.length - 1 ? STAGES[stageIdx + 1].label : 'Next'} <ArrowRight size={13} />
            </button>
          </footer>
        </div>
      </div>
    </div>
  )
}
