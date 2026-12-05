import { useEffect, useRef, useState } from 'react'
import { ClipboardCopy, Compass, Download, FlaskConical, History, Play, Square, Target, TrendingUp, Wand2 } from 'lucide-react'
import { PRIMES, LEARNERS, ESTIMATORS } from '../../lib/research/provableQML.js'
import {
  AXES, TRIALS, SWEEP_REPRO, pct, shotLabel, createSweep, stepSweep, sweepProgress, samplesTo,
  configLabel, sweepCSV, notebookSummary,
} from '../../lib/research/qmlBench.js'

// Sweeps for the discrete-log learning problem: test accuracy of the three
// learners against training size, shots per kernel entry, or the group size,
// each point averaged over many random concepts and samples with a standard
// error. The claims under test are "few samples", "robust to shot noise"
// and "a generic classical learner stays at chance".

const ORDER = ['quantum', 'rbf', 'dlog']
const SHAPES = { quantum: 'circle', rbf: 'square', dlog: 'triangle' }
const OFFSET = { quantum: -4, rbf: 0, dlog: 4 }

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
  return <circle className={cls} cx={x} cy={y} r="3.8" />
}

const xText = (axis, v) => (axis === 'shots' ? shotLabel(v) : String(v))

function AccuracyChart({ points, config }) {
  const W = 420, H = 240, padL = 40, padR = 14, padT = 12, padB = 34
  const xs = config.values
  const xOf = (i) => padL + 14 + (i / Math.max(1, xs.length - 1)) * (W - padL - padR - 28)
  const yOf = (v) => padT + (1 - (v - 0.3) / 0.72) * (H - padT - padB)
  return (
    <div className="jss-scroll" tabIndex={0} role="region" aria-label="Test accuracy chart">
      <svg viewBox={`0 0 ${W} ${H}`} className="ftq-chart" role="img" aria-label="Test accuracy of three learners">
        {[0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map((g) => (
          <g key={g}>
            <line className={g === 0.5 ? 'pqk-chance-line' : 'jss-grid'} x1={padL} x2={W - padR} y1={yOf(g)} y2={yOf(g)} />
            <text className="jss-axis" x={padL - 5} y={yOf(g) + 3} textAnchor="end">{pct(g, 0)}</text>
          </g>
        ))}
        <text className="jss-axis" x={W - padR - 2} y={yOf(0.5) - 4} textAnchor="end">chance</text>
        {ORDER.map((k, si) => {
          const pts = points.map((pt) => ({ i: xs.indexOf(pt.x), v: pt[k] }))
          return (
            <g key={k} className={`ftq-series ftq-d${si}`}>
              {pts.length > 1 && <path className="ftq-line" d={`M${pts.map((q) => `${(xOf(q.i) + OFFSET[k]).toFixed(1)},${yOf(q.v.mean).toFixed(1)}`).join(' L')}`} />}
              {pts.map((q) => (
                <g key={q.i}>
                  <line className="ftq-errbar" x1={xOf(q.i) + OFFSET[k]} x2={xOf(q.i) + OFFSET[k]} y1={yOf(q.v.mean - q.v.se)} y2={yOf(q.v.mean + q.v.se)} />
                  <Marker kind={SHAPES[k]} x={xOf(q.i) + OFFSET[k]} y={yOf(q.v.mean)} hollow={k === 'dlog'} />
                  <title>{`${LEARNERS[k].label}, ${xText(config.axis, xs[q.i])}: ${pct(q.v.mean)} ± ${pct(q.v.se)}`}</title>
                </g>
              ))}
            </g>
          )
        })}
        <line className="jss-axis-line" x1={padL} x2={W - padR} y1={H - padB} y2={H - padB} />
        {xs.map((v, i) => <text key={v} className="jss-axis" x={xOf(i)} y={H - padB + 13} textAnchor="middle">{xText(config.axis, v)}</text>)}
        <text className="jss-axis" x={(padL + W - padR) / 2} y={H - 4} textAnchor="middle">{AXES[config.axis].label.toLowerCase()}</text>
      </svg>
      <p className="jss-legend">
        {ORDER.map((k) => <span key={k}><svg width="12" height="10" aria-hidden="true"><Marker kind={SHAPES[k]} x={6} y={5} hollow={k === 'dlog'} /></svg> {LEARNERS[k].label}</span>)}
      </p>
    </div>
  )
}

export default function GeneralizationLab({ budgetMs = 30 }) {
  const [axis, setAxis] = useState('train')
  const [p, setP] = useState(1031)
  const [nTrain, setNTrain] = useState(32)
  const [shots, setShots] = useState(0)
  const [estimator, setEstimator] = useState('inversion')
  const [precision, setPrecision] = useState('quick')
  const [seed, setSeed] = useState(1)
  const [points, setPoints] = useState([])
  const [runConfig, setRunConfig] = useState(null)
  const [status, setStatus] = useState('idle')
  const [progress, setProgress] = useState(0)
  const [log, setLog] = useState([])
  const [note, setNote] = useState('')
  const ref = useRef(null)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  const settings = { axis, p, nTrain, shots, estimator, precision, seed }
  function halt() { clearTimeout(timer.current); ref.current = null }
  function clearCurrent() { halt(); setPoints([]); setRunConfig(null); setStatus('idle'); setProgress(0); setNote('') }
  const change = (setter) => (v) => { setter(v); clearCurrent() }

  function finish(sweep, partial) {
    setLog((prev) => [{ id: prev.length ? prev[0].id + 1 : 1, config: sweep.config, points: [...sweep.points], partial }, ...prev].slice(0, 12))
  }
  function start(next = settings) {
    halt()
    const sweep = createSweep(next)
    ref.current = sweep
    setRunConfig(sweep.config); setPoints([]); setProgress(0); setStatus('running'); setNote('')
    const tick = () => {
      if (ref.current !== sweep) return
      stepSweep(sweep, budgetMs)
      setPoints([...sweep.points]); setProgress(sweepProgress(sweep))
      if (sweep.done) { ref.current = null; setStatus('done'); finish(sweep, false); return }
      timer.current = setTimeout(tick, 0)
    }
    timer.current = setTimeout(tick, 0)
  }
  function stop() { const s = ref.current; if (!s) return; halt(); setStatus('partial'); finish(s, true) }
  function apply(c) { setAxis(c.axis); setP(c.p); setNTrain(c.nTrain); setShots(c.shots); setEstimator(c.estimator); setPrecision(c.precision); if (c.seed !== undefined) setSeed(c.seed) }
  function runWith(patch) { const next = { ...settings, ...patch }; apply(next); start(next) }
  function restore(e) { halt(); apply(e.config); setRunConfig(e.config); setPoints(e.points); setStatus('restored'); setProgress(1) }

  const shown = runConfig || { ...settings, values: [] }
  const running = status === 'running'
  const n95 = shown.axis === 'train' ? samplesTo(points, 0.95) : null
  const last = points[points.length - 1]

  function exportCSV() { setNote(download(`dlog_${shown.axis}_seed${shown.seed}.csv`, sweepCSV(shown, points), 'text/csv') ? 'CSV downloaded.' : 'This browser blocked the download.') }
  function exportJSON() { setNote(download(`dlog_sweep_seed${shown.seed}.json`, JSON.stringify({ studio: 'Generalization lab', config: shown, points, log }, null, 2), 'application/json') ? 'JSON downloaded, with the run log.' : 'This browser blocked the download.') }
  async function copySummary() { const t = notebookSummary(shown, points); try { await navigator.clipboard.writeText(t); setNote('Summary copied. Paste it into the Notebook tab.') } catch { setNote(t) } }

  const did = (pred) => log.some((e) => !e.partial && pred(e.config))
  const coach = (() => {
    if (running) return { text: 'Running. Every point averages fresh concepts and samples; Stop keeps the finished points.' }
    if (!did((c) => c.axis === 'train')) return { text: 'Few samples is the first claim. How many training points does the quantum learner need for 95%, and does the generic classical learner ever leave chance?', cta: { label: 'Reproduce the learning curve at p = 1031', do: 'repro' } }
    if (!did((c) => c.axis === 'shots')) return { text: 'Robust is the second claim: the kernel comes from finite shots. How few shots per entry still work, and does the SWAP test need more than the inversion test?', cta: { label: 'Sweep shots, 32 training points', do: 'shots' } }
    if (!did((c) => c.axis === 'prime')) return { text: 'If the samples needed grew quickly with p, the speed-up would be empty. Sweep p at a fixed 32 training points and look at the trend.', cta: { label: 'Sweep p from 127 to 2,053', do: 'prime' } }
    return { text: 'The classical learner with a log table matches the quantum one at every setting you ran, because at these p a table is cheap. The separation is a statement about p with hundreds of digits, where neither this browser nor any classical computer can make that table.' }
  })()
  function runCoach(cta) {
    if (cta.do === 'repro') runWith(SWEEP_REPRO)
    else if (cta.do === 'shots') runWith({ ...SWEEP_REPRO, axis: 'shots', nTrain: 32, precision: 'quick' })
    else if (cta.do === 'prime') runWith({ ...SWEEP_REPRO, axis: 'prime', nTrain: 32, precision: 'quick' })
  }

  const lamp = running ? { tone: 'busy', label: `Running ${pct(progress, 0)}` }
    : status === 'partial' ? { tone: 'warn', label: 'Stopped, partial' }
      : status === 'done' ? { tone: 'ok', label: 'Sweep complete' }
        : status === 'restored' ? { tone: 'idle', label: 'Restored from log' } : { tone: 'idle', label: 'No data' }

  return (
    <div className="qrng-lab ftq-lab">
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><TrendingUp size={14} /> How much data does each learner need?</span>
          <span className="qrng-lamps">
            <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> {AXES[shown.axis].label}</span>
            <span className={`qrng-lamp is-${lamp.tone}`}><span className="qrng-lamp-dot" /> {lamp.label}</span>
            <span className="sr-only" role="status">{running ? 'Running the sweep' : lamp.label}</span>
          </span>
        </header>
        <p className="qrng-mission">
          <Target size={14} />
          <span><strong>Question:</strong> how does accuracy on unseen points change with the number of training points, the shots per kernel entry and the size of the problem, for each learner?</span>
        </p>
        <div className="qrng-screen">
          <div className="qrng-readout">
            <span className="qrng-screen-label">{shown.axis === 'train' ? 'Training points for 95%' : 'Quantum accuracy at the last point'}</span>
            <span className="qrng-readout-value">{shown.axis === 'train' ? (n95 ?? '·') : last ? pct(last.quantum.mean) : '·'}</span>
            <span className="qrng-readout-meta">
              {last ? ORDER.map((k) => <span key={k} className="mc-meta-line">{LEARNERS[k].label}: {pct(last[k].mean)} ± {pct(last[k].se)} at {xText(shown.axis, last.x)}</span>)
                : <span className="mc-meta-line">{running ? 'waiting for the first point' : 'run a sweep'}</span>}
              {last && <span className="mc-meta-line">{TRIALS[shown.precision].trials} trials a point, {last.testSize} test points each</span>}
            </span>
          </div>
          <div className="ftq-display">
            <span className="qrng-screen-label">Accuracy on unseen points (bars are 1σ over trials)</span>
            <AccuracyChart points={points} config={shown.values.length ? shown : { ...shown, values: axis === 'train' ? [4, 128] : [0, 1] }} />
            <span className="qrng-screen-hint ftq-model-line">Kernel ridge, λ 0.05 · d = (p − 1)/4 · {configLabel(shown)}</span>
          </div>
        </div>
        {running && <div className="ftq-progress" aria-hidden="true"><span style={{ transform: `scaleX(${progress})` }} /></div>}
        <div className="qrng-transport">
          <span className="ftq-transport-note">{AXES[axis].label}: {AXES[axis].note}</span>
          <div className="qrng-control-btns">
            {running
              ? <button type="button" className="qrng-btn-primary" onClick={stop}><Square size={14} /> Stop</button>
              : <button type="button" className="qrng-btn-primary" onClick={() => start()}><Play size={15} /> Run sweep</button>}
            <button type="button" className="qrng-btn-ghost" onClick={() => runWith(SWEEP_REPRO)} disabled={running}><FlaskConical size={14} /> Reproduce paper</button>
          </div>
        </div>
      </div>

      <div className="qrng-coach">
        <span className="qrng-coach-icon"><Compass size={15} /></span>
        <p className="qrng-coach-text"><span className="qrng-coach-label">Worth asking</span>{coach.text}</p>
        <div className="qrng-coach-actions">
          {coach.cta && <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={() => runCoach(coach.cta)} disabled={running}><Wand2 size={13} /> {coach.cta.label}</button>}
        </div>
      </div>

      <div className="qrng-modules">
        <div className="qrng-module">
          <section className="qrng-stage">
            <header className="qrng-stage-head">
              <span className="qrng-register-title">What to sweep</span>
              <span className="qrng-stage-note">The settings below apply to whatever is not on the chart&apos;s axis.</span>
            </header>
            <div className="ftq-sweep-grid">
              <div className="ftq-field">
                <span className="ftq-field-label">What changes along the chart</span>
                <div className="bell-gate-row" role="group" aria-label="Axis">
                  {Object.entries(AXES).map(([id, a]) => <button key={id} type="button" className={`qaoa-pill${axis === id ? ' is-on' : ''}`} aria-pressed={axis === id} onClick={() => change(setAxis)(id)}>{a.label}</button>)}
                </div>
              </div>
              {axis !== 'prime' && (
                <div className="ftq-field">
                  <span className="ftq-field-label">Size of the problem (prime p)</span>
                  <div className="bell-gate-row" role="group" aria-label="Prime p">
                    {PRIMES.map((v) => <button key={v} type="button" className={`qaoa-pill${p === v ? ' is-on' : ''}`} aria-pressed={p === v} onClick={() => change(setP)(v)}>{v}</button>)}
                  </div>
                </div>
              )}
              {axis !== 'train' && (
                <label className="ftq-field">
                  <span className="ftq-field-label">Training points {nTrain}</span>
                  <input type="range" min="4" max="128" step="4" value={nTrain} onChange={(e) => change(setNTrain)(Number(e.target.value))} aria-valuetext={`${nTrain} training points`} />
                </label>
              )}
              {axis !== 'shots' && (
                <div className="ftq-field">
                  <span className="ftq-field-label">Shots per entry</span>
                  <div className="bell-gate-row" role="group" aria-label="Shots per entry">
                    {[0, 1024, 64, 16].map((v) => <button key={v} type="button" className={`qaoa-pill${shots === v ? ' is-on' : ''}`} aria-pressed={shots === v} onClick={() => change(setShots)(v)}>{shotLabel(v)}</button>)}
                  </div>
                </div>
              )}
              <div className="ftq-field">
                <span className="ftq-field-label">How the kernel is measured</span>
                <div className="bell-gate-row" role="group" aria-label="Estimator">
                  {Object.entries(ESTIMATORS).map(([id, e]) => <button key={id} type="button" className={`qaoa-pill${estimator === id ? ' is-on' : ''}`} aria-pressed={estimator === id} onClick={() => change(setEstimator)(id)}>{e.label}</button>)}
                </div>
              </div>
              <div className="ftq-field">
                <span className="ftq-field-label">Trials per point</span>
                <div className="bell-gate-row" role="group" aria-label="Trials per point">
                  {Object.entries(TRIALS).map(([id, t]) => <button key={id} type="button" className={`qaoa-pill${precision === id ? ' is-on' : ''}`} aria-pressed={precision === id} onClick={() => change(setPrecision)(id)}>{t.label}</button>)}
                  <span className="ftq-seed"><input type="number" min="1" value={seed} aria-label="Seed" onChange={(e) => change(setSeed)(Math.max(1, Math.floor(Number(e.target.value) || 1)))} /></span>
                </div>
              </div>
            </div>

            {points.length > 0 && (
              <div className="jss-scroll" tabIndex={0} role="region" aria-label="Sweep points table">
                <table className="mc-sweep ftq-table">
                  <thead><tr><th>{AXES[shown.axis].label}</th>{ORDER.map((k) => <th key={k}>{LEARNERS[k].label}</th>)}<th>test</th></tr></thead>
                  <tbody>
                    {points.map((pt) => (
                      <tr key={pt.x}>
                        <td>{xText(shown.axis, pt.x)}</td>
                        {ORDER.map((k) => <td key={k}>{pct(pt[k].mean)}<small> ±{pct(pt[k].se)}</small></td>)}
                        <td>{pt.testSize}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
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
                {log.map((e) => (
                  <li key={e.id}>
                    <span className="ftq-log-main">
                      <strong>#{e.id}</strong> {AXES[e.config.axis].label}, {configLabel(e.config)}
                      <span className="ftq-log-result">{e.points.length ? ` quantum ${pct(e.points[e.points.length - 1].quantum.mean)} at the last point` : ' no points'}{e.partial ? ', partial' : ''}</span>
                    </span>
                    <button type="button" className="qrng-inline-fix" onClick={() => restore(e)} disabled={running}>Restore</button>
                  </li>
                ))}
              </ol>
            ) : <p className="qrng-empty">Every completed or stopped sweep is logged here with its settings.</p>}
          </section>
        </div>
      </div>
    </div>
  )
}
