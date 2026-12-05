import { useState } from 'react'
import {
  Wand2, Compass, Target, ArrowLeft, ArrowRight, Check, RotateCcw, Mountain, Layers, Cpu, Shuffle,
} from 'lucide-react'
import {
  AXIS_LABEL, N_MIN, N_MAX, L_MAX, SAMPLES, SWEEP_DEPTHS, SHOTS_PER_SECOND, SIGMA,
  randomCircuit, sliceCoeffs, sampleGradients, summarise, sweepQubits, sweepDepth, halvingsPer,
  haarVariance, depthOneVariance, smallAngleLimit, czCount, lightCone, shotsNeeded, noiseFactor,
  measureWithShots, normalSignChance, formatDuration,
} from '../../lib/quantum/plateau.js'
import { railKeyDown } from './labRail.js'
import { useLabTasks } from './labTasks.js'

// Interactive instrument for the barren-plateau project (research).
//
// The old lab sampled real gradients, but its conclusions were not true of
// them. Its verdict called anything above 1e-3 "Trainable", so the textbook
// plateau (global cost, random start, n = 6, Var about 0.005) was labelled
// trainable beside text calling it barren. It said small-angle starts lift
// the global curve back into the trainable region, when they leave it halving
// with every qubit at the same rate. It never let the depth change what the
// local cost does, which is the half of the result that matters in practice.
// Its "stages" were timers in front of a synchronous calculation.
//
// The bench shares lib/quantum/plateau.js with the code track (same circuit,
// same costs, same shift rule; the step 1 circuit matches Qiskit to 1e-12).
// Three modules:
//
//   1. **Circuit**: the cost, the start, the drawn ansatz, and the closed forms
//      that apply to it.
//   2. **Sweeps**: variance against qubits at fixed depth, and against depth at
//      fixed qubits, both costs at once, with the 2-design value drawn in.
//   3. **Hardware**: shots and CZ error, the fraction of gradients whose sign a
//      device gets right, and what the shot bill becomes at 20 or 50 qubits.

const STAGES = [
  { id: 'circuit', label: 'Circuit' },
  { id: 'sweeps', label: 'Sweeps' },
  { id: 'hardware', label: 'Hardware' },
]
const CURVES = 8
const SHOT_OPTIONS = [100, 1000, 10000]
const COST_NAME = ['global', 'local']
const EXTRAPOLATE = [8, 12, 20, 30, 50]

const sci = (v) => {
  if (!Number.isFinite(v)) return '·'
  if (v >= 0.01) return v.toFixed(4)
  const e = Math.floor(Math.log10(v))
  return `${(v / 10 ** e).toFixed(2)}e${e}`
}
const big = (v) => (v < 1e5 ? Math.round(v).toLocaleString() : `${(v / 10 ** Math.floor(Math.log10(v))).toFixed(1)}e${Math.floor(Math.log10(v))}`)
const pct = (v, d = 0) => `${(v * 100).toFixed(d)}%`
const f2 = (v) => v.toFixed(2)

function drawCurves(n, layers, init, rng) {
  return Array.from({ length: CURVES }, () => randomCircuit(n, layers, init, rng))
}

/* ── Charts ─────────────────────────────────────────────────────────── */

