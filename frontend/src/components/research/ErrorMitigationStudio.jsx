import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft, ArrowRight, Check, ClipboardCopy, Compass, Cpu, Download, FlaskConical,
  Gauge, History, Play, RotateCcw, Square, Target, Wand2,
} from 'lucide-react'
import { pecGamma, lightConeGates, KIM_GAINS } from '../../lib/research/errorMitigation.js'
import { railKeyDown } from '../projects/labRail.js'
import {
  THETAS, STEP_VALUES, QUBITS, ERRORS, LEARN, COHERENT, BUDGETS, METHODS, REPRO, PREDICTIONS,
  createSweep, stepSweep, sweepProgress, estimate, scoreSweep, configLabel, sweepCSV, notebookSummary,
} from '../../lib/research/mitigationBench.js'

// Mitigation bench. The question is whether zero-noise extrapolation and
// probabilistic error cancellation recover the exact value of a noisy
// Trotter circuit, at what cost, and what breaks them. Noise is simulated
// inside the circuit, one trajectory at a time; the exact value is a
// noiseless statevector, which is only possible because n <= 12.

const STAGES = [
  { id: 'device', label: 'Device' },
  { id: 'sweep', label: 'Sweep' },
  { id: 'results', label: 'Results' },
]
const ORDER = ['raw', 'zneLin', 'zneExp', 'pec']
const SHAPES = { raw: 'circle', zneLin: 'diamond', zneExp: 'square', pec: 'triangle' }
const OFFSET = { raw: -6, zneLin: -2, zneExp: 2, pec: 6 }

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

function Marker({ kind, x, y, hollow }) {
  const cls = `ftq-mark${hollow ? ' is-hollow' : ''}`
  if (kind === 'square') return <rect className={cls} x={x - 3.5} y={y - 3.5} width="7" height="7" />
  if (kind === 'triangle') return <path className={cls} d={`M${x} ${y - 4.5} L${x + 4.5} ${y + 3.5} L${x - 4.5} ${y + 3.5} Z`} />
  if (kind === 'diamond') return <path className={cls} d={`M${x} ${y - 4.5} L${x + 4.5} ${y} L${x} ${y + 4.5} L${x - 4.5} ${y} Z`} />
  return <circle className={cls} cx={x} cy={y} r="3.8" />
}

const xLabelOf = (axis, v) => (axis === 'theta' ? (Math.abs(v - Math.PI / 2) < 1e-9 ? 'π/2' : v.toFixed(1)) : String(v))

