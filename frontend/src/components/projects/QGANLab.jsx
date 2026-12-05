import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Play, Pause, RotateCcw, Compass, Wand2, ArrowLeft, ArrowRight, Check, Target, Layers, Swords,
  LineChart, Coins, FastForward,
} from 'lucide-react'
import {
  DIM, PRICES, MAX_EPOCHS, SHOT_OPTIONS, TARGETS, targetDist, paramCount, czCount, initTheta,
  generatorProbs, totalVariation, trainEpoch, sigmoid, exactLoaderCnots, QISKIT_STATEPREP_CX,
  payoffScaled, expectedPayoff, twoQubitA, twoQubitQ, scheduleFor, oracleCalls, fidelityAt, mlae,
  estimatorSweep, naiveBias,
} from '../../lib/quantum/qgan.js'
import { railKeyDown } from './labRail.js'
import { useLabTasks } from './labTasks.js'

// Interactive instrument for the qGAN project (advanced).
//
// The old lab trained on exact probabilities, which no device returns, and
// stopped at the trained distribution; its "pricing" was a classical sum over
// those exact probabilities, so the circuit was never used the way quantum
// Monte Carlo uses it. Its tip that one layer cannot fit two peaks was also
// backwards: one layer fits the bimodal target and fails the symmetric one.
//
// The bench shares lib/quantum/qgan.js with the code track (same circuit, same
// update rule, same parameter-shift gradient; the training run matches numpy
// to 1e-9 from the same start). Three modules:
//
//   1. **Generator**: target, depth, the drawn circuit, and what exact loading
//      would cost instead.
//   2. **Training**: shots per circuit evaluation, the TV curve, what the
//      training spent.
//   3. **Pricing**: the payoff loaded onto an ancilla, maximum-likelihood
//      amplitude estimation against plain sampling at equal oracle calls, and
//      CNOT error.

const STAGES = [
  { id: 'generator', label: 'Generator' },
  { id: 'training', label: 'Training' },
  { id: 'pricing', label: 'Pricing' },
]
const STRIKES = [120, 150, 180, 210]
const EPOCHS_PER_FRAME = 4
const PRICE_SHOTS = 100
const EPS_STEP = 0.005

const f3 = (v) => (Number.isFinite(v) ? v.toFixed(3) : '·')
const f2 = (v) => (Number.isFinite(v) ? v.toFixed(2) : '·')
const signed = (v, d = 2) => {
  const r = Number(v.toFixed(d))
  return r === 0 ? (0).toFixed(d) : `${r > 0 ? '+' : '−'}${Math.abs(r).toFixed(d)}`
}
const shotLabel = (s) => (s === 0 ? 'Exact' : `${s.toLocaleString()} shots`)
const pct = (v, d = 1) => `${(v * 100).toFixed(d)}%`

/* The generator circuit: RY columns, a CZ ring between them, a meter per wire. */
function GeneratorCircuit({ layers }) {
  const rowH = 30
  const y = (q) => 18 + q * rowH
  const colRY = 34
  const colCZ = 20
  const x0 = 34
  const items = []
  let x = x0
  for (let l = 0; l <= layers; l++) {
    items.push({ kind: 'ry', x: x + colRY / 2, l })
    x += colRY
    if (l < layers) {
      ;[[0, 1], [1, 2], [2, 0]].forEach(([a, b], k) => items.push({ kind: 'cz', x: x + colCZ / 2 + k * colCZ, a, b }))
      x += 3 * colCZ + 6
    }
  }
  const xM = x + 16
  const W = xM + 26
  const H = y(2) + 22
  return (
    <div className="gan-circuit" tabIndex={0} role="region" aria-label="Generator circuit, scrolls sideways">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: `${W}px` }} role="img" aria-label={`Generator: ${layers + 1} layers of RY on three qubits with a ring of CZ gates between them, then measurement`}>
        {[0, 1, 2].map((q) => (
          <g key={q}>
            <text className="gan-circuit-label" x="4" y={y(q) + 4}>q{q}</text>
            <line className="gan-circuit-wire" x1="24" y1={y(q)} x2={W - 6} y2={y(q)} />
          </g>
        ))}
        {items.map((it, i) => (it.kind === 'ry'
          ? [0, 1, 2].map((q) => (
            <g key={`${i}-${q}`} className="gan-circuit-gate">
              <rect x={it.x - 13} y={y(q) - 10} width="26" height="20" rx="4" />
              <text x={it.x} y={y(q) + 4} textAnchor="middle">RY</text>
            </g>
          ))
          : (
            <g key={i} className="gan-circuit-cz">
              <line x1={it.x} y1={y(Math.min(it.a, it.b))} x2={it.x} y2={y(Math.max(it.a, it.b))} />
              <circle cx={it.x} cy={y(it.a)} r="4" />
              <circle cx={it.x} cy={y(it.b)} r="4" />
            </g>
          )))}
        {[0, 1, 2].map((q) => (
          <g key={`m${q}`} className="gan-circuit-gate gan-circuit-meter">
            <rect x={xM - 11} y={y(q) - 10} width="22" height="20" rx="4" />
            <path d={`M ${xM - 6} ${y(q) + 5} A 6 6 0 0 1 ${xM + 6} ${y(q) + 5}`} />
          </g>
        ))}
      </svg>
    </div>
  )
}