/* Each random circuit's cost as its first angle turns: A + B cos t + C sin t. */
function LandscapeChart({ circuits, which }) {
  const W = 360
  const H = 190
  const padL = 30
  const padR = 10
  const padT = 10
  const padB = 26
  const x = (t) => padL + (t / (2 * Math.PI)) * (W - padL - padR)
  const y = (v) => padT + (1 - (v + 1) / 2) * (H - padT - padB)
  const STEPS = 72
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="bp-chart" role="img" aria-label={`The ${COST_NAME[which]} cost of ${circuits.length} random circuits as the first angle turns`}>
      {[-1, 0, 1].map((v) => (
        <g key={v}>
          <line className={v === 0 ? 'bp-axis-line' : 'bp-grid'} x1={padL} y1={y(v)} x2={W - padR} y2={y(v)} />
          <text className="bp-axis" x={padL - 5} y={y(v) + 3} textAnchor="end">{v}</text>
        </g>
      ))}
      {[[0, '0'], [Math.PI, 'π'], [2 * Math.PI, '2π']].map(([t, l]) => (
        <text key={l} className="bp-axis" x={x(t)} y={H - padB + 14} textAnchor="middle">{l}</text>
      ))}
      <text className="bp-axis" x={W - padR} y={H - 2} textAnchor="end">value of the first angle t</text>
      {circuits.map((c, i) => {
        const { A, B, C } = sliceCoeffs(c, which)
        const t0 = c.theta[0]
        const pts = Array.from({ length: STEPS + 1 }, (_, k) => {
          const t = (k / STEPS) * 2 * Math.PI
          return `${x(t).toFixed(1)},${y(A + B * Math.cos(t) + C * Math.sin(t)).toFixed(1)}`
        }).join(' ')
        const tt = ((t0 % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
        return (
          <g key={i}>
            <polyline className="bp-curve" points={pts} />
            <circle className="bp-curve-dot" cx={x(tt)} cy={y(A + B * Math.cos(tt) + C * Math.sin(tt))} r="2.6" />
          </g>
        )
      })}
    </svg>
  )
}

/* Variance on a log axis against qubits or depth; global filled, local open. */
function SweepChart({ rows, kind, n }) {
  const W = 360
  const H = 200
  const padL = 40
  const padR = 12
  const padT = 12
  const padB = 30
  const refs = rows.map((r) => haarVariance(kind === 'qubits' ? r.x : n))
  const all = rows.flatMap((r) => [r.global.variance, r.local.variance]).concat(refs).filter((v) => v > 0)
  const top = Math.ceil(Math.log10(Math.max(...all)))
  const bot = Math.floor(Math.log10(Math.min(...all)))
  const x = (i) => padL + ((i + 0.5) / rows.length) * (W - padL - padR)
  const y = (v) => padT + (1 - (Math.log10(Math.max(v, 10 ** bot)) - bot) / Math.max(1, top - bot)) * (H - padT - padB)
  const line = (key) => rows.map((r, i) => `${x(i).toFixed(1)},${y(r[key].variance).toFixed(1)}`).join(' ')
  const decades = []
  for (let e = bot; e <= top; e++) decades.push(e)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="bp-chart" role="img" aria-label={`Gradient variance against ${kind === 'qubits' ? 'qubit count' : 'circuit depth'}, log scale`}>
      {decades.map((e) => (
        <g key={e}>
          <line className="bp-grid" x1={padL} y1={y(10 ** e)} x2={W - padR} y2={y(10 ** e)} />
          <text className="bp-axis" x={padL - 5} y={y(10 ** e) + 3} textAnchor="end">{e === 0 ? '1' : `1e${e}`}</text>
        </g>
      ))}
      <polyline className="bp-ref" points={rows.map((r, i) => `${x(i).toFixed(1)},${y(refs[i]).toFixed(1)}`).join(' ')} />
      <polyline className="bp-line-global" points={line('global')} />
      <polyline className="bp-line-local" points={line('local')} />
      {rows.map((r, i) => (
        <g key={r.x}>
          {['global', 'local'].map((k) => {
            const { variance, se } = r[k]
            return <line key={k} className="bp-err" x1={x(i)} x2={x(i)} y1={y(variance + se)} y2={y(Math.max(variance - se, variance / 10))} />
          })}
          <circle className="bp-dot-global" cx={x(i)} cy={y(r.global.variance)} r="3.6" />
          <rect className="bp-dot-local" x={x(i) - 3.4} y={y(r.local.variance) - 3.4} width="6.8" height="6.8" />
          <text className="bp-axis" x={x(i)} y={H - padB + 14} textAnchor="middle">{r.x}</text>
        </g>
      ))}
      <text className="bp-axis" x={W - padR} y={H - 2} textAnchor="end">{kind === 'qubits' ? 'number of qubits n' : `number of layers L, at n = ${n}`}</text>
    </svg>
  )
}

