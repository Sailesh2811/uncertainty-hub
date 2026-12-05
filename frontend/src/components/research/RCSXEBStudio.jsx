import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft, ArrowRight, Check, ClipboardCopy, Compass, Cpu, Download, FlaskConical,
  Gauge, History, Play, RotateCcw, Square, Target, Wand2,
} from 'lucide-react'
import { buildCircuit, entanglingPairs } from '../../lib/research/rcsXeb.js'
import { railKeyDown } from '../projects/labRail.js'
import {
  NOISE_PRESETS, MODELS, XEB_PRECISIONS, XEB_REPRO, SHOTS_PER_TRAJECTORY, INSTANCES, pct,
  errorsFor, createXebSweep, stepXebSweep, xebProgress, ratioOf, xebCSV, xebSummary, SYCAMORE_LINE,
} from '../../lib/research/xebBench.js'

// XEB bench. The question is whether linear XEB measures fidelity. The device
// here inserts real Pauli errors into the circuit, so the true fidelity is
// known and XEB can be checked against it; the textbook global-white-noise
// model is offered too, to show why it cannot do that check. A classical
// spoofer that cuts the chain in two is scored on the same circuits.

const STAGES = [
  { id: 'device', label: 'Device' },
  { id: 'sweep', label: 'Sweep' },
  { id: 'results', label: 'Results' },
]

const PREDICTIONS = ['well below the true fidelity', 'about equal to it', 'well above it']

function download(name, text, type) {
  try {
    const url = URL.createObjectURL(new Blob([text], { type }))
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    URL.revokeObjectURL(url)
    return true
  } catch {
    return false
  }
}

function CircuitDiagram({ n, depth }) {
  const shown = Math.min(depth, 6)
  const u = 30, left = 30
  const W = left + (shown + 1) * u + 34
  const H = n * 22 + 14
  const y = (q) => 12 + (n - 1 - q) * 22 // qubit n-1 at the top, as bitstrings print
  const x = (layer) => left + 12 + layer * u
  const layers = Array.from({ length: shown }, (_, l) => l)
  return (
    <div className="jss-scroll" tabIndex={0} role="region" aria-label="Brickwork circuit">
      <svg viewBox={`0 0 ${W} ${H}`} className="rcs-circuit" role="img" aria-label={`Brickwork circuit, ${n} qubits, first ${shown} of ${depth} cycles`}>
        {Array.from({ length: n }, (_, q) => (
          <g key={q}>
            <text className="jss-axis" x={2} y={y(q) + 3}>q{q}</text>
            <line className="ftq-wire" x1={left - 4} x2={W - 4} y1={y(q)} y2={y(q)} />
          </g>
        ))}
        {layers.map((l) => (
          <g key={l}>
            {Array.from({ length: n }, (_, q) => <rect key={q} className="rcs-gate" x={x(l) - 7} y={y(q) - 7} width={14} height={14} rx={3} />)}
            {entanglingPairs(n, l).map(([a, b]) => (
              <g key={`${a}${b}`}>
                <line className="rcs-cz-line" x1={x(l) + 13} x2={x(l) + 13} y1={y(a)} y2={y(b)} />
                <circle className="rcs-cz-dot" cx={x(l) + 13} cy={y(a)} r={2.6} />
                <circle className="rcs-cz-dot" cx={x(l) + 13} cy={y(b)} r={2.6} />
              </g>
            ))}
          </g>
        ))}
        {depth > shown && <text className="jss-axis" x={x(shown) - 4} y={H / 2 + 3}>…</text>}
        {Array.from({ length: n }, (_, q) => <rect key={`f${q}`} className="rcs-gate" x={x(shown) + 8} y={y(q) - 7} width={14} height={14} rx={3} />)}
      </svg>
    </div>
  )
}

