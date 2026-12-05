import { useMemo, useState } from 'react'
import {
  Activity, Dices, RotateCcw, Compass, Wand2, ArrowLeft, ArrowRight, Check, Target, Cpu,
  TrendingDown, Sigma, Minus, Plus,
} from 'lucide-react'
import {
  MIN_LAYERS, MAX_LAYERS, SCALES, FIT_MODELS, DEVICE_PRESETS, circuitOps, foldOps, gateCounts,
  runProbs, applyReadout, zzOf, idealZZ, noisyZZ, readoutFactor, sampleZZ, fitZNE,
  zneSigma, runZNE, quasi1, quasi2, gamma1, gamma2, gammaTotal, pecModelOf, pecExact, runPEC, summarisePEC,
} from '../../lib/quantum/mitigation.js'
import { railKeyDown } from './labRail.js'
import { useLabTasks } from './labTasks.js'

// Interactive instrument for the ZNE + PEC project (advanced).
//
// The old lab was two toys. Its ZNE drew exact points from E0 e^(-Γλ) and fit
// an exponential, so the fit hit E0 by construction and no shot ever made an
// error bar; it also said a straight line overshoots, when a line through a
// convex decay lands below. Its PEC inverted one made-up channel, so the thing
// that defines PEC, a cost that multiplies per gate, never appeared.
//
// Now one two-qubit circuit (L layers of RY(π/12) on q0 then CNOT, measuring
// <Z0 Z1>) runs on a density-matrix device shared with the code track
// (lib/quantum/mitigation.js, checked against Aer). Three modules:
//
//   1. **Device**: layers, depolarizing gate error, readout error, T1
//      relaxation, and the readout calibration.
//   2. **ZNE**: which folds to run, which curve to fit, the fit drawn through
//      sampled points with error bars, and each method's bias with no shots.
//   3. **PEC**: the quasi-probabilities, γ per gate and for the circuit, how
//      the shot cost grows with CNOT count, and the sampler's running mean.
//
// The console compares raw sampling, ZNE and PEC at the same shot budget.

const BUDGET_MIN = 6000
const BUDGET_MAX = 120000
const BUDGET_STEP = 6000
const PEC_SHOTS_EACH = 5
const T1_STEP = 0.02

const STAGES = [
  { id: 'device', label: 'Device' },
  { id: 'zne', label: 'Zero-noise extrapolation' },
  { id: 'pec', label: 'Error cancellation' },
]

const DEMO = DEVICE_PRESETS.find((p) => p.id === 'demo').device
const pct = (v, d = 1) => `${(v * 100).toFixed(d)}%`
const f3 = (v) => (Number.isFinite(v) ? v.toFixed(3) : '·')
const signed = (v, d = 3) => {
  if (!Number.isFinite(v)) return '·'
  const r = Number(v.toFixed(d))
  return r === 0 ? (0).toFixed(d) : `${r > 0 ? '+' : '−'}${Math.abs(r).toFixed(d)}`
}
const fmtBig = (v) => (v >= 1e4 ? v.toExponential(1).replace('e+', ' × 10^') : v >= 100 ? v.toFixed(0) : v.toFixed(2))

/* One layer as a circuit: RY on q0, the CNOT's control dot and target ring,
   repeated L times, then a meter on each wire. */