function MzChart({ points, config }) {
  const W = 420, H = 250, padL = 40, padR = 14, padT = 12, padB = 34
  const xs = config.values
  const x0 = xs[0], x1 = xs[xs.length - 1]
  const xOf = (v) => padL + 8 + ((v - x0) / (x1 - x0)) * (W - padL - padR - 16)
  const vals = points.flatMap((p) => ORDER.map((m) => estimate(p, m)).filter(Boolean).flatMap((e) => [e.value - e.se, e.value + e.se]))
  const lo = Math.min(-0.1, ...vals), hi = Math.max(1.05, ...vals)
  const yMin = Math.max(-0.6, Math.floor(lo * 10) / 10), yMax = Math.min(1.6, Math.ceil(hi * 10) / 10)
  const yOf = (v) => padT + (1 - (Math.min(yMax, Math.max(yMin, v)) - yMin) / (yMax - yMin)) * (H - padT - padB)
  const grid = []
  for (let g = Math.ceil(yMin * 4) / 4; g <= yMax + 1e-9; g += 0.25) grid.push(g)
  const exact = points.length > 1 ? `M${points.map((p) => `${xOf(p.x).toFixed(1)},${yOf(p.exact).toFixed(1)}`).join(' L')}` : ''
  return (
    <div className="jss-scroll" tabIndex={0} role="region" aria-label="Magnetization chart">
      <svg viewBox={`0 0 ${W} ${H}`} className="ftq-chart" role="img" aria-label="Magnetization: exact, unmitigated, ZNE and PEC">
        {grid.map((g) => (
          <g key={g}>
            <line className="jss-grid" x1={padL} x2={W - padR} y1={yOf(g)} y2={yOf(g)} />
            <text className="jss-axis" x={padL - 5} y={yOf(g) + 3} textAnchor="end">{g.toFixed(2)}</text>
          </g>
        ))}
        {exact && <path className="ftq-line" d={exact} />}
        {points.map((p) => (
          <g key={p.x}>
            {ORDER.map((m) => {
              const e = estimate(p, m)
              if (!e) return null
              const x = xOf(p.x) + OFFSET[m]
              return (
                <g key={m}>
                  <line className="ftq-errbar" x1={x} x2={x} y1={yOf(e.value - e.se)} y2={yOf(e.value + e.se)} />
                  <Marker kind={SHAPES[m]} x={x} y={yOf(e.value)} hollow={m === 'raw'} />
                </g>
              )
            })}
            <title>{`${config.axis === 'theta' ? `θh ${p.x.toFixed(2)}` : `${p.x} steps`}: exact ${p.exact.toFixed(3)}; ${ORDER.map((m) => { const e = estimate(p, m); return `${METHODS[m].label} ${e ? `${e.value.toFixed(3)} ± ${e.se.toFixed(3)}` : 'no fit'}` }).join('; ')}; PEC γ ${p.gamma.toFixed(2)}`}</title>
          </g>
        ))}
        <line className="jss-axis-line" x1={padL} x2={W - padR} y1={H - padB} y2={H - padB} />
        {xs.map((v) => <text key={v} className="jss-axis" x={xOf(v)} y={H - padB + 13} textAnchor="middle">{xLabelOf(config.axis, v)}</text>)}
        <text className="jss-axis" x={(padL + W - padR) / 2} y={H - 4} textAnchor="middle">{config.axis === 'theta' ? 'drive angle θh' : 'Trotter steps'}</text>
      </svg>
      <p className="jss-legend">
        <span><svg width="18" height="10" aria-hidden="true"><line className="ftq-line" x1="0" x2="18" y1="5" y2="5" /></svg> exact</span>
        {ORDER.map((m) => <span key={m}><svg width="12" height="10" aria-hidden="true"><Marker kind={SHAPES[m]} x={6} y={5} hollow={m === 'raw'} /></svg> {METHODS[m].label}</span>)}
      </p>
    </div>
  )
}