function Mark({ kind, x, y }) {
  if (kind === 'square') return <rect className="ftq-mark is-hollow" x={x - 3.5} y={y - 3.5} width="7" height="7" />
  if (kind === 'triangle') return <path className="rcs-spoof-mark" d={`M${x} ${y - 4.5} L${x + 4.5} ${y + 3.5} L${x - 4.5} ${y + 3.5} Z`} />
  return <circle className="ftq-mark" cx={x} cy={y} r="3.8" />
}

function XebChart({ points, config }) {
  const W = 420, H = 250, padL = 46, padR = 14, padT = 12, padB = 34
  const xs = config.values
  const x0 = xs[0], x1 = xs[xs.length - 1]
  const xOf = (v) => padL + ((v - x0) / Math.max(1, x1 - x0)) * (W - padL - padR)
  const vals = points.flatMap((p) => [p.xeb - p.xebErr, p.fidelity, p.predicted, p.spoof]).filter((v) => v > 0)
  const decMin = Math.min(-1, Math.max(-3, Math.floor(Math.log10(Math.min(0.1, ...vals)))))
  const floor = 10 ** decMin
  const yOf = (v) => padT + (1 - (Math.log10(Math.max(v, floor)) - decMin) / -decMin) * (H - padT - padB)
  const decades = []
  for (let k = decMin; k <= 0; k++) decades.push(k)
  const path = (key) => {
    const pts = points.filter((p) => p[key] > floor)
    return pts.length > 1 ? `M${pts.map((p) => `${xOf(p.x).toFixed(1)},${yOf(p[key]).toFixed(1)}`).join(' L')}` : ''
  }
  return (
    <div className="jss-scroll" tabIndex={0} role="region" aria-label="XEB chart">
      <svg viewBox={`0 0 ${W} ${H}`} className="ftq-chart" role="img" aria-label="XEB, true fidelity, digital model and spoofer against the swept variable">
        {decades.map((k) => (
          <g key={k}>
            <line className="jss-grid" x1={padL} x2={W - padR} y1={yOf(10 ** k)} y2={yOf(10 ** k)} />
            <text className="jss-axis" x={padL - 5} y={yOf(10 ** k) + 3} textAnchor="end">{k === 0 ? '1' : `1e${k}`}</text>
          </g>
        ))}
        {path('predicted') && <path className="ftq-expected" d={path('predicted')} fill="none" />}
        {path('xeb') && <path className="ftq-line" d={path('xeb')} />}
        {points.map((p) => (
          <g key={p.x}>
            <line className="ftq-errbar" x1={xOf(p.x) - 4} x2={xOf(p.x) - 4} y1={yOf(Math.max(p.xeb - p.xebErr, floor))} y2={yOf(p.xeb + p.xebErr)} />
            <Mark kind="circle" x={xOf(p.x) - 4} y={yOf(p.xeb)} />
            <Mark kind="square" x={xOf(p.x) + 4} y={yOf(p.fidelity)} />
            <Mark kind="triangle" x={xOf(p.x)} y={yOf(p.spoof)} />
            <title>{`${config.axis === 'depth' ? `depth ${p.x}` : `n = ${p.x}`}: XEB ${p.xeb.toFixed(3)} ± ${p.xebErr.toFixed(3)}, true fidelity ${p.fidelity.toFixed(3)}, model ${p.predicted.toFixed(3)}, spoofer ${p.spoof.toFixed(3)}`}</title>
          </g>
        ))}
        <line className="jss-axis-line" x1={padL} x2={W - padR} y1={H - padB} y2={H - padB} />
        {xs.map((v) => <text key={v} className="jss-axis" x={xOf(v)} y={H - padB + 13} textAnchor="middle">{v}</text>)}
        <text className="jss-axis" x={(padL + W - padR) / 2} y={H - 4} textAnchor="middle">{config.axis === 'depth' ? 'cycles' : 'qubits n'}</text>
      </svg>
      <p className="jss-legend">
        <span><svg width="12" height="10" aria-hidden="true"><circle className="ftq-mark" cx="6" cy="5" r="3.8" /></svg> XEB</span>
        <span><svg width="12" height="10" aria-hidden="true"><rect className="ftq-mark is-hollow" x="2.5" y="1.5" width="7" height="7" /></svg> true fidelity</span>
        <span><svg width="18" height="10" aria-hidden="true"><line className="ftq-expected" x1="0" x2="18" y1="5" y2="5" /></svg> digital model</span>
        <span><svg width="12" height="10" aria-hidden="true"><path className="rcs-spoof-mark" d="M6 1 L10 9 L2 9 Z" /></svg> cut spoofer</span>
      </p>
    </div>
  )
}