function LayerCircuit({ layers }) {
  const W = 300
  const H = 92
  const y0 = 26
  const y1 = 66
  return (
    <div className="mit-circuit" tabIndex={0} role="region" aria-label="Circuit diagram, scrolls sideways">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${layers} layers of RY(π/12) on q0 then CNOT from q0 to q1, then measure both`}>
        <text className="mit-circuit-label" x="4" y={y0 + 4}>q0</text>
        <text className="mit-circuit-label" x="4" y={y1 + 4}>q1</text>
        <line className="mit-circuit-wire" x1="26" y1={y0} x2={W - 8} y2={y0} />
        <line className="mit-circuit-wire" x1="26" y1={y1} x2={W - 8} y2={y1} />
        <rect className="mit-circuit-layer" x="46" y="6" width="132" height="80" rx="8" />
        <g className="mit-circuit-gate">
          <rect x="62" y={y0 - 12} width="58" height="24" rx="4" />
          <text x="91" y={y0 + 4} textAnchor="middle">RY(π/12)</text>
        </g>
        <g className="mit-circuit-cx">
          <line x1="150" y1={y0} x2="150" y2={y1 + 10} />
          <circle cx="150" cy={y0} r="4.5" />
          <circle cx="150" cy={y1} r="10" className="is-target" />
          <line x1="140" y1={y1} x2="160" y2={y1} />
        </g>
        <text className="mit-circuit-times" x="196" y={(y0 + y1) / 2 + 5}>× {layers}</text>
        {[y0, y1].map((y) => (
          <g key={y} className="mit-circuit-gate mit-circuit-meter">
            <rect x="246" y={y - 12} width="26" height="24" rx="4" />
            <path d={`M 251 ${y + 6} A 8 8 0 0 1 267 ${y + 6}`} />
            <line x1="259" y1={y + 6} x2="265" y2={y - 6} />
          </g>
        ))}
      </svg>
    </div>
  )
}

/* The console display: where each method lands. A hollow tick is where it
   lands with unlimited shots (its bias); a dot with a bar is this run, ±1σ. */
function EstimateStrip({ ideal, rows }) {
  const W = 360
  const rowH = 34
  const padL = 46
  const padR = 14
  const H = rows.length * rowH + 30
  const vals = [ideal]
  for (const r of rows) {
    if (Number.isFinite(r.exact)) vals.push(r.exact)
    if (r.run && Number.isFinite(r.run.value)) vals.push(r.run.value - r.run.sigma, r.run.value + r.run.sigma)
  }
  let lo = Math.min(...vals)
  let hi = Math.max(...vals)
  const pad = Math.max(0.02, (hi - lo) * 0.12)
  lo -= pad
  hi += pad
  const x = (v) => padL + ((v - lo) / (hi - lo)) * (W - padL - padR)
  const ticks = []
  const step = (hi - lo) > 0.4 ? 0.1 : (hi - lo) > 0.15 ? 0.05 : 0.02
  for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) ticks.push(t)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mit-strip" role="img" aria-label="Estimates of Z0 Z1 against the ideal value">
      {ticks.map((t) => (
        <g key={t.toFixed(3)}>
          <line className="mit-grid" x1={x(t)} y1="4" x2={x(t)} y2={H - 22} />
          <text className="mit-axis" x={x(t)} y={H - 8} textAnchor="middle">{t.toFixed(2)}</text>
        </g>
      ))}
      <line className="mit-ideal" x1={x(ideal)} y1="2" x2={x(ideal)} y2={H - 22} />
      {rows.map((r, i) => {
        const cy = 18 + i * rowH
        return (
          <g key={r.id}>
            <text className="mit-row-label" x="4" y={cy + 4}>{r.label}</text>
            <line className="mit-row-rule" x1={padL} y1={cy} x2={W - padR} y2={cy} />
            {Number.isFinite(r.exact) && <line className="mit-exact" x1={x(r.exact)} y1={cy - 9} x2={x(r.exact)} y2={cy + 9} />}
            {r.run && Number.isFinite(r.run.value) && (
              <g className={`mit-est is-${r.id}`}>
                <line x1={x(r.run.value - r.run.sigma)} y1={cy} x2={x(r.run.value + r.run.sigma)} y2={cy} />
                <line x1={x(r.run.value - r.run.sigma)} y1={cy - 5} x2={x(r.run.value - r.run.sigma)} y2={cy + 5} />
                <line x1={x(r.run.value + r.run.sigma)} y1={cy - 5} x2={x(r.run.value + r.run.sigma)} y2={cy + 5} />
                <circle cx={x(r.run.value)} cy={cy} r="4.5" />
              </g>
            )}
          </g>
        )
      })}
    </svg>
  )
}

/* ZNE: points against λ with error bars, the fit carried back to λ = 0. */
function ZNEPlot({ scales, exactPts, sampled, fit, estimate, ideal }) {
  const W = 360
  const H = 250
  const padL = 40
  const padR = 12
  const padT = 12
  const padB = 30
  const xMax = 7.5
  const vals = [ideal, ...exactPts]
  if (sampled) for (const p of sampled) vals.push(p.value - p.sigma, p.value + p.sigma)
  if (estimate && Number.isFinite(estimate.value)) vals.push(estimate.value - (estimate.sigma || 0), estimate.value + (estimate.sigma || 0))
  const lo = Math.max(-1, Math.min(0, ...vals) - 0.05)
  const hi = Math.min(1.05, Math.max(...vals) + 0.06)
  const x = (l) => padL + (l / xMax) * (W - padL - padR)
  const y = (v) => padT + (1 - (v - lo) / (hi - lo)) * (H - padT - padB)
  const lastL = Math.max(...scales)
  let curve = ''
  if (fit) {
    const pts = []
    for (let i = 0; i <= 60; i++) {
      const l = (i / 60) * lastL
      const v = fit.at(l)
      if (Number.isFinite(v)) pts.push(`${x(l).toFixed(1)},${y(Math.max(lo, Math.min(hi, v))).toFixed(1)}`)
    }
    curve = pts.join(' ')
  }
  const yTicks = []
  for (let t = Math.ceil(lo * 4) / 4; t <= hi + 1e-9; t += 0.25) yTicks.push(t)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mit-plot" role="img" aria-label="Zero-noise extrapolation: measured values against noise scale, fitted back to zero">
      <line className="mit-axis-line" x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} />
      <line className="mit-axis-line" x1={padL} y1={padT} x2={padL} y2={H - padB} />
      {yTicks.map((t) => (
        <text key={t} className="mit-axis" x={padL - 6} y={y(t) + 3} textAnchor="end">{t.toFixed(2)}</text>
      ))}
      {[0, 1, 3, 5, 7].map((l) => (
        <text key={l} className={`mit-axis${l === 0 ? ' is-zero' : ''}`} x={x(l)} y={H - padB + 14} textAnchor="middle">{l}</text>
      ))}
      <text className="mit-axis" x={W - padR} y={H - 4} textAnchor="end">noise scale λ (1 = the real device)</text>
      <line className="mit-ideal" x1={padL} y1={y(ideal)} x2={W - padR} y2={y(ideal)} />
      <text className="mit-ideal-label" x={W - padR} y={y(ideal) - 5} textAnchor="end">ideal {ideal.toFixed(3)}</text>
      {curve && <polyline className="mit-fit" points={curve} />}
      {scales.map((s, i) => (
        <line key={`e${s}`} className="mit-exact" x1={x(s) - 7} y1={y(exactPts[i])} x2={x(s) + 7} y2={y(exactPts[i])} />
      ))}
      {sampled && sampled.map((p) => (
        <g key={p.scale} className="mit-est is-point">
          <line x1={x(p.scale)} y1={y(p.value - p.sigma)} x2={x(p.scale)} y2={y(p.value + p.sigma)} />
          <circle cx={x(p.scale)} cy={y(p.value)} r="4" />
        </g>
      ))}
      {estimate && Number.isFinite(estimate.value) && (
        <g className="mit-est is-zne">
          {estimate.sigma > 0 && <line x1={x(0)} y1={y(estimate.value - estimate.sigma)} x2={x(0)} y2={y(estimate.value + estimate.sigma)} />}
          <circle cx={x(0)} cy={y(estimate.value)} r="5.5" />
        </g>
      )}
    </svg>
  )
}

/* γ² against the number of CNOTs in a circuit like this one (one RY per CNOT), on a log scale. */
function CostPlot({ model, n2Now }) {
  const W = 360
  const H = 170
  const padL = 46
  const padR = 12
  const padT = 10
  const padB = 28
  const nMax = 200
  const g2 = (n) => (gamma1(model.p1) * gamma2(model.p2)) ** (2 * n)
  const top = Math.max(10, g2(nMax))
  const decades = Math.max(1, Math.ceil(Math.log10(top)))
  const x = (n) => padL + (n / nMax) * (W - padL - padR)
  const y = (v) => padT + (1 - Math.log10(v) / decades) * (H - padT - padB)
  const pts = []
  for (let n = 0; n <= nMax; n += 4) pts.push(`${x(n).toFixed(1)},${y(g2(n)).toFixed(1)}`)
  const labelEvery = Math.ceil(decades / 5)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mit-plot" role="img" aria-label="PEC shot cost against number of CNOTs, log scale">
      <line className="mit-axis-line" x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} />
      <line className="mit-axis-line" x1={padL} y1={padT} x2={padL} y2={H - padB} />
      {Array.from({ length: decades + 1 }, (_, d) => d).filter((d) => d % labelEvery === 0).map((d) => (
        <g key={d}>
          <line className="mit-grid" x1={padL} y1={y(10 ** d)} x2={W - padR} y2={y(10 ** d)} />
          <text className="mit-axis" x={padL - 6} y={y(10 ** d) + 3} textAnchor="end">{d === 0 ? '1' : <>10<tspan dy="-5" fontSize="8">{d}</tspan></>}</text>
        </g>
      ))}
      {[0, 50, 100, 150, 200].map((n) => (
        <text key={n} className="mit-axis" x={x(n)} y={H - padB + 14} textAnchor="middle">{n}</text>
      ))}
      <text className="mit-axis" x={W - padR} y={H - 3} textAnchor="end">CNOTs in the circuit</text>
      <polyline className="mit-fit" points={pts.join(' ')} />
      <circle className="mit-here" cx={x(n2Now)} cy={y(g2(n2Now))} r="5" />
    </svg>
  )
}

/* PEC running mean against circuits sampled. */
function TracePlot({ trace, ideal, exact }) {
  const W = 360
  const H = 180
  const padL = 40
  const padR = 12
  const padT = 10
  const padB = 26
  const kMax = trace[trace.length - 1].k
  // The first few circuits swing by ±γ; start the line once 5% are in.
  const shown = trace.filter((t) => t.k >= kMax / 20)
  const vals = [ideal, exact, ...shown.map((t) => t.est)]
  const lo = Math.min(...vals) - 0.03
  const hi = Math.max(...vals) + 0.03
  const x = (k) => padL + (k / kMax) * (W - padL - padR)
  const y = (v) => padT + (1 - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (H - padT - padB)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mit-plot" role="img" aria-label="PEC running estimate against circuits sampled">
      <line className="mit-axis-line" x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} />
      <line className="mit-axis-line" x1={padL} y1={padT} x2={padL} y2={H - padB} />
      <line className="mit-ideal" x1={padL} y1={y(ideal)} x2={W - padR} y2={y(ideal)} />
      <text className="mit-ideal-label" x={W - padR} y={y(ideal) - 5} textAnchor="end">ideal {ideal.toFixed(3)}</text>
      {Math.abs(exact - ideal) > 1e-3 && (
        <>
          <line className="mit-exact-line" x1={padL} y1={y(exact)} x2={W - padR} y2={y(exact)} />
          <text className="mit-axis" x={W - padR} y={y(exact) + (exact < ideal ? 13 : -5)} textAnchor="end">average with unlimited shots {exact.toFixed(3)}</text>
        </>
      )}
      <polyline className="mit-trace" points={shown.map((t) => `${x(t.k).toFixed(1)},${y(t.est).toFixed(1)}`).join(' ')} />
      <text className="mit-axis" x={padL - 6} y={y(lo + 0.03) + 3} textAnchor="end">{(lo + 0.03).toFixed(2)}</text>
      <text className="mit-axis" x={padL - 6} y={y(hi - 0.03) + 3} textAnchor="end">{(hi - 0.03).toFixed(2)}</text>
      <text className="mit-axis" x={padL} y={H - padB + 14} textAnchor="middle">0</text>
      <text className="mit-axis" x={W - padR} y={H - padB + 14} textAnchor="end">{kMax.toLocaleString()} circuits</text>
    </svg>
  )
}

export default function ErrorMitigationLab({ rng = Math.random }) {
  const [stage, setStage] = useState('device')
  const [layers, setLayers] = useState(6)
  const [device, setDevice] = useState(DEMO)
  const [correct, setCorrect] = useState(false)
  const [scales, setScales] = useState([1, 3, 5])
  const [model, setModel] = useState('linear')
  const [budget, setBudget] = useState(30000)
  const [run, setRun] = useState(null)

  const ops = useMemo(() => circuitOps(layers), [layers])
  const { n1, n2 } = gateCounts(ops)
  const ideal = useMemo(() => idealZZ(ops), [ops])
  const rf = readoutFactor(device.readout)
  const div = correct ? rf : 1
  const raw = useMemo(() => noisyZZ(ops, device), [ops, device])
  const gatesOnly = useMemo(() => zzOf(runProbs(ops, device)), [ops, device])
  const isIdeal = !device.p1 && !device.p2 && !device.readout && !device.t1
  const pecModel = pecModelOf(device)
  const gamma = gammaTotal(ops, pecModel)

  // Exact (unlimited-shot) values at every fold, before readout correction.
  const exactAll = useMemo(() => SCALES.map((s) => noisyZZ(foldOps(ops, s), device)), [ops, device])
  const exactPts = useMemo(() => scales.map((s) => exactAll[SCALES.indexOf(s)] / div), [scales, exactAll, div])
  const fitExact = fitZNE(scales, exactPts, model)
  const zneBias = (m) => {
    const f = fitZNE(scales, exactPts, m)
    return f ? f.value - ideal : NaN
  }
  const pecMean = useMemo(() => pecExact(ops, device, pecModelOf(device), correct), [ops, device, correct])
  const weights = useMemo(() => {
    // How much each point's error moves the estimate: exact for linear models, local for exp.
    const base = fitZNE(scales, exactPts, model)
    if (!base) return null
    return exactPts.map((_, i) => {
      const up = exactPts.slice()
      up[i] += 1e-6
      const f = fitZNE(scales, up, model)
      return f ? (f.value - base.value) / 1e-6 : NaN
    })
  }, [scales, exactPts, model])
  const amp = weights ? Math.sqrt(weights.reduce((s, w) => s + w * w, 0)) : NaN

  // This run, analysed with the current fit and readout settings.
  const sampled = useMemo(() => (run ? run.zne.map((p) => ({ ...p, value: p.value / div, sigma: p.sigma / div })) : null), [run, div])
  const zneRun = useMemo(() => {
    if (!sampled) return null
    const xs = sampled.map((p) => p.scale)
    const ys = sampled.map((p) => p.value)
    const f = fitZNE(xs, ys, model)
    return f ? { value: f.value, sigma: zneSigma(xs, ys, sampled.map((p) => p.sigma), model), fit: f } : { value: NaN, sigma: NaN, fit: null }
  }, [sampled, model])
  const pecRun = useMemo(() => (run ? summarisePEC(run.pec.values, div) : null), [run, div])

  // ── Changes throw away what they made stale ──────────────────────────────
  function changeDevice(patch) { setDevice((d) => ({ ...d, ...patch })); setRun(null) }
  function changeLayers(L) {
    const next = Math.max(MIN_LAYERS, Math.min(MAX_LAYERS, L))
    if (next === layers) return
    setLayers(next)
    setRun(null)
  }
  function toggleScale(s) {
    if (s === 1) return
    setScales((prev) => (prev.includes(s) ? prev.filter((v) => v !== s) : [...prev, s].sort((a, b) => a - b)))
    setRun(null)
  }

  function runAll() {
    const rawS = sampleZZ(applyReadout(runProbs(ops, device), device.readout), budget, rng)
    const zne = runZNE({ ops, device, scales, budget, rng })
    const pec = runPEC({ ops, device, circuits: Math.floor(budget / PEC_SHOTS_EACH), shotsEach: PEC_SHOTS_EACH, rng })
    setRun({ raw: rawS, zne, pec, budget })
  }

  const fitLabel = FIT_MODELS.find((m) => m.id === model).label

  // ── The coach: one next action, read off the current state ──────────────
  const coach = (() => {
    if (isIdeal) {
      return {
        text: 'This device has no noise, so the raw value is already the ideal one and there is nothing to correct. Load a noisy device.',
        cta: { label: 'Load the noisy demo', do: 'demo' },
      }
    }
    if (!run) {
      return {
        text: `On this device the raw ⟨Z₀Z₁⟩ is ${f3(raw)}, off by ${signed(raw - ideal)} from the ideal ${f3(ideal)}. Give the same number of shots to three methods and compare where each lands: plain sampling, ZNE (zero-noise extrapolation) and PEC (probabilistic error cancellation).`,
        cta: { label: `Run ${budget.toLocaleString()} shots per method`, do: 'run' },
      }
    }
    if (device.readout > 0 && !correct) {
      return {
        text: `ZNE makes the gate noise bigger on purpose, but it cannot change the readout error. So even a perfect fit stops at (1 − 2r)² = ${rf.toFixed(3)} times the answer. One calibration run of the empty circuit measures that factor. Divide it out.`,
        cta: { label: 'Divide out readout error', do: 'correct' },
        jump: 'device',
      }
    }
    if (model === 'linear') {
      return {
        text: `Linear ZNE is off by ${signed(zneBias('linear'))} even with unlimited shots. The values fall along a curve, so a straight line through the points lands below the ideal. The Richardson fit draws a curve through every point instead.`,
        cta: { label: 'Use Richardson', do: 'richardson' },
        jump: 'zne',
      }
    }
    if (!device.t1) {
      return {
        text: `With unlimited shots ZNE (${fitLabel}) would be off by ${signed(zneBias(model))} and PEC by ${signed(pecMean - ideal)}. PEC is exact here only because its noise model matches this device exactly. Real qubits also decay toward |0⟩ over time (T1 relaxation), and PEC's model leaves that out.`,
        cta: { label: `Add T1 relaxation ${pct(T1_STEP, 0)} per gate`, do: 't1' },
      }
    }
    if (layers < MAX_LAYERS) {
      return {
        text: `With relaxation PEC is biased by ${signed(pecMean - ideal)}: it undoes a kind of noise the device does not quite have. Exponential ZNE is off by ${signed(zneBias('exp'))}, because the values now drift toward |00⟩ and not toward 0. Richardson assumes only a smooth curve and is off by ${signed(zneBias('richardson'))}. Now look at what PEC costs on a deeper circuit.`,
        cta: { label: `Set ${MAX_LAYERS} layers`, do: 'deep' },
        jump: 'pec',
      }
    }
    const perCnot = (gamma1(pecModel.p1) * gamma2(pecModel.p2)) ** 2
    return {
      text: `At ${layers} layers PEC needs γ² = ${gamma ** 2 < 100 ? (gamma ** 2).toFixed(2) : fmtBig(gamma ** 2)} times the shots of one clean run. Each layer here multiplies that by ${perCnot.toFixed(3)}, so 100 layers would need ${fmtBig(perCnot ** 100)} times. That cost multiplies with every gate. It is why these methods stretch today's hardware but cannot replace error correction.`,
      jump: 'pec',
    }
  })()

  function runCoach(cta) {
    if (cta.do === 'demo') { setDevice(DEMO); setRun(null) }
    else if (cta.do === 'run') runAll()
    else if (cta.do === 'correct') setCorrect(true)
    else if (cta.do === 'richardson') { setModel('richardson'); setStage('zne') }
    else if (cta.do === 't1') changeDevice({ t1: T1_STEP })
    else if (cta.do === 'deep') { changeLayers(MAX_LAYERS); setStage('pec') }
  }

  const stageDone = {
    device: !isIdeal && !!run,
    zne: !!run && (correct || !device.readout) && model !== 'linear',
    pec: !!run && device.t1 > 0,
  }
  const stageIdx = STAGES.findIndex((s) => s.id === stage)

  // What the guide's lab steps wait for (the brief's "done": "lab:...").
  useLabTasks({
    run: !!run,
    fits: model !== 'linear',
    relax: device.t1 > 0,
  })

  const stripRows = [
    { id: 'raw', label: 'Raw', exact: raw, run: run ? run.raw : null },
    { id: 'zne', label: 'ZNE', exact: fitExact ? fitExact.value : NaN, run: zneRun },
    { id: 'pec', label: 'PEC', exact: pecMean, run: pecRun },
  ]

  const deviceLamp = isIdeal
    ? { tone: 'idle', label: 'No noise' }
    : device.t1 > 0 ? { tone: 'warn', label: 'Gate noise + T1 decay' } : { tone: 'busy', label: 'Gate noise' }

  const q1 = quasi1(pecModel.p1)
  const q2 = quasi2(pecModel.p2)
  const qMax = Math.max(Math.abs(q1.I), Math.abs(q2.II))

  return (
    <div className="qrng-lab mit-lab">
      {/* ── Console ── */}
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Activity size={14} /> Correcting a noisy average</span>
          <span className="qrng-lamps">
            <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> {layers} layers, {n2} CNOTs</span>
            <span className={`qrng-lamp is-${deviceLamp.tone}`} role="status"><span className="qrng-lamp-dot" /> {deviceLamp.label}</span>
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> a noisy circuit gives the wrong average ⟨Z₀Z₁⟩. Estimate the
            value a perfect device would give, and find out what each method costs in shots and what
            it must assume to be right.
          </span>
        </p>

        <div className="qrng-screen">
          <div className="qrng-readout">
            <span className="qrng-screen-label">⟨Z₀Z₁⟩ on this device, uncorrected</span>
            <span className="qrng-readout-value">{f3(raw)}</span>
            <span className="qrng-readout-meta">
              <span className="mit-meta-line">ideal {f3(ideal)}</span>
              <span className="mit-meta-line">off by {signed(raw - ideal)}</span>
              {run && <span className="mit-meta-line">{run.budget.toLocaleString()} shots per method</span>}
            </span>
          </div>
          <div className="mit-display">
            <span className="qrng-screen-label">Where each method lands, against the ideal value</span>
            <div className="mit-scroll" tabIndex={0} role="region" aria-label="Estimate strip, scrolls sideways"><EstimateStrip ideal={ideal} rows={stripRows} /></div>
            <span className="qrng-screen-hint" aria-live="polite">
              {run
                ? <>Raw {f3(run.raw.value)} ± {f3(run.raw.sigma)}, ZNE ({fitLabel}) {f3(zneRun.value)} ± {f3(zneRun.sigma)}, PEC {f3(pecRun.value)} ± {f3(pecRun.sigma)}. The vertical line is the ideal. A tick is where a method lands with unlimited shots. A dot with a bar is this run, ±1σ.</>
                : 'The vertical line is the ideal. A tick is where a method lands with unlimited shots. Run to add this run’s estimates, each with a ±1σ bar.'}
            </span>
          </div>
        </div>

        <div className="qrng-transport">
          <label className="qrng-shots">
            <span>Shots per method <strong>{budget.toLocaleString()}</strong></span>
            <input type="range" min={BUDGET_MIN} max={BUDGET_MAX} step={BUDGET_STEP} value={budget} aria-valuetext={`${budget.toLocaleString()} shots per method`} onChange={(e) => setBudget(Number(e.target.value))} />
          </label>
          <div className="qrng-control-btns">
            <button type="button" className="qrng-btn-primary" onClick={runAll}>
              <Dices size={16} /> Run {budget.toLocaleString()} shots per method
            </button>
            <button type="button" className="qrng-btn-ghost qrng-btn-icon" onClick={() => setRun(null)} disabled={!run} aria-label="Clear results" title="Clear results">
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
              {st.id === 'device' && <span className="qrng-rail-note">{n1 + n2} gates</span>}
              {st.id === 'zne' && <span className="qrng-rail-note">λ = {scales.join(', ')}, {fitLabel}</span>}
              {st.id === 'pec' && <span className="qrng-rail-note">γ² = {(gamma ** 2).toFixed(2)}</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          {stage === 'device' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">The circuit</span>
                <span className="qaoa-stepper">
                  <button type="button" onClick={() => changeLayers(layers - 1)} disabled={layers <= MIN_LAYERS} aria-label="Remove a layer"><Minus size={13} /></button>
                  <span aria-live="polite">{layers} layers</span>
                  <button type="button" onClick={() => changeLayers(layers + 1)} disabled={layers >= MAX_LAYERS} aria-label="Add a layer"><Plus size={13} /></button>
                </span>
              </header>
              <LayerCircuit layers={layers} />

              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Cpu size={13} /> Device</span>
                <span className="qrng-stage-note">Changing the device or the circuit clears the last run.</span>
              </header>
              <div className="qrng-source-grid">
                {DEVICE_PRESETS.map((p) => {
                  const on = ['p1', 'p2', 'readout', 't1'].every((k) => device[k] === p.device[k])
                  return (
                    <button key={p.id} type="button" className={`qrng-source${on ? ' is-on' : ''}`} onClick={() => { setDevice(p.device); setRun(null) }} aria-pressed={on}>
                      <span className="qrng-source-title">{p.label}</span>
                      <span className="qrng-source-blurb">{p.blurb}</span>
                    </button>
                  )
                })}
              </div>
              <div className="lab-sliders">
                <label className="qrng-shots">
                  <span>Error per RY gate, p₁ <strong>{pct(device.p1, 2)}</strong></span>
                  <input type="range" min="0" max="0.02" step="0.0005" value={device.p1} aria-valuetext={`${pct(device.p1, 2)} error per RY gate`} onChange={(e) => changeDevice({ p1: Number(e.target.value) })} />
                </label>
                <label className="qrng-shots">
                  <span>Error per CNOT gate, p₂ <strong>{pct(device.p2, 1)}</strong></span>
                  <input type="range" min="0" max="0.08" step="0.001" value={device.p2} aria-valuetext={`${pct(device.p2, 1)} error per CNOT`} onChange={(e) => changeDevice({ p2: Number(e.target.value) })} />
                </label>
                <label className="qrng-shots">
                  <span>Readout error r <strong>{pct(device.readout, 1)}</strong></span>
                  <input type="range" min="0" max="0.08" step="0.005" value={device.readout} aria-valuetext={`${pct(device.readout, 1)} readout error`} onChange={(e) => changeDevice({ readout: Number(e.target.value) })} />
                </label>
                <label className="qrng-shots">
                  <span>T1 decay toward |0⟩ per gate <strong>{pct(device.t1, 1)}</strong></span>
                  <input type="range" min="0" max="0.04" step="0.002" value={device.t1} aria-valuetext={`${pct(device.t1, 1)} relaxation per gate`} onChange={(e) => changeDevice({ t1: Number(e.target.value) })} />
                </label>
              </div>
              <div className="bell-angle-actions">
                <label className="bell-flip">
                  <input type="checkbox" checked={correct} onChange={(e) => setCorrect(e.target.checked)} />
                  Divide out readout error (calibration) in ZNE and PEC
                </label>
              </div>

              <table className="lab-facts">
                <tbody>
                  <tr><th>Gates</th><td>{n1} RY + {n2} CNOT</td></tr>
                  <tr><th>Ideal ⟨Z₀Z₁⟩</th><td>{ideal.toFixed(5)}</td></tr>
                  <tr><th>With gate noise only</th><td>{gatesOnly.toFixed(5)}</td></tr>
                  <tr><th>With readout too</th><td>{raw.toFixed(5)} <small>= gate noise × (1 − 2r)², and (1 − 2r)² = {rf.toFixed(4)}</small></td></tr>
                </tbody>
              </table>

              <p className="qrng-alpha-note">
                The noise model has three parts. After each gate, the qubits it touched are
                scrambled with chance p (depolarizing noise, ρ → (1 − p)ρ + p·I/d, with p₁ for RY
                and p₂ for CNOT). Then the same qubits decay a little toward |0⟩ (T1). At the end
                each bit is misread with chance r. The same model in Qiskit Aer gives the same
                numbers to 15 digits. Real devices also drift over time and have errors that are
                linked between qubits. This model has neither.
              </p>
            </section>
          )}

          {stage === 'zne' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><TrendingDown size={13} /> Noise levels to run (folds)</span>
                <span className="qaoa-layer-pick">
                  {SCALES.map((s) => (
                    <button key={s} type="button" className={`qaoa-pill${scales.includes(s) ? ' is-on' : ''}`} onClick={() => toggleScale(s)} aria-pressed={scales.includes(s)} disabled={s === 1}>
                      λ = {s}
                    </button>
                  ))}
                </span>
              </header>
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Curve to fit</span>
                <span className="qaoa-layer-pick">
                  {FIT_MODELS.map((m) => (
                    <button key={m.id} type="button" className={`qaoa-pill${model === m.id ? ' is-on' : ''}`} onClick={() => setModel(m.id)} aria-pressed={model === m.id} title={m.blurb}>
                      {m.label}
                    </button>
                  ))}
                </span>
              </header>

              <div className="mit-scroll" tabIndex={0} role="region" aria-label="Extrapolation plot, scrolls sideways">
              <ZNEPlot
                scales={scales}
                exactPts={exactPts}
                sampled={sampled}
                fit={zneRun ? zneRun.fit : fitExact}
                estimate={zneRun || (fitExact ? { value: fitExact.value, sigma: 0 } : null)}
                ideal={ideal}
              />
              </div>
              <p className="qrng-screen-hint">
                Dots with bars are this run at {run ? Math.floor(run.budget / scales.length).toLocaleString() : '·'} shots per fold. Short dashes
                are the exact values{correct ? ', readout divided out' : ''}. The curve is the {model === 'richardson' ? 'Richardson' : fitLabel.toLowerCase()} fit
                {zneRun ? ' to this run' : ' to the exact values'}, carried back to λ = 0.
              </p>

              <table className="lab-facts">
                <tbody>
                  <tr><th>Size of each folded circuit</th><td>{scales.map((s) => `λ = ${s}: ${s * (n1 + n2)} gates`).join(', ')}</td></tr>
                  <tr>
                    <th>How much each point counts</th>
                    <td>
                      {weights ? weights.map((w) => w.toFixed(3)).join(', ') : '·'}
                      <br /><small>{model === 'richardson' ? 'weights of the curve at λ = 0; they add to 1' : model === 'linear' ? 'weights of the straight line at λ = 0; they add to 1' : 'how fast the estimate moves when a point moves'}</small>
                    </td>
                  </tr>
                  <tr><th>Error bar grows by</th><td>× {Number.isFinite(amp) ? amp.toFixed(2) : '·'} <small>when every point has the same error, √Σw²</small></td></tr>
                  <tr><th>Error left with unlimited shots (bias)</th><td>{FIT_MODELS.map((m) => `${m.label} ${signed(zneBias(m.id))}`).join(', ')}</td></tr>
                  {zneRun && <tr><th>This run</th><td>{f3(zneRun.value)} ± {f3(zneRun.sigma)} <small>(raw with the same shots: ± {f3(run.raw.sigma)})</small></td></tr>}
                  {model === 'exp' && !fitExact && <tr><th>Exponential</th><td>cannot fit a point at or below zero</td></tr>}
                </tbody>
              </table>

              <p className="qrng-alpha-note">
                Folding runs the circuit U, then its reverse and U again, (λ − 1)/2 times. The
                ideal answer does not change, but the gate noise grows λ times. So the points show
                how ⟨Z₀Z₁⟩ falls as noise grows, and the fit follows them back to zero noise. More
                points and curvier fits leave less bias but make the error bar wider for the same
                shots. That trade is the price of ZNE. Folding only grows noise that happens during
                gates. Readout error is the same at every λ, so it has to be divided out separately.
              </p>
            </section>
          )}

          {stage === 'pec' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Sigma size={13} /> Signed weights (quasi-probabilities)</span>
                <span className="qrng-stage-note">To undo a gate&apos;s noise, PEC adds extra Pauli gates (I, X, Y, Z) with these weights. Some weights are negative.</span>
              </header>
              <div className="mit-bars">
                {[
                  { k: 'I', q: q1.I, g: 'after RY' },
                  { k: 'X, Y, Z', q: q1.X, g: 'after RY, each' },
                  { k: 'II', q: q2.II, g: 'after CNOT' },
                  { k: '15 others', q: q2.other, g: 'after CNOT, each' },
                ].map((b) => (
                  <div key={b.k + b.g} className="mit-bar-col">
                    <span className="mit-bar-val">{b.q >= 0 ? '+' : '−'}{Math.abs(b.q).toFixed(4)}</span>
                    <div className="mit-bar-track">
                      <div className={`mit-bar${b.q < 0 ? ' is-neg' : ''}`} style={{ height: `${Math.max(2, Math.sqrt(Math.abs(b.q) / qMax) * 100)}%` }} />
                    </div>
                    <span className="mit-bar-label">{b.k}</span>
                    <span className="mit-bar-sub">{b.g}</span>
                  </div>
                ))}
              </div>
              <p className="qrng-screen-hint">Bar heights use a square-root scale, so the small negative weights stay visible.</p>

              <table className="lab-facts">
                <tbody>
                  <tr><th>γ per RY</th><td>(2 + p₁) / (2(1 − p₁)) = {gamma1(pecModel.p1).toFixed(5)}</td></tr>
                  <tr><th>γ per CNOT</th><td>(8 + 7p₂) / (8(1 − p₂)) = {gamma2(pecModel.p2).toFixed(5)}</td></tr>
                  <tr><th>γ for the circuit</th><td>{gamma1(pecModel.p1).toFixed(4)}<sup>{n1}</sup> × {gamma2(pecModel.p2).toFixed(4)}<sup>{n2}</sup> = {gamma.toFixed(4)}</td></tr>
                  <tr><th>Extra shots needed, γ²</th><td>{(gamma ** 2).toFixed(3)} × the shots of a clean run</td></tr>
                  <tr><th>Noise PEC tries to undo</th><td>depolarizing p₁ = {pct(pecModel.p1, 2)}, p₂ = {pct(pecModel.p2, 1)}{device.t1 > 0 ? <><br /><small>it knows nothing of the {pct(device.t1, 1)} T1 decay</small></> : ''}</td></tr>
                  <tr><th>Error left with unlimited shots (bias)</th><td>{signed(pecMean - ideal)}{!correct && device.readout > 0 ? <small> (readout not divided out)</small> : ''}</td></tr>
                  {pecRun && <tr><th>This run</th><td>{f3(pecRun.value)} ± {f3(pecRun.sigma)} from {run.pec.values.length.toLocaleString()} circuits × {PEC_SHOTS_EACH} shots</td></tr>}
                </tbody>
              </table>

              <span className="qrng-screen-label">Extra shots PEC needs as the circuit grows, on this device (log scale)</span>
              <div className="mit-scroll" tabIndex={0} role="region" aria-label="PEC shot cost plot, scrolls sideways"><CostPlot model={pecModel} n2Now={n2} /></div>

              {pecRun && (
                <>
                  <span className="qrng-screen-label">The PEC estimate as more circuits are averaged</span>
                  <div className="mit-scroll" tabIndex={0} role="region" aria-label="Running PEC estimate plot, scrolls sideways"><TracePlot trace={pecRun.trace} ideal={ideal} exact={pecMean} /></div>
                </>
              )}

              <p className="qrng-alpha-note">
                After every noisy gate PEC adds one Pauli gate, picked at random with chance |q|/γ.
                It then multiplies that circuit&apos;s result by γ and by the signs of the weights
                it picked. Averaged over many circuits, this gives the ideal value exactly, as long
                as the noise model matches the device. Here the added gates have no noise of their
                own. On hardware the noise is first measured layer by layer, and any part the model
                leaves out, such as T1 decay, shows up as bias.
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