/* The ansatz: a tilt column, then the first layers, each rotations plus a CZ ladder. */
function AnsatzCircuit({ circ }) {
  const { n, layers, axes } = circ
  const shown = Math.min(layers, 3)
  const rowH = 26
  const y = (q) => 16 + q * rowH
  const items = []
  let xx = 52
  items.push({ kind: 'tilt', x: xx })
  xx += 40
  for (let l = 0; l < shown; l++) {
    items.push({ kind: 'rot', x: xx, l })
    xx += 38
    for (let q = 0; q < n - 1; q++) items.push({ kind: 'cz', x: xx + q * 14, q })
    xx += (n - 1) * 14 + 12
  }
  const more = layers - shown
  const xMore = xx + 30
  if (more > 0) xx += 66
  const xM = xx + 14
  const W = xM + 24
  const H = y(n - 1) + 18
  return (
    <div className="bp-circuit" tabIndex={0} role="region" aria-label="Ansatz circuit, scrolls sideways">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: `${W}px` }} role="img" aria-label={`Ansatz on ${n} qubits: RY of pi over 4 on every qubit, then ${layers} layers of random-axis rotations and a CZ ladder, then measurement`}>
        {Array.from({ length: n }, (_, q) => (
          <g key={q}>
            <text className="bp-circuit-label" x="4" y={y(q) + 4}>q{q}</text>
            <line className="bp-circuit-wire" x1="26" y1={y(q)} x2={W - 4} y2={y(q)} />
          </g>
        ))}
        {items.map((it, i) => {
          if (it.kind === 'cz') {
            return (
              <g key={i} className="bp-circuit-cz">
                <line x1={it.x} y1={y(it.q)} x2={it.x} y2={y(it.q + 1)} />
                <circle cx={it.x} cy={y(it.q)} r="3.4" />
                <circle cx={it.x} cy={y(it.q + 1)} r="3.4" />
              </g>
            )
          }
          return Array.from({ length: n }, (_, q) => {
            const target = it.kind === 'rot' && it.l === 0 && q === 0
            const label = it.kind === 'tilt' ? 'RY' : `R${AXIS_LABEL[axes[it.l * n + q]]}`
            return (
              <g key={`${i}-${q}`} className={`bp-circuit-gate${it.kind === 'tilt' ? ' is-tilt' : ''}${target ? ' is-target' : ''}`}>
                <rect x={it.x - 14} y={y(q) - 9} width="28" height="18" rx="3" />
                <text x={it.x} y={y(q) + 4} textAnchor="middle">{label}</text>
              </g>
            )
          })
        })}
        {more > 0 && (
          <text className="bp-circuit-more" x={xMore} y={y(0) - 2} textAnchor="middle">
            <tspan x={xMore} dy="0">+{more}</tspan>
            <tspan x={xMore} dy="12">layer{more > 1 ? 's' : ''}</tspan>
          </text>
        )}
        {Array.from({ length: n }, (_, q) => (
          <g key={`m${q}`} className="bp-circuit-gate bp-circuit-meter">
            <rect x={xM - 10} y={y(q) - 9} width="20" height="18" rx="3" />
            <path d={`M ${xM - 5} ${y(q) + 5} A 5 5 0 0 1 ${xM + 5} ${y(q) + 5}`} />
          </g>
        ))}
      </svg>
    </div>
  )
}

/* ── The lab ────────────────────────────────────────────────────────── */