export default function RCSXEBStudio({ scale = 1, budgetMs = 30 }) {
  const [stage, setStage] = useState('device')
  const [n, setN] = useState(8)
  const [depth, setDepth] = useState(16)
  const [preset, setPreset] = useState('sycamore')
  const [custom, setCustom] = useState({ e1: 0.002, e2: 0.01, er: 0.02 })
  const [model, setModel] = useState('pauli')
  const [axis, setAxis] = useState('depth')
  const [precision, setPrecision] = useState('quick')
  const [seed, setSeed] = useState(1)
  const [circuitSeed, setCircuitSeed] = useState(1)
  const [prediction, setPrediction] = useState(null)

  const [points, setPoints] = useState([])
  const [runConfig, setRunConfig] = useState(null)
  const [status, setStatus] = useState('idle')
  const [progress, setProgress] = useState(0)
  const [log, setLog] = useState([])
  const [note, setNote] = useState('')
  const sweepRef = useRef(null)
  const timerRef = useRef(null)

  const settings = { n, depth, preset, ...custom, model, axis, precision, seed, circuitSeed }
  const errs = errorsFor(settings)
  const circuit = buildCircuit(n, depth, 1)

  useEffect(() => () => clearTimeout(timerRef.current), [])

  function halt() { clearTimeout(timerRef.current); sweepRef.current = null }
  function clearCurrent() { halt(); setPoints([]); setRunConfig(null); setStatus('idle'); setProgress(0); setNote('') }
  const change = (setter) => (v) => { setter(v); clearCurrent() }

  function finish(sweep, partial) {
    setLog((prev) => [{ id: prev.length ? prev[0].id + 1 : 1, at: new Date().toISOString(), config: sweep.config, points: [...sweep.points], partial }, ...prev].slice(0, 12))
  }

  function start(next = settings) {
    halt()
    const sweep = createXebSweep(next, { scale })
    sweepRef.current = sweep
    setRunConfig(sweep.config)
    setPoints([])
    setProgress(0)
    setStatus('running')
    setNote('')
    const tick = () => {
      if (sweepRef.current !== sweep) return
      stepXebSweep(sweep, budgetMs)
      setPoints([...sweep.points])
      setProgress(xebProgress(sweep))
      if (sweep.done) { sweepRef.current = null; setStatus('done'); finish(sweep, false); return }
      timerRef.current = setTimeout(tick, 0)
    }
    timerRef.current = setTimeout(tick, 0)
  }

  function stop() {
    const sweep = sweepRef.current
    if (!sweep) return
    halt()
    setStatus('partial')
    finish(sweep, true)
  }

  function apply(next) {
    setN(next.n); setDepth(next.depth); setPreset(next.preset); setModel(next.model)
    setAxis(next.axis); setPrecision(next.precision)
    if (next.seed !== undefined) setSeed(next.seed)
    if (next.circuitSeed !== undefined) setCircuitSeed(next.circuitSeed)
    if (next.preset === 'custom') setCustom({ e1: next.e1, e2: next.e2, er: next.er })
  }
  function runWith(patch) { const next = { ...settings, ...patch }; apply(next); start(next) }
  function restore(entry) { halt(); apply(entry.config); setRunConfig(entry.config); setPoints(entry.points); setStatus('restored'); setProgress(1) }

  const shown = runConfig || { ...settings, ...errs, values: axis === 'depth' ? [2, 24] : [4, 12] }
  const last = points[points.length - 1] || null
  const ratio = ratioOf(last)
  const running = status === 'running'
  const isSyc = shown.preset === 'sycamore'

  function exportCSV() {
    setNote(download(`xeb_${shown.axis}_${shown.model}_seed${shown.seed}.csv`, xebCSV(shown, points), 'text/csv') ? 'CSV downloaded.' : 'This browser blocked the download.')
  }
  function exportJSON() {
    const body = { studio: 'XEB bench', circuits: '1D brickwork, Haar single-qubit gates, CZ, final single-qubit layer', config: shown, points, log }
    setNote(download(`xeb_sweep_seed${shown.seed}.json`, JSON.stringify(body, null, 2), 'application/json') ? 'JSON downloaded, with the run log.' : 'This browser blocked the download.')
  }
  async function copySummary() {
    const text = xebSummary(shown, points)
    try { await navigator.clipboard.writeText(text); setNote('Summary copied. Paste it into the Notebook tab.') } catch { setNote(text) }
  }

  const did = (pred) => log.some((e) => !e.partial && pred(e.config))
  const coach = (() => {
    if (running) return { text: 'Running. Each point runs its trajectories over four random circuits; Stop keeps the points already finished.' }
    if (!did((c) => c.preset === 'sycamore' && c.model === 'pauli' && c.axis === 'depth')) {
      return {
        text: 'Calibrate first. Google reported that, at Sycamore\'s error rates, measured XEB agreed with the digital error model within 10 to 20%. Does it here, with real errors inside the circuit?',
        cta: { label: 'Reproduce the 2019 check', do: 'repro' },
      }
    }
    if (!did((c) => c.axis === 'qubits' && c.model === 'pauli')) {
      return {
        text: 'This bench knows the true fidelity, which a real experiment never does. Does XEB stay an honest measure of it as the chip grows? Predict in Sweep, then run.',
        cta: { label: 'Sweep 4 to 12 qubits at depth 16, noisier chip', do: 'qubits' },
        jump: 'sweep',
      }
    }
    if (!did((c) => c.model === 'white')) {
      return {
        text: 'Many analyses model noise as global white noise. Run the same qubit sweep under that model. What does XEB track now, and why can this model never test XEB?',
        cta: { label: 'Rerun it with global white noise', do: 'white' },
      }
    }
    const q = log.find((e) => e.config.axis === 'qubits' && e.config.model === 'pauli' && !e.partial)
    const beaten = q && q.points.find((p) => p.spoof >= 0.5 * p.xeb)
    return {
      text: beaten
        ? `In your qubit sweep the cut spoofer, which simulates two halves of ${Math.floor(beaten.n / 2)} qubits and never connects them, reaches half the device's XEB from n = ${beaten.n}. XEB rewards correlation with the ideal output, and noise lowers the bar. Open the Porter-Thomas tab to see why a line of qubits is easy to simulate anyway.`
        : 'Look at the triangles: the cut spoofer ignores every gate across the middle, yet scores. Open the Porter-Thomas tab to see why a line of qubits is easy to simulate anyway.',
    }
  })()

  function runCoach(cta) {
    if (cta.do === 'repro') runWith(XEB_REPRO)
    else if (cta.do === 'qubits') runWith({ axis: 'qubits', depth: 16, preset: 'noisy', model: 'pauli' })
    else if (cta.do === 'white') runWith({ axis: 'qubits', depth: 16, preset: 'noisy', model: 'white' })
  }

  const lamp = running ? { tone: 'busy', label: `Running ${pct(progress, 0)}` }
    : status === 'partial' ? { tone: 'warn', label: 'Stopped, partial' }
      : status === 'done' ? { tone: 'ok', label: 'Sweep complete' }
        : status === 'restored' ? { tone: 'idle', label: 'Restored from log' }
          : { tone: 'idle', label: 'No data' }
  const stageDone = { device: log.length > 0, sweep: log.some((e) => e.config.axis === 'qubits'), results: note !== '' }
  const stageIdx = STAGES.findIndex((s) => s.id === stage)

  return (
    <div className="qrng-lab ftq-lab">
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Gauge size={14} /> Does XEB measure fidelity?</span>
          <span className="qrng-lamps">
            <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> {NOISE_PRESETS[shown.preset].label}, {shown.model === 'white' ? 'white noise' : 'Pauli errors'}</span>
            <span className={`qrng-lamp is-${lamp.tone}`}><span className="qrng-lamp-dot" /> {lamp.label}</span>
            <span className="sr-only" role="status">{running ? 'Running the sweep' : lamp.label}</span>
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span><strong>Question:</strong> XEB is a score computed from a circuit&apos;s output samples. Does it equal the fidelity of a noisy random circuit, and what does a cheap classical imitation score?</span>
        </p>

        <div className="qrng-screen">
          <div className="qrng-readout">
            <span className="qrng-screen-label">XEB ÷ true fidelity</span>
            <span className="qrng-readout-value">{ratio ? ratio.value.toFixed(2) : '·'}</span>
            <span className="qrng-readout-meta">
              {last ? (
                <>
                  <span className="mc-meta-line">{ratio ? `± ${ratio.err.toFixed(2)} ` : ''}at {shown.axis === 'depth' ? `depth ${last.x}` : `n = ${last.x}`}</span>
                  <span className="mc-meta-line">XEB {last.xeb.toFixed(3)} ± {last.xebErr.toFixed(3)}</span>
                  <span className="mc-meta-line">true fidelity {last.fidelity.toFixed(3)}</span>
                  <span className="mc-meta-line">digital model {last.predicted.toFixed(3)}</span>
                  <span className="mc-meta-line">cut spoofer {last.spoof.toFixed(3)}, uniform 0</span>
                </>
              ) : <span className="mc-meta-line">{running ? 'waiting for the first point' : 'run a sweep'}</span>}
              {isSyc && <span className="mc-meta-line">Sycamore, n = 53, 20 cycles: model {pct(SYCAMORE_LINE.model, 2)}, measured {pct(SYCAMORE_LINE.measured, 3)}</span>}
              {prediction && (status === 'done' || status === 'partial') && <span className="mc-meta-line">your prediction: {prediction}</span>}
            </span>
          </div>
          <div className="ftq-display">
            <span className="qrng-screen-label">Three estimates of the fidelity (powers of ten, bars are 1σ)</span>
            <XebChart points={points} config={shown} />
            <span className="qrng-screen-hint ftq-model-line">
              {MODELS[shown.model].label} · e₁ {pct(shown.e1, 2)}, e₂ {pct(shown.e2, 2)}, readout {pct(shown.er, 2)} · {shown.axis === 'depth' ? `n = ${shown.n}` : `depth ${shown.depth}`} · {INSTANCES} circuits, {XEB_PRECISIONS[shown.precision].blurb} · seed {shown.seed}
            </span>
          </div>
        </div>

        {running && <div className="ftq-progress" aria-hidden="true"><span style={{ transform: `scaleX(${progress})` }} /></div>}

        <div className="qrng-transport">
          <span className="ftq-transport-note">{axis === 'depth' ? `Depth 2 to 24 at n = ${n}` : `n = 4 to 12 at depth ${depth}`}</span>
          <div className="qrng-control-btns">
            {running
              ? <button type="button" className="qrng-btn-primary" onClick={stop}><Square size={14} /> Stop</button>
              : <button type="button" className="qrng-btn-primary" onClick={() => start()}><Play size={15} /> Run sweep</button>}
            <button type="button" className="qrng-btn-ghost" onClick={() => runWith(XEB_REPRO)} disabled={running}><FlaskConical size={14} /> Reproduce paper</button>
            <button type="button" className="qrng-btn-ghost qrng-btn-icon" onClick={clearCurrent} disabled={!points.length || running} aria-label="Clear results" title="Clear results"><RotateCcw size={14} /></button>
          </div>
        </div>
      </div>

      <div className="qrng-coach">
        <span className="qrng-coach-icon"><Compass size={15} /></span>
        <p className="qrng-coach-text"><span className="qrng-coach-label">Worth asking</span>{coach.text}</p>
        <div className="qrng-coach-actions">
          {coach.cta && <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={() => runCoach(coach.cta)}><Wand2 size={13} /> {coach.cta.label}</button>}
          {coach.jump && coach.jump !== stage && <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => setStage(coach.jump)}>Open {STAGES.find((s) => s.id === coach.jump).label} <ArrowRight size={13} /></button>}
        </div>
      </div>

      <div className="qrng-modules">
        <nav className="qrng-rail" role="tablist" aria-label="Studio modules" onKeyDown={railKeyDown}>
          {STAGES.map((st, i) => (
            <button key={st.id} type="button" role="tab" aria-selected={stage === st.id} tabIndex={stage === st.id ? 0 : -1}
              className={`qrng-rail-step${stageDone[st.id] ? ' is-done' : ''}${stage === st.id ? ' is-active' : ''}`}
              onClick={() => setStage(st.id)}>
              <span className="qrng-rail-num">{stageDone[st.id] ? <Check size={11} aria-hidden="true" /> : i + 1}</span>
              <span className="qrng-rail-label">{st.label}</span>
              {stageDone[st.id] && <span className="sr-only"> (complete)</span>}
              {st.id === 'device' && <span className="qrng-rail-note">{NOISE_PRESETS[preset].label}</span>}
              {st.id === 'sweep' && <span className="qrng-rail-note">{axis === 'depth' ? 'depth' : 'qubits'}</span>}
              {st.id === 'results' && <span className="qrng-rail-note">{log.length} in log</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES[stageIdx]?.label}>
          {stage === 'device' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Cpu size={13} /> Error rates</span>
                <span className="qrng-stage-note">{NOISE_PRESETS[preset].blurb}</span>
              </header>
              <div className="bell-gate-row">
                {Object.entries(NOISE_PRESETS).map(([id, p]) => (
                  <button key={id} type="button" className={`qaoa-pill${preset === id ? ' is-on' : ''}`} onClick={() => change(setPreset)(id)} aria-pressed={preset === id}>{p.label}</button>
                ))}
              </div>
              {preset === 'custom' && (
                <div className="ftq-sweep-grid">
                  {[['e1', 'Single-qubit gate', 0.02, 0.0005], ['e2', 'CZ', 0.05, 0.001], ['er', 'Readout', 0.08, 0.002]].map(([k, label, max, step]) => (
                    <label key={k} className="ftq-field">
                      <span className="ftq-field-label">{label} error {pct(custom[k], 2)}</span>
                      <input type="range" min="0" max={max} step={step} value={custom[k]} onChange={(e) => change(setCustom)({ ...custom, [k]: Number(e.target.value) })} aria-valuetext={`${pct(custom[k], 2)} ${label} error`} />
                    </label>
                  ))}
                </div>
              )}

              <header className="qrng-stage-head">
                <span className="qrng-register-title">Noise model</span>
                <span className="qrng-stage-note">The same error rates, applied in two different ways.</span>
              </header>
              <div className="qrng-source-grid">
                {Object.entries(MODELS).map(([id, m]) => (
                  <button key={id} type="button" className={`qrng-source${model === id ? ' is-on' : ''}`} onClick={() => change(setModel)(id)} aria-pressed={model === id}>
                    <span className="qrng-source-title">{m.label}</span>
                    <span className="qrng-source-blurb">{m.blurb}</span>
                  </button>
                ))}
              </div>

              <header className="qrng-stage-head">
                <span className="qrng-register-title">The circuit</span>
                <span className="qrng-stage-note">{n} qubits on a line, {depth} cycles: {circuit.oneQ} single-qubit gates, {circuit.twoQ} CZs, then measurement.</span>
              </header>
              <CircuitDiagram n={n} depth={depth} />
              <p className="qrng-fault-hint">
                Each box is a Haar-random single-qubit gate; each pair of dots a CZ, alternating between even and odd pairs. A final
                layer of single-qubit gates comes before measurement, as in Sycamore, which used a 2D grid of 53 qubits and
                different two-qubit gates. Bitstrings print qubit {n - 1} first. The digital model for this circuit at these rates
                is {pct((1 - errs.e1) ** circuit.oneQ * (1 - errs.e2) ** circuit.twoQ * (1 - errs.er) ** n, 1)}.
              </p>
            </section>
          )}

          {stage === 'sweep' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">What to sweep</span>
                <span className="qrng-stage-note">With one seed, every setting sees the same random errors.</span>
              </header>
              <div className="ftq-sweep-grid">
                <div className="ftq-field">
                  <span className="ftq-field-label">What changes along the chart</span>
                  <div className="bell-gate-row" role="group" aria-label="Axis">
                    <button type="button" className={`qaoa-pill${axis === 'depth' ? ' is-on' : ''}`} onClick={() => change(setAxis)('depth')} aria-pressed={axis === 'depth'}>Depth 2 to 24</button>
                    <button type="button" className={`qaoa-pill${axis === 'qubits' ? ' is-on' : ''}`} onClick={() => change(setAxis)('qubits')} aria-pressed={axis === 'qubits'}>Qubits 4 to 12</button>
                  </div>
                </div>
                {axis === 'depth' ? (
                  <div className="ftq-field">
                    <span className="ftq-field-label">Qubits n</span>
                    <div className="bell-gate-row" role="group" aria-label="Qubits n">
                      {[4, 6, 8, 10, 12].map((q) => <button key={q} type="button" className={`qaoa-pill${n === q ? ' is-on' : ''}`} onClick={() => change(setN)(q)} aria-pressed={n === q}>{q}</button>)}
                    </div>
                  </div>
                ) : (
                  <label className="ftq-field">
                    <span className="ftq-field-label">Depth {depth} cycles</span>
                    <input type="range" min="2" max="24" step="2" value={depth} onChange={(e) => change(setDepth)(Number(e.target.value))} aria-valuetext={`depth ${depth} cycles`} />
                  </label>
                )}
                <div className="ftq-field">
                  <span className="ftq-field-label">Precision per point</span>
                  <div className="bell-gate-row" role="group" aria-label="Precision per point">
                    {Object.entries(XEB_PRECISIONS).map(([id, pr]) => <button key={id} type="button" className={`qaoa-pill${precision === id ? ' is-on' : ''}`} onClick={() => change(setPrecision)(id)} aria-pressed={precision === id} title={pr.blurb}>{pr.label}</button>)}
                  </div>
                  <span className="ftq-field-note">{XEB_PRECISIONS[precision].blurb}, over {INSTANCES} circuits. A 12-qubit point takes a few seconds.</span>
                </div>
                <label className="ftq-field">
                  <span className="ftq-field-label">Random seeds: for errors, for circuits</span>
                  <span className="ftq-seed">
                    <input type="number" min="1" value={seed} aria-label="Error seed" onChange={(e) => change(setSeed)(Math.max(1, Math.floor(Number(e.target.value) || 1)))} />
                    <input type="number" min="1" value={circuitSeed} aria-label="Circuit seed" onChange={(e) => change(setCircuitSeed)(Math.max(1, Math.floor(Number(e.target.value) || 1)))} />
                  </span>
                </label>
              </div>
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Before you run (optional)</span>
                <span className="qrng-stage-note">At 12 qubits, will XEB read… Nothing is scored.</span>
              </header>
              <div className="bell-gate-row">
                {PREDICTIONS.map((o) => <button key={o} type="button" className={`qaoa-pill${prediction === o ? ' is-on' : ''}`} onClick={() => setPrediction(prediction === o ? null : o)} aria-pressed={prediction === o}>{o}</button>)}
              </div>
            </section>
          )}

          {stage === 'results' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Gauge size={13} /> Points</span>
                <span className="qrng-stage-note">Each noisy run of the circuit gives {SHOTS_PER_TRAJECTORY} shots. Error bars are over the noisy runs.</span>
              </header>
              {points.length ? (
                <div className="jss-scroll" tabIndex={0} role="region" aria-label="Sweep points table">
                  <table className="mc-sweep ftq-table">
                    <thead><tr><th>{shown.axis === 'depth' ? 'depth' : 'n'}</th><th>XEB</th><th>true fidelity F</th><th>error-rate model</th><th>XEB ÷ F</th><th>classical spoofer</th></tr></thead>
                    <tbody>
                      {points.map((p) => {
                        const r = ratioOf(p)
                        return (
                          <tr key={p.x}>
                            <td>{p.x}</td>
                            <td>{p.xeb.toFixed(3)}<small> ±{p.xebErr.toFixed(3)}</small></td>
                            <td>{p.fidelity.toFixed(3)}<small> ±{p.fidelityErr.toFixed(3)}</small></td>
                            <td>{p.predicted.toFixed(3)}</td>
                            <td>{r ? `${r.value.toFixed(2)} ±${r.err.toFixed(2)}` : '·'}</td>
                            <td>{p.spoof.toFixed(3)}<small> ±{p.spoofErr.toFixed(3)}</small></td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              ) : <p className="qrng-empty">No sweep yet. Run one from the transport above.</p>}
              <ul className="ftq-list">
                <li className="ftq-muted">True F is the mean overlap of each noisy trajectory with the ideal state, times the chance no bit flips at readout. A real experiment cannot measure it; this bench can, which is the point.</li>
                <li className="ftq-muted">The spoofer drops every CZ across the middle of the chain and is scored exactly, so its error is the spread over the {INSTANCES} circuits.</li>
              </ul>
              <div className="qrng-control-btns ftq-export">
                <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={exportCSV} disabled={!points.length}><Download size={13} /> CSV</button>
                <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={exportJSON} disabled={!points.length}><Download size={13} /> JSON</button>
                <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={copySummary} disabled={!points.length}><ClipboardCopy size={13} /> Copy for notebook</button>
              </div>
              <p className={note ? 'ftq-note' : 'sr-only'} role="status">{note}</p>
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><History size={13} /> Run log</span>
                <span className="qrng-stage-note">Kept until you leave the page.</span>
              </header>
              {log.length ? (
                <ol className="ftq-log">
                  {log.map((e) => {
                    const lp = e.points[e.points.length - 1]
                    const r = ratioOf(lp)
                    return (
                      <li key={e.id}>
                        <span className="ftq-log-main">
                          <strong>#{e.id}</strong> {NOISE_PRESETS[e.config.preset].label}, {e.config.model === 'white' ? 'white noise' : 'Pauli errors'}, {e.config.axis === 'depth' ? `n = ${e.config.n}, depth 2 to 24` : `depth ${e.config.depth}, n = 4 to 12`}, {XEB_PRECISIONS[e.config.precision].label.toLowerCase()}, seed {e.config.seed}
                          <span className="ftq-log-result">{r ? ` XEB/F at the end ${r.value.toFixed(2)} ± ${r.err.toFixed(2)}` : ' no points'}{e.partial ? ', partial' : ''}</span>
                        </span>
                        <button type="button" className="qrng-inline-fix" onClick={() => restore(e)} disabled={running}>Restore</button>
                      </li>
                    )
                  })}
                </ol>
              ) : <p className="qrng-empty">Every completed or stopped sweep is logged here with its settings.</p>}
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