/* Target (outlined) against generator (filled) per bin, with D(x) on its own 0 to 1 axis. */
function DistributionChart({ pr, pg, D }) {
  const W = 360
  const H = 200
  const padL = 30
  const padR = 30
  const padT = 12
  const padB = 34
  const yMax = Math.max(0.05, ...pr, ...pg) * 1.12
  const bw = (W - padL - padR) / DIM
  const y = (p) => padT + (1 - p / yMax) * (H - padT - padB)
  const yd = (d) => padT + (1 - d) * (H - padT - padB)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="gan-chart" role="img" aria-label="Target and generated probability per price bin, with the discriminator's score">
      <line className="gan-axis-line" x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} />
      <line className="gan-half" x1={padL} y1={yd(0.5)} x2={W - padR} y2={yd(0.5)} />
      <text className="gan-axis gan-axis-d" x={W - padR + 4} y={yd(0.5) + 3}>½</text>
      <text className="gan-axis gan-axis-d" x={W - padR + 4} y={yd(1) + 8}>D=1</text>
      <text className="gan-axis gan-axis-d" x={W - padR + 4} y={yd(0) - 2}>0</text>
      <text className="gan-axis" x={padL - 4} y={y(0) + 3} textAnchor="end">0</text>
      <text className="gan-axis" x={padL - 4} y={y(0.2) + 3} textAnchor="end">.2</text>
      {yMax > 0.4 && <text className="gan-axis" x={padL - 4} y={y(0.4) + 3} textAnchor="end">.4</text>}
      {pr.map((p, i) => {
        const x0 = padL + i * bw
        return (
          <g key={i}>
            <rect className="gan-bar-target" x={x0 + bw * 0.12} y={y(p)} width={bw * 0.76} height={Math.max(0, y(0) - y(p))} />
            <rect className="gan-bar-gen" x={x0 + bw * 0.3} y={y(pg[i])} width={bw * 0.4} height={Math.max(0, y(0) - y(pg[i]))} />
            <text className="gan-axis" x={x0 + bw / 2} y={H - padB + 12} textAnchor="middle">{i}</text>
            <text className="gan-axis gan-axis-price" x={x0 + bw / 2} y={H - padB + 24} textAnchor="middle">{PRICES[i]}</text>
          </g>
        )
      })}
      <polyline className="gan-disc" points={D.map((d, i) => `${(padL + (i + 0.5) * bw).toFixed(1)},${yd(d).toFixed(1)}`).join(' ')} />
      {D.map((d, i) => <circle key={i} className="gan-disc-dot" cx={padL + (i + 0.5) * bw} cy={yd(d)} r="2.6" />)}
    </svg>
  )
}

function TVChart({ hist }) {
  const W = 360
  const H = 150
  const padL = 40
  const padR = 12
  const padT = 10
  const padB = 24
  const lo = 1e-3
  const hi = 1
  const x = (i) => padL + (i / Math.max(1, MAX_EPOCHS)) * (W - padL - padR)
  const y = (v) => padT + (1 - (Math.log10(Math.max(lo, v)) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo))) * (H - padT - padB)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="gan-chart" role="img" aria-label="Total-variation distance against epoch, log scale">
      <line className="gan-axis-line" x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} />
      <line className="gan-axis-line" x1={padL} y1={padT} x2={padL} y2={H - padB} />
      {[1, 0.1, 0.01, 0.001].map((v) => (
        <g key={v}>
          <line className="gan-grid" x1={padL} y1={y(v)} x2={W - padR} y2={y(v)} />
          <text className="gan-axis" x={padL - 4} y={y(v) + 3} textAnchor="end">{v}</text>
        </g>
      ))}
      {[0, 100, 200, 300].map((e) => <text key={e} className="gan-axis" x={x(e)} y={H - padB + 13} textAnchor="middle">{e}</text>)}
      {hist.length > 1 && <polyline className="gan-tv" points={hist.map((v, i) => `${x(i + 1).toFixed(1)},${y(v).toFixed(1)}`).join(' ')} />}
      <text className="gan-axis" x={W - padR} y={H - 2} textAnchor="end">training round (epoch)</text>
    </svg>
  )
}