export default function BarrenPlateauLab({ rng = Math.random }) {
  const [stage, setStage] = useState('circuit')
  const [n, setN] = useState(6)
  const [layers, setLayers] = useState(12)
  const [init, setInit] = useState('random')
  const [which, setWhich] = useState(0)
  const [curves, setCurves] = useState(() => drawCurves(6, 12, 'random', rng))
  const [batch, setBatch] = useState(null)
  const [sweepN, setSweepN] = useState(null)
  const [sweepL, setSweepL] = useState(null)
  const [shots, setShots] = useState(1000)
  const [eps, setEps] = useState(0)
  const [hw, setHw] = useState(null)

  // Any change to the circuit family throws away what it produced.
  function changeN(v) {
    setN(v); setCurves(drawCurves(v, layers, init, rng))
    setBatch(null); setHw(null); setSweepL(null)
  }
  function changeLayers(v) {
    setLayers(v); setCurves(drawCurves(n, v, init, rng))
    setBatch(null); setHw(null); setSweepN(null)
  }
  function changeInit(v) {
    setInit(v); setCurves(drawCurves(n, layers, v, rng))
    setBatch(null); setHw(null); setSweepN(null); setSweepL(null)
  }
  const changeWhich = (w) => { setWhich(w); setHw(null) }
  const changeShots = (s) => { setShots(s); setHw(null) }
  const changeEps = (e) => { setEps(e); setHw(null) }

  function sample() {
    const b = sampleGradients(n, layers, init, SAMPLES, rng)
    setBatch({ data: b, stats: summarise(b) })
    return b
  }
  const runSweepN = (i = init) => setSweepN({ rows: sweepQubits(layers, i, SAMPLES, rng), layers, init: i })
  const runSweepL = () => setSweepL({ rows: sweepDepth(n, init, SAMPLES, rng), n })

  function measure(s = shots, e = eps) {
    const b = batch ? batch.data : sample()
    const F = noiseFactor(e, n, layers)
    const stats = summarise(b)
    const sd = Math.sqrt((which === 0 ? stats.global : stats.local).variance)
    setHw({
      shots: s, eps: e, F, which,
      right0: measureWithShots(b, which, s, 1, rng),
      rightF: e > 0 ? measureWithShots(b, which, s, F, rng) : null,
      pred: normalSignChance(sd, s),
    })
  }

  const cur = batch ? (which === 0 ? batch.stats.global : batch.stats.local) : null
  const haar = haarVariance(n)
  const d1 = depthOneVariance(n)
  const small = smallAngleLimit(n)
  const nsN = sweepN ? sweepN.rows.map((r) => r.x) : []
  const halvG = sweepN ? halvingsPer(nsN, sweepN.rows.map((r) => r.global.variance)) : null
  const halvL = sweepN ? halvingsPer(nsN, sweepN.rows.map((r) => r.local.variance)) : null

  // ── The coach: one next action, read off the current state ──────────
  const coach = (() => {
    if (hw && hw.rightF !== null) {
      const flat = Math.abs(hw.right0 - hw.rightF) < 0.03
      const why = hw.F > 0.9
        ? ', barely different, because F is close to 1'
        : ', barely different, because most of these gradients are either well clear of the shot noise or close to 0, with or without noise'
      return {
        text: `At ${pct(hw.eps, 1)} CZ error the ${czCount(n, layers)} CZ gates keep F = ${f2(hw.F)} of the signal, so every gradient needs 1/F² = ${(1 / hw.F ** 2).toFixed(1)} times the shots for the same confidence. F shrinks by the same factor with every added gate, whichever cost you use. This is a plateau caused by noise. With ${hw.shots.toLocaleString()} shots the sign is right in ${pct(hw.rightF)} of circuits against ${pct(hw.right0)} without noise${flat ? why : ''}. The table prices one gradient at larger sizes.`,
      }
    }
    if (hw) {
      return {
        text: `With ${hw.shots.toLocaleString()} shots per run the ${COST_NAME[hw.which]} gradient's sign comes out right in ${pct(hw.right0)} of these circuits. If the gradients and the scatter from shots both followed a bell curve it would be ${pct(hw.pred)}. The real figure is ${hw.right0 < hw.pred ? 'lower, because most gradients sit nearer zero than a bell curve puts them' : 'close to that'}. Now give the CZ gates a realistic error.`,
        cta: { label: 'Add 1% CZ error', do: 'noise' },
        jump: 'hardware',
      }
    }
    if (sweepN && sweepN.init === 'small') {
      const first = sweepN.rows[0].local.variance
      const last = sweepN.rows.at(-1).local.variance
      return {
        text: `Starting near zero, the local variance goes from ${sci(first)} at n = 2 to ${sci(last)} at n = 8 (the all-zero limit is 1/9), but the global still halves ${f2(halvG)} times per qubit. Near zero the CZ gates do nothing to this cost, so the global cost is ⟨Z⟩ of each tilted qubit multiplied together: n factors of about 0.71. So a small start helps only a cost that is also local. Last question: what does measuring a gradient cost on a device?`,
        cta: { label: 'Measure with 1,000 shots', do: 'shots' },
        jump: 'hardware',
      }
    }
    if (sweepL && init === 'random') {
      const r1 = sweepL.rows[0]
      const rd = sweepL.rows.at(-1)
      return {
        text: `At n = ${sweepL.n} the local variance falls from ${sci(r1.local.variance)} at L = 1 to ${sci(rd.local.variance)} at L = ${rd.x}, toward ${sci(haarVariance(sweepL.n))}, the value for a fully random circuit (a 2-design). A local cost only helps while the circuit is shallow. The global one is ${sci(r1.global.variance)} even at L = 1, where the CZ gates cannot change either cost. Now try starting every angle near zero.`,
        cta: { label: 'Sweep n with small angles', do: 'small' },
        jump: 'sweeps',
      }
    }
    if (sweepN && init === 'random') {
      return {
        text: `Across qubits at L = ${sweepN.layers}, the global variance halves ${f2(halvG)} times per qubit and the local ${f2(halvL)} times. Is the local cost safe, then? Its gradient only feels the qubits that can reach qubit 0 through the gates (its light cone), and that set grows by one qubit per layer. Add layers and see.`,
        cta: { label: `Sweep depth at n = ${n}`, do: 'depth' },
        jump: 'sweeps',
      }
    }
    if (batch) {
      return {
        text: `The ${COST_NAME[which]} gradient has variance ${sci(cur.variance)} ± ${sci(cur.se)} over ${SAMPLES} circuits, against ${sci(haar)} for a 2-design at n = ${n}. One size says little. What matters is how fast the variance falls as qubits are added.`,
        cta: { label: `Sweep n from ${N_MIN} to ${N_MAX}`, do: 'sweepN' },
        jump: 'sweeps',
      }
    }
    return {
      text: `Each curve above is one random circuit's ${COST_NAME[which]} cost as its first angle turns. Its slope at the dot is the gradient, the direction training would follow. Sample ${SAMPLES} circuits to measure how much that slope varies from circuit to circuit (its variance).`,
      cta: { label: `Sample ${SAMPLES} circuits`, do: 'sample' },
    }
  })()

  function runCoach(cta) {
    if (cta.do === 'sample') sample()
    else if (cta.do === 'sweepN') { runSweepN(); setStage('sweeps') }
    else if (cta.do === 'depth') { runSweepL(); setStage('sweeps') }
    else if (cta.do === 'small') { changeInit('small'); runSweepN('small'); setStage('sweeps') }
    else if (cta.do === 'shots') { setShots(1000); setEps(0); measure(1000, 0); setStage('hardware') }
    else if (cta.do === 'noise') { setEps(0.01); measure(hw.shots, 0.01); setStage('hardware') }
  }

  const stageDone = {
    circuit: !!batch || !!sweepN,
    sweeps: !!sweepN && !!sweepL,
    hardware: !!hw && hw.rightF !== null,
  }
  const stageIdx = STAGES.findIndex((s) => s.id === stage)
  const F = noiseFactor(eps, n, layers)

  // What the guide's lab steps wait for (the brief's "done": "lab:...").
  useLabTasks({
    sweeps: !!sweepN && !!sweepL,
    small: !!sweepN && sweepN.init === 'small',
  })

  return (
    <div className="qrng-lab bp-lab">
      {/* ── Console ── */}
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Mountain size={14} /> How steep is a random circuit?</span>
          <span className="qrng-lamps">
            <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> {n} qubits, {layers} layer{layers > 1 ? 's' : ''}</span>
            <span className={`qrng-lamp is-${batch ? 'ok' : 'idle'}`} role="status"><span className="qrng-lamp-dot" /> {batch ? `${SAMPLES} circuits` : 'Not sampled'}</span>
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> measure the slope of a random circuit&apos;s cost as the circuit
            grows. A flat cost (a barren plateau) cannot be trained. Find which choices keep the
            slope large enough to measure.
          </span>
        </p>

        <div className="qrng-screen">
          <div className="qrng-readout">
            <span className="qrng-screen-label">Variance of the {COST_NAME[which]} gradient</span>
            <span className="qrng-readout-value">{cur ? sci(cur.variance) : '·'}</span>
            <span className="qrng-readout-meta">
              <span className="bp-meta-line">{cur ? `± ${sci(cur.se)} from ${SAMPLES} circuits` : `${SAMPLES} circuits per sample`}</span>
              <span className="bp-meta-line">2-design: {sci(haar)}</span>
              <span className="bp-meta-line">shots to see its sign: {cur ? big(shotsNeeded(cur.variance)) : '·'}</span>
            </span>
          </div>
          <div className="bp-display">
            <span className="qrng-screen-label">{COST_NAME[which] === 'global' ? 'Global' : 'Local'} cost of {CURVES} random circuits as one angle turns</span>
            <div className="bp-scroll" tabIndex={0} role="region" aria-label="Cost landscape chart, scrolls sideways"><LandscapeChart circuits={curves} which={which} /></div>
            <span className="qrng-screen-hint">
              Each line is one circuit. As one angle turns, its cost follows a single wave,
              A + B cos t + C sin t. The dot is the angle the circuit started with, and the slope
              at the dot is the gradient. Flat lines mean nothing to train on.
            </span>
          </div>
        </div>

        <div className="qrng-transport">
          <div className="lab-sliders">
            <label className="qrng-shots">
              <span>qubits n <strong>{n}</strong></span>
              <input type="range" min={N_MIN} max={N_MAX} step="1" value={n} onChange={(e) => changeN(Number(e.target.value))} aria-label="qubits" aria-valuetext={`${n} qubits`} />
            </label>
            <label className="qrng-shots">
              <span>layers L <strong>{layers}</strong></span>
              <input type="range" min="1" max={L_MAX} step="1" value={layers} onChange={(e) => changeLayers(Number(e.target.value))} aria-label="layers" aria-valuetext={`${layers} layer${layers > 1 ? 's' : ''}`} />
            </label>
          </div>
          <div className="qrng-control-btns">
            <button type="button" className="qrng-btn-primary" onClick={sample}>
              <Shuffle size={16} /> {batch ? 'Resample' : 'Sample'} {SAMPLES} circuits
            </button>
            <button type="button" className="qrng-btn-ghost qrng-btn-icon" onClick={() => setCurves(drawCurves(n, layers, init, rng))} aria-label="Draw new curves" title="Draw new curves">
              <RotateCcw size={14} />
            </button>
          </div>
        </div>
      </div>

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
              {st.id === 'circuit' && <span className="qrng-rail-note">{init === 'small' ? 'small start' : 'random start'}</span>}
              {st.id === 'sweeps' && <span className="qrng-rail-note">{[sweepN && 'n', sweepL && 'L'].filter(Boolean).join(' and ') || 'none run'}</span>}
              {st.id === 'hardware' && <span className="qrng-rail-note">{shots.toLocaleString()} shots</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          {stage === 'circuit' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Cost to measure</span>
                <span className="qaoa-layer-pick">
                  {['Global Z⊗…⊗Z', 'Local Z on q0'].map((l, w) => (
                    <button key={l} type="button" className={`qaoa-pill${which === w ? ' is-on' : ''}`} onClick={() => changeWhich(w)} aria-pressed={which === w}>{l}</button>
                  ))}
                </span>
              </header>
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Starting angles</span>
                <span className="qaoa-layer-pick">
                  {[['random', 'Random angles'], ['small', 'Small angles']].map(([k, l]) => (
                    <button key={k} type="button" className={`qaoa-pill${init === k ? ' is-on' : ''}`} onClick={() => changeInit(k)} aria-pressed={init === k}>{l}</button>
                  ))}
                </span>
              </header>
              <AnsatzCircuit circ={curves[0]} />
              <p className="qrng-screen-hint">
                The outlined gate holds the angle whose slope is measured. The rotation axes shown
                are one random draw. Every sampled circuit draws its own.
              </p>

              <table className="lab-facts">
                <tbody>
                  <tr><th>Angles</th><td>{n * layers} = n × L</td></tr>
                  <tr><th>Two-qubit gates</th><td>{czCount(n, layers)} CZ = L(n − 1), nearest neighbours only</td></tr>
                  <tr><th>Qubits the local cost can feel</th><td>{lightCone(n, layers)} of {n} qubits <small>(its light cone grows one qubit per layer)</small></td></tr>
                  <tr><th>Fully random circuit (2-design)</th><td>Var = 2ⁿ / 3(4ⁿ − 1) = {sci(haar)} <small>for either cost</small></td></tr>
                  <tr><th>One layer</th><td>global ¼(5/12)ⁿ⁻¹ = {sci(d1.global)}, local ¼</td></tr>
                  <tr><th>All angles zero</th><td>global (2/9)2⁻ⁿ = {sci(small.global)}, local 1/9 <small>(small start, spread {SIGMA})</small></td></tr>
                </tbody>
              </table>

              <p className="qrng-alpha-note">
                Every qubit starts with RY(π/4). Each layer then turns every qubit about a random
                axis (X, Y or Z) and applies CZ gates between neighbours. Qubit q is bit q of the
                basis index, as in Qiskit. The global cost multiplies Z over every qubit. The local
                cost reads Z on qubit 0 alone. A 2-design is a circuit so random that its averages
                match those of a completely random operation. When the circuit after the outlined
                gate is that random, the gradient of either cost has variance 2ⁿ / 3(4ⁿ − 1), close
                to ⅓ · 2⁻ⁿ. Each added qubit halves it.
              </p>
            </section>
          )}

          {stage === 'sweeps' && (
            <section className="qrng-stage">
              <div className="bell-angle-actions">
                <button type="button" className="qrng-inline-fix" onClick={() => runSweepN()}>
                  <Layers size={13} /> Sweep n = {N_MIN} to {N_MAX} at L = {layers}
                </button>
                <button type="button" className="qrng-inline-fix" onClick={runSweepL}>
                  <Layers size={13} /> Sweep L = {SWEEP_DEPTHS.join(', ')} at n = {n}
                </button>
              </div>
              <p className="qrng-screen-hint">
                Filled circles: global cost. Open squares: local cost. Thin grey line: the value
                for a fully random circuit (2-design). The vertical scale is in powers of ten, so a
                straight falling line means the variance is cut by the same factor at every step.
                Bars are ± one standard error from {SAMPLES} circuits per point. Start: {init === 'small' ? `small angles, spread ${SIGMA}` : 'random angles'}.
              </p>

              {sweepN ? (
                <>
                  <header className="qrng-stage-head">
                    <span className="qrng-register-title">Variance as qubits are added, L = {sweepN.layers}</span>
                    <span className="qrng-stage-note">times it halves per added qubit: global {f2(halvG)}, local {f2(halvL)}</span>
                  </header>
                  <div className="bp-scroll" tabIndex={0} role="region" aria-label="Variance against qubits chart, scrolls sideways"><SweepChart rows={sweepN.rows} kind="qubits" n={n} /></div>
                </>
              ) : <p className="qrng-empty">No sweep across qubits yet.</p>}

              {sweepL ? (
                <>
                  <header className="qrng-stage-head">
                    <span className="qrng-register-title">Variance as layers are added, n = {sweepL.n}</span>
                    <span className="qrng-stage-note">2-design value {sci(haarVariance(sweepL.n))}</span>
                  </header>
                  <div className="bp-scroll" tabIndex={0} role="region" aria-label="Variance against layers chart, scrolls sideways"><SweepChart rows={sweepL.rows} kind="depth" n={sweepL.n} /></div>
                  <div className="bp-scroll" tabIndex={0} role="region" aria-label="Variance against layers table, scrolls sideways">
                    <table className="mc-sweep bp-sweep">
                      <thead><tr><th>layers</th><th>global variance</th><th>local variance</th><th>local cost feels</th></tr></thead>
                      <tbody>
                        {sweepL.rows.map((r) => (
                          <tr key={r.x}>
                            <td>{r.x}</td>
                            <td>{sci(r.global.variance)}</td>
                            <td>{sci(r.local.variance)}</td>
                            <td>{lightCone(sweepL.n, r.x)} qubits</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : <p className="qrng-empty">No sweep across depth yet.</p>}

              <p className="qrng-alpha-note">
                Two published results are on these charts. McClean et al. (2018): once a circuit is
                deep enough to act like a 2-design, the gradient variance halves with each added
                qubit, whichever cost you use. Cerezo et al. (2021): a global cost is flat at any
                depth, even one layer. A local cost keeps its gradient while the circuit is shallow,
                because it only feels the qubits inside its light cone. Below about eight qubits
                none of this stops training. The halving rate is what matters at 50 qubits.
              </p>
            </section>
          )}

          {stage === 'hardware' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Cpu size={13} /> Shots per run</span>
                <span className="qaoa-layer-pick">
                  {SHOT_OPTIONS.map((s) => (
                    <button key={s} type="button" className={`qaoa-pill${shots === s ? ' is-on' : ''}`} onClick={() => changeShots(s)} aria-pressed={shots === s}>{s.toLocaleString()}</button>
                  ))}
                </span>
              </header>
              <div className="lab-sliders">
                <label className="qrng-shots">
                  <span>Error per CZ gate <strong>{pct(eps, 1)}</strong></span>
                  <input type="range" min="0" max="0.02" step="0.001" value={eps} onChange={(e) => changeEps(Number(e.target.value))} aria-label="CZ error" aria-valuetext={`${pct(eps, 1)} error per CZ`} />
                </label>
              </div>
              <div className="bell-angle-actions">
                <button type="button" className="qrng-inline-fix" onClick={() => measure()}>
                  Measure {SAMPLES} {COST_NAME[which]} gradients with {shots.toLocaleString()} shots
                </button>
              </div>

              <table className="lab-facts">
                <tbody>
                  <tr><th>Share of the signal that survives noise</th><td>F = (1 − ε)^{czCount(n, layers)} = {F.toFixed(3)} <small>({czCount(n, layers)} CZ)</small></td></tr>
                  {hw && <tr><th>Sign right, no noise</th><td>{pct(hw.right0, 1)} <small>(bell-curve estimate {pct(hw.pred, 1)})</small></td></tr>}
                  {hw && hw.rightF !== null && <tr><th>Sign right, with noise</th><td>{pct(hw.rightF, 1)}</td></tr>}
                  {!hw && <tr><th>Sign right</th><td>· <small>(measure to see)</small></td></tr>}
                </tbody>
              </table>

              <div className="bp-scroll" tabIndex={0} role="region" aria-label="Shot cost table, scrolls sideways">
                <table className="mc-sweep bp-sweep">
                  <thead>
                    <tr><th>qubits</th><th>2-design variance</th><th>shots, no noise</th><th>shots at L = {layers}, ε = {pct(eps, 1)}</th><th>time for one gradient</th></tr>
                  </thead>
                  <tbody>
                    {EXTRAPOLATE.map((m) => {
                      const v = haarVariance(m)
                      const Fm = noiseFactor(eps, m, layers)
                      const S = shotsNeeded(v * Fm * Fm)
                      return (
                        <tr key={m} className={m === n ? 'is-best' : ''}>
                          <td>{m}</td>
                          <td>{sci(v)}</td>
                          <td>{big(shotsNeeded(v))}</td>
                          <td>{big(S)}</td>
                          <td>{formatDuration((2 * S) / SHOTS_PER_SECOND)}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <p className="qrng-screen-hint">Shots needed in each of the two runs for a typical gradient to stand clear of the scatter from shots (two standard errors): S = 2 / Var. The time is for both runs at {SHOTS_PER_SECOND.toLocaleString()} shots a second.</p>

              <p className="qrng-alpha-note">
                A gradient is the difference of two runs, and each run averages S shots that read
                +1 or −1. So the estimate has variance at most 1/(2S), and a gradient of typical
                size √Var needs S = 2 / Var shots to show at two standard errors. Noise model: each
                CZ keeps the signal with chance 1 − ε and otherwise scrambles it, so every cost and
                gradient shrinks by F. Qiskit Aer with a depolarizing error on each CZ agrees for
                the global cost. It finds the local cost shrinks less (0.91 kept against 0.79
                predicted, code step 5), because errors outside its light cone never reach it. Error
                mitigation can undo F on average, but it multiplies the shots by about 1/F² (project
                14), so the cost in shots stays.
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