export default function ErrorMitigationStudio({ scale = 1, budgetMs = 30 }) {
  const [stage, setStage] = useState('device')
  const [n, setN] = useState(8)
  const [steps, setSteps] = useState(5)
  const [thetaH, setThetaH] = useState(0.6)
  const [error, setError] = useState('kim')
  const [learn, setLearn] = useState('exact')
  const [eps, setEps] = useState(0)
  const [axis, setAxis] = useState('theta')
  const [budget, setBudget] = useState('quick')
  const [seed, setSeed] = useState(1)
  const [prediction, setPrediction] = useState(null)

  const [points, setPoints] = useState([])
  const [runConfig, setRunConfig] = useState(null)
  const [status, setStatus] = useState('idle')
  const [progress, setProgress] = useState(0)
  const [log, setLog] = useState([])
  const [note, setNote] = useState('')
  const sweepRef = useRef(null)
  const timerRef = useRef(null)

  const settings = { axis, n, steps, thetaH, error, learn, eps, budget, seed }
  useEffect(() => () => clearTimeout(timerRef.current), [])

  function halt() { clearTimeout(timerRef.current); sweepRef.current = null }
  function clearCurrent() { halt(); setPoints([]); setRunConfig(null); setStatus('idle'); setProgress(0); setNote('') }
  const change = (setter) => (v) => { setter(v); clearCurrent() }

  function finish(sweep, partial) {
    setLog((prev) => [{ id: prev.length ? prev[0].id + 1 : 1, at: new Date().toISOString(), config: sweep.config, points: [...sweep.points], partial }, ...prev].slice(0, 12))
  }

  function start(next = settings) {
    halt()
    const sweep = createSweep(next, { scale })
    sweepRef.current = sweep
    setRunConfig(sweep.config)
    setPoints([])
    setProgress(0)
    setStatus('running')
    setNote('')
    const tick = () => {
      if (sweepRef.current !== sweep) return
      stepSweep(sweep, budgetMs)
      setPoints([...sweep.points])
      setProgress(sweepProgress(sweep))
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
    setAxis(next.axis); setN(next.n); setSteps(next.steps); setThetaH(next.thetaH); setError(next.error)
    setLearn(next.learn); setEps(next.eps); setBudget(next.budget)
    if (next.seed !== undefined) setSeed(next.seed)
  }
  function runWith(patch) { const next = { ...settings, ...patch }; apply(next); start(next) }
  function restore(entry) { halt(); apply(entry.config); setRunConfig(entry.config); setPoints(entry.points); setStatus('restored'); setProgress(1) }

  const shown = runConfig || { ...settings, values: axis === 'theta' ? THETAS : STEP_VALUES, p2: ERRORS[error].p2, learnScale: LEARN[learn].scale, gains: KIM_GAINS, shots: BUDGETS[budget].shots }
  const score = scoreSweep(points)
  const mitigated = ['zneLin', 'zneExp', 'pec'].filter((m) => score[m]).sort((a, b) => score[a].absErr - score[b].absErr)
  const best = mitigated[0] || null
  const running = status === 'running'
  const deepest = points.length ? points[points.length - 1] : null

  function exportCSV() {
    setNote(download(`mitigation_${shown.axis}_n${shown.n}_seed${shown.seed}.csv`, sweepCSV(shown, points), 'text/csv') ? 'CSV downloaded.' : 'This browser blocked the download.')
  }
  function exportJSON() {
    const body = { studio: 'Mitigation bench', circuit: 'Trotterized TFIM on a ring, RZZ(-pi/2) then RX(theta_h)', noise: 'sparse Pauli-Lindblad after each RZZ layer, trajectories', config: shown, points, log }
    setNote(download(`mitigation_sweep_seed${shown.seed}.json`, JSON.stringify(body, null, 2), 'application/json') ? 'JSON downloaded, with the run log.' : 'This browser blocked the download.')
  }
  async function copySummary() {
    const text = notebookSummary(shown, points)
    try { await navigator.clipboard.writeText(text); setNote('Summary copied. Paste it into the Notebook tab.') } catch { setNote(text) }
  }

  const did = (pred) => log.some((e) => !e.partial && pred(e.config))
  const coach = (() => {
    if (running) return { text: 'Running. Each point spends the same shots on every method; Stop keeps the points already finished.' }
    if (!did((c) => c.axis === 'theta' && c.steps === 5 && c.learn === 'exact' && c.eps === 0 && c.error === 'kim')) {
      return {
        text: 'Calibrate on the experiment. Kim et al. swept the drive angle after five Trotter steps, amplified the learned noise to gains 1, 1.2 and 1.6, and extrapolated. Does that recover the exact curve here?',
        cta: { label: 'Reproduce Kim et al., Fig. 3a', do: 'repro' },
      }
    }
    if (!did((c) => c.learn !== 'exact')) {
      return {
        text: 'Both methods trust a learned noise model. Learn it 20% too low and run again on 8 qubits with more shots: which method shows the error, and by how much?',
        cta: { label: 'Rerun with the model 20% low', do: 'learn' },
        jump: 'device',
      }
    }
    if (!did((c) => c.axis === 'steps' && c.error === 'high')) {
      return {
        text: 'How deep can mitigation go? Sweep Trotter steps at 2% per RZZ and watch the PEC error bars and γ² grow.',
        cta: { label: 'Sweep 1 to 10 steps at 2%', do: 'deep' },
      }
    }
    if (!did((c) => c.eps > 0)) {
      return {
        text: 'Twirling turns gate errors into Pauli errors. A coherent over-rotation that is not twirled is not in the model at all. Does mitigation still land on the exact curve?',
        cta: { label: 'Add a 0.1 rad coherent error', do: 'coherent' },
      }
    }
    return { text: `Every number here came from a ${shown.n}-qubit statevector a laptop holds easily. Kim et al.'s 127-qubit circuits were later simulated classically (Tindall et al.; Begušić and Chan). Open the Dynamics tab to see what sets the cost: the light cone, not the qubit count.` }
  })()

  function runCoach(cta) {
    if (cta.do === 'repro') runWith({ ...REPRO })
    else if (cta.do === 'learn') runWith({ ...REPRO, n: 8, learn: 'low', budget: 'deep' })
    else if (cta.do === 'deep') runWith({ ...REPRO, n: 8, axis: 'steps', error: 'high', budget: 'careful' })
    else if (cta.do === 'coherent') runWith({ ...REPRO, n: 8, eps: 0.1, budget: 'careful' })
  }

  const lamp = running ? { tone: 'busy', label: `Running ${Math.round(progress * 100)}%` }
    : status === 'partial' ? { tone: 'warn', label: 'Stopped, partial' }
      : status === 'done' ? { tone: 'ok', label: 'Sweep complete' }
        : status === 'restored' ? { tone: 'idle', label: 'Restored from log' }
          : { tone: 'idle', label: 'No data' }
  const stageDone = { device: log.some((e) => e.config.learn !== 'exact' || e.config.eps > 0), sweep: log.some((e) => e.config.axis === 'steps'), results: note !== '' }
  const stageIdx = STAGES.findIndex((s) => s.id === stage)
  const gammaNow = pecGamma(n, steps, ERRORS[error].p2, LEARN[learn].scale)

  return (
    <div className="qrng-lab ftq-lab">
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Gauge size={14} /> Can the noise be corrected?</span>
          <span className="qrng-lamps">
            <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> n = {shown.n}, {ERRORS[shown.error].label}{shown.learn !== 'exact' ? `, model ${LEARN[shown.learn].label.toLowerCase()}` : ''}{shown.eps ? `, coherent ε ${shown.eps}` : ''}</span>
            <span className={`qrng-lamp is-${lamp.tone}`}><span className="qrng-lamp-dot" /> {lamp.label}</span>
            <span className="sr-only" role="status">{running ? 'Running the sweep' : lamp.label}</span>
          </span>
        </header>

        <p className="qrng-mission">
          <Target size={14} />
          <span><strong>Question:</strong> two methods correct a noisy result after the fact: ZNE (run with more noise, then extrapolate back to none) and PEC (cancel the noise on average). Do they recover the exact value, at what cost in shots, and what breaks them?</span>
        </p>

        <div className="qrng-screen">
          <div className="qrng-readout">
            <span className="qrng-screen-label">Average error of the best method</span>
            <span className="qrng-readout-value">{best ? score[best].absErr.toFixed(3) : '·'}</span>
            <span className="qrng-readout-meta">
              {best ? ORDER.map((m) => score[m] && (
                <span key={m} className="mc-meta-line">{METHODS[m].label}: {score[m].absErr.toFixed(3)} (σ {score[m].se.toFixed(3)}), {score[m].within}/{score[m].count} within 2σ</span>
              )) : <span className="mc-meta-line">{running ? 'waiting for the first point' : 'run a sweep'}</span>}
              {deepest && <span className="mc-meta-line">PEC γ² = {(deepest.gamma ** 2).toFixed(1)} at the last point</span>}
              {prediction && (status === 'done' || status === 'partial') && <span className="mc-meta-line">your prediction: {prediction}</span>}
            </span>
          </div>
          <div className="ftq-display">
            <span className="qrng-screen-label">Magnetization Mz: exact, raw and corrected (bars are 1σ)</span>
            <MzChart points={points} config={shown} />
            <span className="qrng-screen-hint ftq-model-line">
              Ring of {shown.n}, RZZ(−π/2) · Pauli-Lindblad noise {(shown.p2 * 100).toFixed(1)}% per RZZ, trajectories · ZNE gains {KIM_GAINS.join(', ')} by amplification · model × {shown.learnScale ?? LEARN[shown.learn].scale}{shown.eps ? ` · coherent ε ${shown.eps} rad` : ''} · {BUDGETS[shown.budget].blurb} · seed {shown.seed}
            </span>
          </div>
        </div>

        {running && <div className="ftq-progress" aria-hidden="true"><span style={{ transform: `scaleX(${progress})` }} /></div>}

        <div className="qrng-transport">
          <span className="ftq-transport-note">{axis === 'theta' ? `θh 0 to π/2 at ${steps} steps` : `1 to 10 steps at θh ${thetaH.toFixed(2)}`}</span>
          <div className="qrng-control-btns">
            {running
              ? <button type="button" className="qrng-btn-primary" onClick={stop}><Square size={14} /> Stop</button>
              : <button type="button" className="qrng-btn-primary" onClick={() => start()}><Play size={15} /> Run sweep</button>}
            <button type="button" className="qrng-btn-ghost" onClick={() => runWith(REPRO)} disabled={running}><FlaskConical size={14} /> Reproduce paper</button>
            <button type="button" className="qrng-btn-ghost qrng-btn-icon" onClick={clearCurrent} disabled={!points.length || running} aria-label="Clear results" title="Clear results"><RotateCcw size={14} /></button>
          </div>
        </div>
      </div>

      <div className="qrng-coach">
        <span className="qrng-coach-icon"><Compass size={15} /></span>
        <p className="qrng-coach-text"><span className="qrng-coach-label">Worth asking</span>{coach.text}</p>
        <div className="qrng-coach-actions">
          {coach.cta && <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={() => runCoach(coach.cta)} disabled={running}><Wand2 size={13} /> {coach.cta.label}</button>}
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
              {st.id === 'device' && <span className="qrng-rail-note">n = {n}</span>}
              {st.id === 'sweep' && <span className="qrng-rail-note">{axis === 'theta' ? 'θh' : 'steps'}</span>}
              {st.id === 'results' && <span className="qrng-rail-note">{log.length} in log</span>}
            </button>
          ))}
        </nav>

        <div className="qrng-module" role="tabpanel" aria-label={STAGES[stageIdx]?.label}>
          {stage === 'device' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title"><Cpu size={13} /> Circuit and noise</span>
                <span className="qrng-stage-note">{steps} steps × {n} RZZ = {steps * n} two-qubit gates; one ⟨Z⟩ sees {lightConeGates(n, steps)} of them.</span>
              </header>
              <div className="ftq-sweep-grid">
                <div className="ftq-field">
                  <span className="ftq-field-label">Qubits on the ring</span>
                  <div className="bell-gate-row" role="group" aria-label="Qubits on the ring">
                    {QUBITS.map((q) => <button key={q} type="button" className={`qaoa-pill${n === q ? ' is-on' : ''}`} aria-pressed={n === q} onClick={() => change(setN)(q)}>{q}</button>)}
                  </div>
                </div>
                <div className="ftq-field">
                  <span className="ftq-field-label">Error per two-qubit gate (RZZ)</span>
                  <div className="bell-gate-row" role="group" aria-label="Error per RZZ">
                    {Object.entries(ERRORS).map(([id, e]) => <button key={id} type="button" className={`qaoa-pill${error === id ? ' is-on' : ''}`} aria-pressed={error === id} onClick={() => change(setError)(id)}>{e.label}</button>)}
                  </div>
                  <span className="ftq-field-note">Spread over the 15 two-qubit Paulis on the bond, after every RZZ layer.</span>
                </div>
                <div className="ftq-field">
                  <span className="ftq-field-label">Noise model PEC is given</span>
                  <div className="bell-gate-row" role="group" aria-label="Learned noise model">
                    {Object.entries(LEARN).map(([id, l]) => <button key={id} type="button" className={`qaoa-pill${learn === id ? ' is-on' : ''}`} aria-pressed={learn === id} onClick={() => change(setLearn)(id)}>{l.label}</button>)}
                  </div>
                  <span className="ftq-field-note">{LEARN[learn].blurb}</span>
                </div>
                <div className="ftq-field">
                  <span className="ftq-field-label">Steady over-rotation of each RZZ (PEC does not know about it)</span>
                  <div className="bell-gate-row" role="group" aria-label="Coherent RZZ over-rotation">
                    {COHERENT.map((v) => <button key={v} type="button" className={`qaoa-pill${eps === v ? ' is-on' : ''}`} aria-pressed={eps === v} onClick={() => change(setEps)(v)}>{v ? `${v} rad` : 'none'}</button>)}
                  </div>
                </div>
              </div>
              <p className="qrng-fault-hint">
                PEC at this setting multiplies the shots needed by γ² = {(gammaNow ** 2).toFixed(1)}. The exact value comes from a noiseless statevector of {2 ** n} amplitudes,
                which is why the bench stops at 12 qubits, and why nothing it shows is beyond classical computers.
              </p>
            </section>
          )}

          {stage === 'sweep' && (
            <section className="qrng-stage">
              <header className="qrng-stage-head">
                <span className="qrng-register-title">What to sweep</span>
                <span className="qrng-stage-note">Each method gets the same shots at every point.</span>
              </header>
              <div className="ftq-sweep-grid">
                <div className="ftq-field">
                  <span className="ftq-field-label">What changes along the chart</span>
                  <div className="bell-gate-row" role="group" aria-label="Axis">
                    <button type="button" className={`qaoa-pill${axis === 'theta' ? ' is-on' : ''}`} aria-pressed={axis === 'theta'} onClick={() => change(setAxis)('theta')}>Drive angle θh</button>
                    <button type="button" className={`qaoa-pill${axis === 'steps' ? ' is-on' : ''}`} aria-pressed={axis === 'steps'} onClick={() => change(setAxis)('steps')}>Trotter steps</button>
                  </div>
                </div>
                {axis === 'theta' ? (
                  <label className="ftq-field">
                    <span className="ftq-field-label">Time steps (Trotter steps) {steps}</span>
                    <input type="range" min="1" max="10" step="1" value={steps} onChange={(e) => change(setSteps)(Number(e.target.value))} aria-valuetext={`${steps} Trotter steps`} />
                  </label>
                ) : (
                  <label className="ftq-field">
                    <span className="ftq-field-label">Drive angle θh {thetaH.toFixed(2)}</span>
                    <input type="range" min="0" max={Math.PI / 2} step="0.05" value={thetaH} onChange={(e) => change(setThetaH)(Number(e.target.value))} aria-valuetext={`theta h ${thetaH.toFixed(2)} radians`} />
                  </label>
                )}
                <div className="ftq-field">
                  <span className="ftq-field-label">Shots per method per point</span>
                  <div className="bell-gate-row" role="group" aria-label="Shots per method per point">
                    {Object.entries(BUDGETS).map(([id, b]) => <button key={id} type="button" className={`qaoa-pill${budget === id ? ' is-on' : ''}`} aria-pressed={budget === id} onClick={() => change(setBudget)(id)} title={b.blurb}>{b.label}</button>)}
                  </div>
                  <span className="ftq-field-note">{BUDGETS[budget].blurb}, 4 shots per noise trajectory. A 12-qubit point at Careful takes a few seconds.</span>
                </div>
                <label className="ftq-field">
                  <span className="ftq-field-label">Random seed</span>
                  <span className="ftq-seed"><input type="number" min="1" value={seed} aria-label="Seed" onChange={(e) => change(setSeed)(Math.max(1, Math.floor(Number(e.target.value) || 1)))} /></span>
                </label>
              </div>
              <header className="qrng-stage-head">
                <span className="qrng-register-title">Before you run (optional)</span>
                <span className="qrng-stage-note">Which method will land closest to the exact curve? Nothing is scored.</span>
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
                <span className="qrng-stage-note">Each ± is one standard error. For ZNE it comes from refitting many simulated copies of the data.</span>
              </header>
              {points.length ? (
                <div className="jss-scroll" tabIndex={0} role="region" aria-label="Sweep points table">
                  <table className="mc-sweep ftq-table">
                    <thead><tr><th>{shown.axis === 'theta' ? 'θh' : 'steps'}</th><th>exact</th><th>raw</th><th>ZNE, straight line</th><th>ZNE, exponential</th><th>PEC</th><th>PEC shot cost γ²</th></tr></thead>
                    <tbody>
                      {points.map((p) => (
                        <tr key={p.x}>
                          <td>{xLabelOf(shown.axis, p.x)}</td>
                          <td>{p.exact.toFixed(3)}</td>
                          {ORDER.map((m) => { const e = estimate(p, m); return <td key={m}>{e ? <>{e.value.toFixed(3)}<small> ±{e.se.toFixed(3)}</small></> : 'no fit'}</td> })}
                          <td>{(p.gamma ** 2).toFixed(1)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <p className="qrng-empty">No sweep yet. Run one from the transport above.</p>}
              <ul className="ftq-list">
                <li className="ftq-muted">"No fit": an exponential cannot pass through values within 2σ of zero, so ZNE-exponential gives nothing there; Kim et al. faced the same where the signal vanishes.</li>
                <li className="ftq-muted">The same shots go to every method, so error bars compare cost directly: ZNE splits its shots over three gains, PEC pays γ² in variance.</li>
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
                    const s = scoreSweep(e.points)
                    return (
                      <li key={e.id}>
                        <span className="ftq-log-main">
                          <strong>#{e.id}</strong> {configLabel(e.config)}
                          <span className="ftq-log-result">{s.raw ? ` raw ${s.raw.absErr.toFixed(3)}, ZNE exp ${s.zneExp ? s.zneExp.absErr.toFixed(3) : 'n/a'}, PEC ${s.pec.absErr.toFixed(3)}` : ' no points'}{e.partial ? ', partial' : ''}</span>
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