export default function QGANLab({ rng = Math.random }) {
  const [stage, setStage] = useState('generator')
  const [kind, setKind] = useState('lognormal')
  const [layers, setLayers] = useState(2)
  const [shots, setShots] = useState(0)
  const [running, setRunning] = useState(false)
  // The first random start, built once; Reset and every setting change draw a new one.
  const [theta0] = useState(() => initTheta(2, rng))
  const [snap, setSnap] = useState(() => ({
    pg: generatorProbs(theta0, 2), D: new Array(DIM).fill(0.5), epoch: 0, hist: [], calls: 0,
  }))
  const [strike, setStrike] = useState(150)
  const [eps, setEps] = useState(0)
  const [kmax, setKmax] = useState(5)
  const [price, setPrice] = useState(null)

  const thetaRef = useRef(theta0.slice())
  const wRef = useRef(new Array(DIM).fill(0))
  const epochRef = useRef(0)
  const histRef = useRef([])
  const callsRef = useRef(0)
  const rafRef = useRef(null)
  const runningRef = useRef(false)
  const cfgRef = useRef({ layers: 2, shots: 0, pr: targetDist('lognormal') })

  const pr = useMemo(() => targetDist(kind), [kind])

  function capture() {
    const pg = generatorProbs(thetaRef.current, cfgRef.current.layers)
    setSnap({
      pg,
      D: wRef.current.map(sigmoid),
      epoch: epochRef.current,
      hist: histRef.current.slice(),
      calls: callsRef.current,
    })
  }

  function stop() {
    runningRef.current = false
    setRunning(false)
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = null
  }

  function init(nextLayers = layers, nextKind = kind, nextShots = shots) {
    stop()
    cfgRef.current = { layers: nextLayers, shots: nextShots, pr: targetDist(nextKind) }
    thetaRef.current = initTheta(nextLayers, rng)
    wRef.current = new Array(DIM).fill(0)
    epochRef.current = 0
    histRef.current = []
    callsRef.current = 0
    setPrice(null)
    capture()
  }

  useEffect(() => () => { if (rafRef.current) cancelAnimationFrame(rafRef.current) }, [])

  function advance(epochs) {
    const { layers: L, shots: s, pr: target } = cfgRef.current
    for (let k = 0; k < epochs && epochRef.current < MAX_EPOCHS; k++) {
      callsRef.current += trainEpoch(thetaRef.current, wRef.current, target, L, { shots: s, rng })
      epochRef.current += 1
      histRef.current.push(totalVariation(target, generatorProbs(thetaRef.current, L)))
    }
    setPrice(null)
    capture()
  }

  function frame() {
    if (!runningRef.current) return
    advance(EPOCHS_PER_FRAME)
    if (epochRef.current >= MAX_EPOCHS) { stop(); return }
    rafRef.current = requestAnimationFrame(frame)
  }

  function start() {
    if (runningRef.current) return
    if (epochRef.current >= MAX_EPOCHS) init()
    // Reduced motion: no frame-by-frame playback, cut straight to the trained state.
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      advance(MAX_EPOCHS - epochRef.current)
      return
    }
    runningRef.current = true
    setRunning(true)
    rafRef.current = requestAnimationFrame(frame)
  }

  const changeKind = (k) => { setKind(k); init(layers, k, shots) }
  const changeLayers = (L) => { setLayers(L); init(L, kind, shots) }
  const changeShots = (s) => { setShots(s); init(layers, kind, s) }

  const { pg, D, epoch } = snap
  const tv = totalVariation(pr, pg)
  const done = epoch >= MAX_EPOCHS
  const dLo = Math.min(...D)
  const dHi = Math.max(...D)

  // Pricing quantities for the current generator.
  const { f, max: payMax } = payoffScaled(strike)
  const a = pg.reduce((s, v, x) => s + v * f[x], 0)
  const priceTarget = expectedPayoff(pr, strike)
  const priceGen = expectedPayoff(pg, strike)

  function runPricing(nextEps = eps, nextKmax = kmax, nextStrike = strike) {
    const { f: ff, max } = payoffScaled(nextStrike)
    const aa = pg.reduce((s, v, x) => s + v * ff[x], 0)
    const one = mlae(aa, { kmax: nextKmax, shots: PRICE_SHOTS, layers, eps: nextEps, rng })
    const rows = estimatorSweep(aa, max, { layers, eps: nextEps, shots: PRICE_SHOTS, reps: 60, rng })
    setPrice({ estimate: one.value * max, calls: one.calls, rows, eps: nextEps, kmax: nextKmax, strike: nextStrike })
  }
  const changeStrike = (k) => { setStrike(k); setPrice(null) }
  const changeEps = (v) => { setEps(v); setPrice(null) }
  const changeKmax = (k) => { setKmax(k); setPrice(null) }

  const bestRow = price ? price.rows.reduce((b, r) => (r.mlae < b.mlae ? r : b)) : null
  const row = price ? price.rows.find((r) => r.kmax === price.kmax) : null

  // ── The coach: one next action, read off the current state ──────────────
  const coach = (() => {
    if (running) {
      return { text: `Training. In each round (epoch) the discriminator, the judge, improves twice. Then the generator circuit improves once. Epoch ${epoch}, distance TV ${f3(tv)}.`, cta: { label: 'Pause', do: 'pause' } }
    }
    if (epoch === 0) {
      return {
        text: `The untrained generator is a distance TV ${f3(tv)} from the target (0 is a perfect match, 1 is no overlap). Its angles start near 0, so almost all its probability sits in bin 0. Train it against the discriminator.`,
        cta: { label: `Train ${MAX_EPOCHS} epochs`, do: 'train' },
      }
    }
    if (!done) return { text: `Paused at epoch ${epoch} of ${MAX_EPOCHS}, TV ${f3(tv)}.`, cta: { label: 'Resume training', do: 'train' } }
    if (tv > 0.05 && layers < 3) {
      return {
        text: `Training stalled at TV ${f3(tv)}.${kind === 'normal' && layers === 1 ? ' One layer of rotations and CZs cannot make this symmetric shape: there is no setting of its six angles that does, so more epochs would not help.' : ' This circuit cannot make this shape, whatever its angles.'} Add a layer.`,
        cta: { label: `Use ${layers + 1} layers`, do: 'deeper' },
        jump: 'generator',
      }
    }
    if (shots === 0) {
      return {
        text: `${tv < 0.015 ? `Converged to TV ${f3(tv)}` : `After ${MAX_EPOCHS} epochs TV is ${f3(tv)}, still swinging. In a GAN the two players chase each other, so training can circle the answer and never settle on it`}. D sits between ${f2(dLo)} and ${f2(dHi)}${dHi - dLo < 0.15 ? ', close to ½ everywhere, so it can barely tell the two apart' : ''}. Every probability here was exact, and real hardware never gives that. Train again from a limited number of shots.`,
        cta: { label: 'Retrain with 256 shots', do: 'shots' },
        jump: 'training',
      }
    }
    if (!price) {
      return {
        text: `With ${shots.toLocaleString()} shots per evaluation TV stops at ${f3(tv)}: the scatter from limited shots keeps it from settling. Now use the circuit for its real job. Load the distribution and price a call option with strike ${strike}.`,
        cta: { label: 'Price the call', do: 'price' },
        jump: 'pricing',
      }
    }
    if (price.eps === 0) {
      const last = price.rows.at(-1)
      return {
        text: `On an ideal device amplitude estimation reaches ±${f2(last.mlae)} with ${last.calls.toLocaleString()} oracle calls, where plain sampling gets ±${f2(last.sampling)}. Both estimate the generator's price, which is ${signed(priceGen - priceTarget)} from the target's. No way of estimating can remove an error in the loaded distribution. Now give the CNOT gates a realistic error.`,
        cta: { label: `Re-price at ${pct(EPS_STEP)} CNOT error`, do: 'eps' },
        jump: 'pricing',
      }
    }
    return {
      text: `At ${pct(price.eps)} CNOT error the best schedule is k up to ${bestRow.kmax === 0 ? 0 : 2 ** (bestRow.kmax - 1)}, at ±${f2(bestRow.mlae)}, against ±${f2(price.rows.at(-1).sampling)} for sampling with ${price.rows.at(-1).calls.toLocaleString()} calls. The longest circuits pick up too many errors to pay off. An estimator that ignored the noise would also be off by ${signed(naiveBias(a, layers, price.eps) * payMax)}.`,
      jump: 'pricing',
    }
  })()

  function runCoach(cta) {
    if (cta.do === 'pause') stop()
    else if (cta.do === 'train') start()
    else if (cta.do === 'deeper') { changeLayers(layers + 1); setStage('generator') }
    else if (cta.do === 'shots') { changeShots(256); setStage('training'); start() }
    else if (cta.do === 'price') { runPricing(); setStage('pricing') }
    else if (cta.do === 'eps') { setEps(EPS_STEP); runPricing(EPS_STEP); setStage('pricing') }
  }

  const stageDone = {
    generator: done && tv < 0.05,
    training: done && shots > 0,
    pricing: !!price && price.eps > 0,
  }
  const stageIdx = STAGES.findIndex((s) => s.id === stage)
  const P = paramCount(layers)

  // What the guide's lab steps wait for (the brief's "done": "lab:...").
  useLabTasks({
    trained: done,
    depth: layers !== 2,
    priced: !!price,
  })

  return (
    <div className="qrng-lab gan-lab">
      {/* ── Console ── */}
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Swords size={14} /> Training a circuit to load prices</span>
          <span className="qrng-lamps">
            <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> {layers} layer{layers > 1 ? 's' : ''}, {czCount(layers)} CZ</span>
            <span className={`qrng-lamp is-${running ? 'busy' : shots ? 'warn' : 'idle'}`} role="status"><span className="qrng-lamp-dot" /> {running ? 'Training' : shotLabel(shots)}</span>
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span>
            <strong>Goal:</strong> train a short circuit so its measurement results follow a
            target spread of prices. Then price a call option from it, and find what limits the
            accuracy of that price.
          </span>
        </p>

        <div className="qrng-screen">
          <div className="qrng-readout">
            <span className="qrng-screen-label">Distance from target (TV)</span>
            <span className="qrng-readout-value">{f3(tv)}</span>
            {/* Announced only between runs, so training does not read out every frame. */}
            <span className="sr-only" aria-live="polite">
              {!running && epoch > 0 ? `Epoch ${epoch} of ${MAX_EPOCHS}, distance to target ${f3(tv)}` : ''}
            </span>
            <span className="qrng-readout-meta">
              <span className="gan-meta-line">epoch {epoch} of {MAX_EPOCHS}</span>
              <span className="gan-meta-line">judge D from {f2(dLo)} to {f2(dHi)}</span>
              <span className="gan-meta-line">call price, strike {strike}: {f2(priceGen)} (target {f2(priceTarget)})</span>
            </span>
          </div>
          <div className="gan-display">
            <span className="qrng-screen-label">Chance of each price bin: target against generator</span>
            <div className="gan-scroll" tabIndex={0} role="region" aria-label="Price distribution chart, scrolls sideways"><DistributionChart pr={pr} pg={pg} D={D} /></div>
            <span className="qrng-screen-hint">
              Outlined bars are the target. Filled bars are what the generator makes. The dotted
              line is the discriminator&apos;s score D(x), on its own 0 to 1 scale on the right:
              above ½ it judges that bin to be real data.
            </span>
          </div>
        </div>

        <div className="qrng-transport">
          <div className="qrng-control-btns">
            <button type="button" className="qrng-btn-primary" onClick={running ? stop : start}>
              {running ? <><Pause size={16} /> Pause</> : <><Play size={16} /> {done ? 'Retrain' : 'Train'}</>}
            </button>
            <button type="button" className="qrng-btn-ghost" onClick={() => advance(10)} disabled={running || done}>
              <FastForward size={14} /> 10 epochs
            </button>
            <button type="button" className="qrng-btn-ghost qrng-btn-icon" onClick={() => init()} aria-label="New random start" title="New random start">
              <RotateCcw size={14} />
            </button>
          </div>
          <span className="gan-transport-note">{shotLabel(shots)} each time a circuit is run</span>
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
              {st.id === 'generator' && <span className="qrng-rail-note">{P} angles</span>}
              {st.id === 'training' && <span className="qrng-rail-note">{shotLabel(shots)}</span>}
              {st.id === 'pricing' && <span className="qrng-rail-note">K = {strike}</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          {stage === 'generator' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Target distribution</span>
                <span className="qrng-stage-note">Changing the target or the number of layers starts training again.</span>
              </header>
              <div className="qrng-source-grid">
                {TARGETS.map((t) => (
                  <button key={t.id} type="button" className={`qrng-source${kind === t.id ? ' is-on' : ''}`} onClick={() => changeKind(t.id)} aria-pressed={kind === t.id}>
                    <span className="qrng-source-title">{t.label}</span>
                    <span className="qrng-source-blurb">{t.blurb}</span>
                  </button>
                ))}
              </div>

              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Layers size={13} /> Layers (depth L)</span>
                <span className="qaoa-layer-pick">
                  {[1, 2, 3].map((L) => (
                    <button key={L} type="button" className={`qaoa-pill${layers === L ? ' is-on' : ''}`} onClick={() => changeLayers(L)} aria-pressed={layers === L}>
                      L = {L}
                    </button>
                  ))}
                </span>
              </header>
              <GeneratorCircuit layers={layers} />

              <table className="lab-facts">
                <tbody>
                  <tr><th>Angles to train</th><td>{P} = 3 × (L + 1)</td></tr>
                  <tr><th>Two-qubit gates</th><td>{czCount(layers)} CZ</td></tr>
                  <tr><th>Loading it exactly, with no training</th><td>{exactLoaderCnots(3)} CNOTs by uniformly controlled RY; Qiskit&apos;s StatePreparation needs {QISKIT_STATEPREP_CX[3]}</td></tr>
                  <tr><th>At 10 qubits</th><td>exact {exactLoaderCnots(10).toLocaleString()} CNOTs, this ansatz {10 * layers} CZ, if {layers} layer{layers > 1 ? 's' : ''} were enough</td></tr>
                </tbody>
              </table>

              <p className="qrng-alpha-note">
                Bin x is the three measured bits b₂b₁b₀ read as a number, with qubit q holding bit
                q, as in Qiskit. RY and CZ gates only make real amplitudes, so the circuit shapes
                probabilities and nothing else. At three qubits a qGAN saves nothing: loading the
                distribution exactly takes fewer gates than this trained circuit. The case for a
                qGAN is at many qubits, where exact loading doubles in cost with each one. It only
                holds if a short circuit can still make the target shape, and that is not
                guaranteed.
              </p>
            </section>
          )}

          {stage === 'training' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><LineChart size={13} /> Shots per circuit run</span>
                <span className="qaoa-layer-pick">
                  {SHOT_OPTIONS.map((s) => (
                    <button key={s} type="button" className={`qaoa-pill${shots === s ? ' is-on' : ''}`} onClick={() => changeShots(s)} aria-pressed={shots === s}>
                      {s === 0 ? 'Exact' : s.toLocaleString()}
                    </button>
                  ))}
                </span>
              </header>
              <div className="gan-scroll" tabIndex={0} role="region" aria-label="Training distance chart, scrolls sideways"><TVChart hist={snap.hist} /></div>

              <table className="lab-facts">
                <tbody>
                  <tr><th>Circuits per epoch</th><td>1 + 2 × {P} = {1 + 2 * P} <small>(the generator once, then twice for each angle, shifted by ±π/2)</small></td></tr>
                  <tr><th>Spent so far</th><td>{snap.calls.toLocaleString()} circuits{shots ? `, ${(snap.calls * shots).toLocaleString()} shots` : ''}</td></tr>
                  <tr><th>Discriminator D(x)</th><td>{f3(dLo)} to {f3(dHi)} <small>(½ everywhere means it cannot tell real from generated)</small></td></tr>
                  <tr><th>Distance now</th><td>TV {f3(tv)}</td></tr>
                </tbody>
              </table>

              <p className="qrng-alpha-note">
                The generator never sees the target. It only sees the judge D, and it lowers its
                loss L = −Σ p(x) log D(x) by moving probability toward bins that D calls real. To
                know which way to turn an angle θ, it runs the circuit twice, with θ moved up and
                down by π/2: the slope is ½[L(θ + π/2) − L(θ − π/2)]. This is the parameter-shift
                rule, and real hardware can do it too. With limited shots each run is only a
                histogram, so the slope is noisy and TV cannot fall below a certain level. The judge
                here keeps one number per bin, which works only because there are eight bins. A real
                qGAN uses a neural network.
              </p>
            </section>
          )}

          {stage === 'pricing' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Coins size={13} /> Strike price K</span>
                <span className="qaoa-layer-pick">
                  {STRIKES.map((k) => (
                    <button key={k} type="button" className={`qaoa-pill${strike === k ? ' is-on' : ''}`} onClick={() => changeStrike(k)} aria-pressed={strike === k}>{k}</button>
                  ))}
                </span>
              </header>
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Repeat the circuit up to (Grover power)</span>
                <span className="qaoa-layer-pick">
                  {[0, 1, 2, 3, 4, 5].map((k) => (
                    <button key={k} type="button" className={`qaoa-pill${kmax === k ? ' is-on' : ''}`} onClick={() => changeKmax(k)} aria-pressed={kmax === k}>
                      {k === 0 ? 'none' : 2 ** (k - 1)}
                    </button>
                  ))}
                </span>
              </header>
              <div className="lab-sliders">
                <label className="qrng-shots">
                  <span>Error per CNOT gate <strong>{pct(eps)}</strong></span>
                  <input type="range" min="0" max="0.01" step="0.0005" value={eps} aria-valuetext={`${pct(eps)} error per CNOT`} onChange={(e) => changeEps(Number(e.target.value))} />
                </label>
              </div>
              <div className="bell-angle-actions">
                <button type="button" className="qrng-inline-fix" onClick={() => runPricing()} disabled={running}>
                  Estimate the price with {oracleCalls(scheduleFor(kmax), PRICE_SHOTS).toLocaleString()} oracle calls
                </button>
              </div>

              <table className="lab-facts">
                <tbody>
                  <tr><th>Price from the target</th><td>{priceTarget.toFixed(4)}</td></tr>
                  <tr><th>Price from this generator</th><td>{priceGen.toFixed(4)} <small>(off by {signed(priceGen - priceTarget, 4)}, because the loading is not perfect)</small></td></tr>
                  <tr><th>On the extra (ancilla) qubit</th><td>a = E[payoff] / {payMax} = {a.toFixed(5)}</td></tr>
                  <tr><th>Two-qubit gates</th><td>A {twoQubitA(layers)}, each Grover iterate Q {twoQubitQ(layers)}</td></tr>
                  <tr><th>Longest circuit runs with no error</th><td>{pct(fidelityAt(kmax === 0 ? 0 : 2 ** (kmax - 1), layers, eps))} of the time at this CNOT error</td></tr>
                  {price && <tr><th>This estimate</th><td>{price.estimate.toFixed(3)} from {price.calls.toLocaleString()} calls <small>(typical error ±{f2(row.mlae)})</small></td></tr>}
                </tbody>
              </table>

              {price && (
                <div className="gan-scroll" tabIndex={0} role="region" aria-label="Pricing error table, scrolls sideways">
                <table className="mc-sweep gan-sweep">
                  <thead>
                    <tr><th>Grover powers used</th><th>circuit runs (oracle calls)</th><th>amplitude estimation</th><th>plain sampling</th></tr>
                  </thead>
                  <tbody>
                    {price.rows.map((r) => (
                      <tr key={r.kmax} className={r.kmax === bestRow.kmax ? 'is-best' : ''}>
                        <td>{scheduleFor(r.kmax).join(', ')}</td>
                        <td>{r.calls.toLocaleString()}</td>
                        <td>± {f3(r.mlae)}</td>
                        <td>± {f3(r.sampling)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              )}
              {price && <p className="qrng-screen-hint">Typical price error over 60 repeats of each row, {PRICE_SHOTS} shots per circuit. Plain sampling gets the same number of oracle calls. The best row is marked.</p>}

              <p className="qrng-alpha-note">
                The pricing circuit A runs the generator, then turns an extra qubit by an angle set
                by each bin&apos;s payoff. The chance that qubit reads 1 is then E[payoff] / {payMax}.
                Reading it N times gives an error that falls as 1/√N. Amplitude estimation does
                better. It repeats a Grover step Q = A S₀ A† S_χ m times, which changes that chance
                to sin²((2m + 1)θ). Fitting several values of m together gives an error that falls
                nearly as 1/N. Noise model: a circuit with g two-qubit gates runs with no error
                (1 − ε)^g of the time. Otherwise the extra qubit reads 0 or 1 at random. The fit is
                told that rate, as if it had been measured beforehand.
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
