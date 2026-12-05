import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ClipboardCopy, Compass, Download, FlaskConical, Gauge, Play, Square, Target, Timer, Wand2 } from 'lucide-react'
import {
  ANHARM_PRESETS, anharmRad, GATE_TIMES, RB_LENGTHS, createTradeoff, stepTradeoff, optimumOf,
  rbPulse, createRB, stepRB, rbProgress, summariseRB,
} from '../../lib/research/pulseControl.js'
import { PULSES, T1_VALUES, T2_RATIO, SEQUENCES, REPRO, fmt, pauliProb, tradeoffCSV, rbCSV, rbSummaryText } from '../../lib/research/pulseBench.js'
import { railKeyDown } from '../projects/labRail.js'

// Two measurements of the same pulses. The trade-off: total error against
// gate time, the simulated coherent error of each pulse plus first-order
// decoherence, which is U-shaped. Randomized benchmarking: random Clifford
// sequences built from the simulated X90 pulse, run on the qutrit density
// matrix, fitted for the error per Clifford, so the number a lab would quote
// is measured rather than assumed.

const STAGES = [{ id: 'tradeoff', label: 'Gate time' }, { id: 'rb', label: 'Benchmarking' }]
const KINDS = ['gaussian', 'drag', 'calibrated']
const KEYS = { gaussian: 'gaussian', drag: 'drag', calibrated: 'calibrated' }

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

function TradeoffChart({ rows }) {
  const W = 420, H = 230, padL = 42, padR = 12, padT = 10, padB = 30
  const x0 = Math.log(GATE_TIMES[0]), x1 = Math.log(GATE_TIMES[GATE_TIMES.length - 1])
  const xOf = (t) => padL + ((Math.log(t) - x0) / (x1 - x0)) * (W - padL - padR)
  const yOf = (v) => padT + (1 - (Math.log10(Math.max(v, 1e-6)) + 6) / 5) * (H - padT - padB)
  const line = (f) => (rows.length > 1 ? `M${rows.map((r) => `${xOf(r.tg).toFixed(1)},${yOf(f(r)).toFixed(1)}`).join(' L')}` : '')
  const series = [
    ...KINDS.map((k) => ({ label: `${PULSES[k].label}, total`, cls: `pulse-${k}-line`, f: (r) => r[KEYS[k]] + r.decoherence })),
    { label: 'decoherence alone', cls: 'pulse-decoh-line', f: (r) => r.decoherence },
  ]
  return (
    <div className="jss-scroll" tabIndex={0} role="region" aria-label="Gate time trade-off chart">
      <svg viewBox={`0 0 ${W} ${H}`} className="ftq-chart" role="img" aria-label="Total error against gate time for three pulses">
        {[-6, -5, -4, -3, -2, -1].map((k) => (
          <g key={k}>
            <line className="jss-grid" x1={padL} x2={W - padR} y1={yOf(10 ** k)} y2={yOf(10 ** k)} />
            <text className="jss-axis" x={padL - 5} y={yOf(10 ** k) + 3} textAnchor="end">1e{k}</text>
          </g>
        ))}
        {series.map((s) => <path key={s.label} className={s.cls} fill="none" d={line(s.f)} />)}
        {rows.map((r) => KINDS.map((k) => <circle key={`${r.tg}${k}`} className={`pulse-dot pulse-${k}-line`} cx={xOf(r.tg)} cy={yOf(r[KEYS[k]] + r.decoherence)} r="2.6"><title>{`${PULSES[k].label}, ${r.tg} ns: coherent ${fmt(r[KEYS[k]])}, decoherence ${fmt(r.decoherence)}`}</title></circle>))}
        <line className="jss-axis-line" x1={padL} x2={W - padR} y1={H - padB} y2={H - padB} />
        {GATE_TIMES.filter((_, i) => i % 2 === 0).map((t) => <text key={t} className="jss-axis" x={xOf(t)} y={H - padB + 12} textAnchor="middle">{t}</text>)}
        <text className="jss-axis" x={(padL + W - padR) / 2} y={H - 3} textAnchor="middle">π-pulse gate time (ns), log scale</text>
      </svg>
      <p className="jss-legend">
        {series.map((s) => <span key={s.label}><svg width="18" height="10" aria-hidden="true"><line className={s.cls} x1="0" x2="18" y1="5" y2="5" /></svg> {s.label}</span>)}
      </p>
    </div>
  )
}

function RBChart({ summary }) {
  const W = 420, H = 220, padL = 40, padR = 12, padT = 10, padB = 30
  const m0 = Math.log2(RB_LENGTHS[0]), m1 = Math.log2(RB_LENGTHS[RB_LENGTHS.length - 1])
  const xOf = (m) => padL + 6 + ((Math.log2(m) - m0) / (m1 - m0)) * (W - padL - padR - 12)
  const lo = Math.min(0.4, ...summary.points.map((x) => x.survival - x.se))
  const yOf = (v) => padT + (1 - (v - lo) / (1.02 - lo)) * (H - padT - padB)
  const fit = summary.fit
  const curve = fit ? Array.from({ length: 60 }, (_, i) => 2 ** (m0 + ((m1 - m0) * i) / 59)) : []
  return (
    <div className="jss-scroll" tabIndex={0} role="region" aria-label="Survival chart">
      <svg viewBox={`0 0 ${W} ${H}`} className="ftq-chart" role="img" aria-label="Survival probability against sequence length">
        {[0.5, 0.75, 1].filter((g) => g >= lo).map((g) => (
          <g key={g}>
            <line className="jss-grid" x1={padL} x2={W - padR} y1={yOf(g)} y2={yOf(g)} />
            <text className="jss-axis" x={padL - 5} y={yOf(g) + 3} textAnchor="end">{g.toFixed(2)}</text>
          </g>
        ))}
        {fit && <path className="ftq-line" d={`M${curve.map((m) => `${xOf(m).toFixed(1)},${yOf(fit.A * fit.p ** m + fit.B).toFixed(1)}`).join(' L')}`} />}
        {summary.points.map((x) => (
          <g key={x.m}>
            <line className="ftq-errbar" x1={xOf(x.m)} x2={xOf(x.m)} y1={yOf(x.survival - x.se)} y2={yOf(x.survival + x.se)} />
            <circle className="ftq-mark" cx={xOf(x.m)} cy={yOf(x.survival)} r="3.4" />
            <title>{`m = ${x.m}: survival ${x.survival.toFixed(4)} ± ${x.se.toFixed(4)}, leaked ${fmt(x.leak)}`}</title>
          </g>
        ))}
        <line className="jss-axis-line" x1={padL} x2={W - padR} y1={H - padB} y2={H - padB} />
        {RB_LENGTHS.map((m) => <text key={m} className="jss-axis" x={xOf(m)} y={H - padB + 12} textAnchor="middle">{m}</text>)}
        <text className="jss-axis" x={(padL + W - padR) / 2} y={H - 3} textAnchor="middle">Cliffords m (log scale)</text>
      </svg>
    </div>
  )
}

export default function LeakageBenchmarkLab({ budgetMs = 30, sequencesOverride }) {
  const [stage, setStage] = useState('tradeoff')
  const [mhz, setMhz] = useState(-270)
  const [t1us, setT1us] = useState(60)
  const [tg, setTg] = useState(20)
  const [kind, setKind] = useState('drag')
  const [precision, setPrecision] = useState('quick')
  const [seed, setSeed] = useState(1)
  const [rows, setRows] = useState([])
  const [trStatus, setTrStatus] = useState('idle')
  const [rb, setRb] = useState(null)
  const [rbStatus, setRbStatus] = useState('idle')
  const [note, setNote] = useState('')
  const job = useRef(null)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  function halt() { clearTimeout(timer.current); job.current = null }
  function resetAll() { halt(); setRows([]); setTrStatus('idle'); setRb(null); setRbStatus('idle'); setNote('') }
  const change = (setter) => (v) => { setter(v); resetAll() }

  function runTradeoff(over = {}) {
    halt()
    const m = over.mhz ?? mhz, t1 = over.t1us ?? t1us
    const tr = createTradeoff({ delta: anharmRad(m), t1ns: t1 * 1000, t2ns: t1 * 1000 * T2_RATIO })
    job.current = tr
    setRows([]); setTrStatus('running'); setNote('')
    const tick = () => {
      if (job.current !== tr) return
      stepTradeoff(tr, budgetMs)
      setRows([...tr.rows])
      if (tr.done) { job.current = null; setTrStatus('done'); return }
      timer.current = setTimeout(tick, 0)
    }
    timer.current = setTimeout(tick, 0)
  }

  function runRB(over = {}) {
    halt()
    const m = over.mhz ?? mhz, g = over.tg ?? tg, k = over.kind ?? kind, t1 = over.t1us ?? t1us
    const pulse = rbPulse({ delta: anharmRad(m), tg: g, kind: k })
    const q = pauliProb(g, t1)
    const sequences = sequencesOverride ?? SEQUENCES[precision].n
    const r = createRB({ pulse: pulse.U, q, sequences, seed })
    const config = { kind: k, mhz: m, tg: g, t1us: t1, q, sequences, seed, predicted: 2 * pulse.error + (4 * q) / 3, pulseError: pulse.error, pulseLeak: pulse.leakage }
    job.current = r
    setRbStatus('running'); setNote('')
    setRb({ config, progress: 0, summary: null })
    const tick = () => {
      if (job.current !== r) return
      stepRB(r, budgetMs)
      setRb({ config, progress: rbProgress(r), summary: summariseRB(r, 60) })
      if (r.done) { job.current = null; setRbStatus('done'); return }
      timer.current = setTimeout(tick, 0)
    }
    timer.current = setTimeout(tick, 0)
  }
  function stop() { halt(); if (trStatus === 'running') setTrStatus('partial'); if (rbStatus === 'running') setRbStatus('partial') }

  const running = trStatus === 'running' || rbStatus === 'running'
  const opt = rows.length ? Object.fromEntries(KINDS.map((k) => [k, optimumOf(rows, KEYS[k])])) : null
  const s = rb?.summary
  const fit = s?.fit

  const coach = (() => {
    if (running) return { text: 'Running in chunks; Stop keeps what has finished.' }
    if (trStatus !== 'done') return { text: 'Short pulses leak, long pulses decohere. Where is the best gate time for each pulse shape, with T1 = 60 µs?', cta: { label: 'Run the gate-time sweep', do: 'tradeoff' } }
    if (rbStatus !== 'done') return { text: 'A lab never sees the gate error directly; it fits a randomized-benchmarking decay. Does RB on the simulated DRAG pulse give back twice its gate error plus decoherence?', cta: { label: `Benchmark DRAG at ${REPRO.tg} ns`, do: 'rb' }, jump: 'rb' }
    if (rb.config.tg > 8) return { text: 'At 20 ns decoherence dominates and RB agrees with the prediction. At 8 ns a Gaussian leaks: does RB still measure the error, and where does the survival curve settle?', cta: { label: 'Benchmark a Gaussian at 8 ns', do: 'leaky' } }
    return { text: fit && fit.B < 0.45 ? `The survival settles near ${fit.B.toFixed(2)}, below 1/2: leaked population never comes back to be measured as 0 or 1, so the decay is not the textbook one and the fitted error per Clifford is not the gate error. Wood and Gambetta separate leakage from the rest with a modified RB.` : 'Compare the fitted error per Clifford with the prediction under the chart. Leakage changes the asymptote, not only the rate.' }
  })()
  function runCoach(cta) {
    if (cta.do === 'tradeoff') { setStage('tradeoff'); runTradeoff() }
    else if (cta.do === 'rb') { setStage('rb'); setTg(REPRO.tg); setKind('drag'); runRB({ tg: REPRO.tg, kind: 'drag' }) }
    else if (cta.do === 'leaky') { setStage('rb'); setTg(8); setKind('gaussian'); runRB({ tg: 8, kind: 'gaussian' }) }
  }

  function exportCSV() {
    const ok = stage === 'tradeoff'
      ? download(`drag_tradeoff_${mhz}MHz_T1_${t1us}us.csv`, tradeoffCSV({ mhz, t1us }, rows), 'text/csv')
      : download(`drag_rb_${rb.config.kind}_${rb.config.tg}ns_seed${rb.config.seed}.csv`, rbCSV(rb.config, s), 'text/csv')
    setNote(ok ? 'CSV downloaded.' : 'This browser blocked the download.')
  }
  async function copySummary() {
    const text = rbSummaryText(rb.config, s, rb.config.predicted)
    try { await navigator.clipboard.writeText(text); setNote('Summary copied. Paste it into the Notebook tab.') } catch { setNote(text) }
  }

  const lamp = running ? { tone: 'busy', label: stage === 'rb' && rb ? `Benchmarking ${Math.round(rb.progress * 100)}%` : `Sweeping ${rows.length} of ${GATE_TIMES.length}` }
    : (stage === 'rb' ? rbStatus : trStatus) === 'done' ? { tone: 'ok', label: stage === 'rb' ? 'Benchmark complete' : 'Sweep complete' }
      : (stage === 'rb' ? rbStatus : trStatus) === 'partial' ? { tone: 'warn', label: 'Stopped, partial' } : { tone: 'idle', label: 'No data' }

  return (
    <div className="qrng-lab ftq-lab">
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Gauge size={14} /> How fast can the gate go?</span>
          <span className="qrng-lamps">
            <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> Δ/2π {mhz} MHz, T1 {t1us} µs</span>
            <span className={`qrng-lamp is-${lamp.tone}`}><span className="qrng-lamp-dot" /> {lamp.label}</span>
            <span className="sr-only" role="status">{running ? (stage === 'rb' ? 'Benchmarking' : 'Sweeping gate times') : lamp.label}</span>
          </span>
        </header>
        <p className="qrng-mission">
          <Target size={14} />
          <span><strong>Question:</strong> a short gate leaks into the third level and a long gate loses coherence. Which gate time gives the least total error for each pulse shape, and does randomized benchmarking (running random gate sequences) measure that error when the gate leaks?</span>
        </p>
        <div className="qrng-screen">
          {stage === 'tradeoff' ? (
            <>
              <div className="qrng-readout">
                <span className="qrng-screen-label">Best gate time, calibrated DRAG</span>
                <span className="qrng-readout-value">{opt && trStatus === 'done' ? `${opt.calibrated.tg} ns` : '·'}</span>
                <span className="qrng-readout-meta">
                  {opt ? KINDS.map((k) => <span key={k} className="mc-meta-line">{PULSES[k].label}: {fmt(opt[k].total)} at {opt[k].tg} ns{trStatus !== 'done' ? ' so far' : ''}</span>)
                    : <span className="mc-meta-line">{running ? 'simulating' : 'run the sweep'}</span>}
                </span>
              </div>
              <div className="ftq-display">
                <span className="qrng-screen-label">Total error of one π pulse at each gate time (powers of ten)</span>
                <TradeoffChart rows={rows} />
                <span className="qrng-screen-hint ftq-model-line">Coherent error simulated (qutrit, RWA) · decoherence t/(6T1) + t/(3T2), T2 = {T2_RATIO} T1 · added, first order</span>
              </div>
            </>
          ) : (
            <>
              <div className="qrng-readout">
                <span className="qrng-screen-label">Error per gate from the fit (per Clifford)</span>
                <span className="qrng-readout-value">{fit ? fmt(fit.epc) : '·'}</span>
                <span className="qrng-readout-meta">
                  {fit && <span className="mc-meta-line">± {fmt(fit.epcSe)} (bootstrap), asymptote B = {fit.B.toFixed(3)}</span>}
                  {rb && <span className="mc-meta-line">predicted 2 × X90 error + decoherence: {fmt(rb.config.predicted)}</span>}
                  {rb && <span className="mc-meta-line">X90 error {fmt(rb.config.pulseError)}, leakage {fmt(rb.config.pulseLeak)} per pulse</span>}
                  {s && s.points.length > 1 && <span className="mc-meta-line">leaked population grows {fmt(s.leakPerClifford)} per Clifford</span>}
                  {!rb && <span className="mc-meta-line">run a benchmark</span>}
                </span>
              </div>
              <div className="ftq-display">
                <span className="qrng-screen-label">Chance of returning to |0⟩ after m gates (mean ± 1σ, with the fit A p^m + B)</span>
                {s ? <RBChart summary={s} /> : <p className="qrng-empty">No sequences yet.</p>}
                <span className="qrng-screen-hint ftq-model-line">{rb ? `${PULSES[rb.config.kind].label} X90, ${rb.config.tg} ns · Clifford = Z X90 Z X90 Z · qutrit density matrix · Pauli ${rb.config.q.toExponential(1)} per pulse · ${rb.config.sequences} sequences · seed ${rb.config.seed}` : 'Clifford = Z X90 Z X90 Z, virtual Z free'}</span>
              </div>
            </>
          )}
        </div>
        <div className="qrng-transport">
          <span className="ftq-transport-note">{stage === 'tradeoff' ? `${GATE_TIMES[0]} to ${GATE_TIMES[GATE_TIMES.length - 1]} ns` : `${PULSES[kind].label} at ${tg} ns`}</span>
          <div className="qrng-control-btns">
            {running
              ? <button type="button" className="qrng-btn-primary" onClick={stop}><Square size={14} /> Stop</button>
              : <button type="button" className="qrng-btn-primary" onClick={() => (stage === 'tradeoff' ? runTradeoff() : runRB())}><Play size={15} /> {stage === 'tradeoff' ? 'Run sweep' : 'Run benchmark'}</button>}
            <button type="button" className="qrng-btn-ghost" disabled={running} onClick={() => { setMhz(REPRO.mhz); setT1us(REPRO.t1us); if (stage === 'tradeoff') runTradeoff({ mhz: REPRO.mhz, t1us: REPRO.t1us }); else { setTg(REPRO.tg); runRB({ mhz: REPRO.mhz, tg: REPRO.tg, t1us: REPRO.t1us }) } }}><FlaskConical size={14} /> Reproduce paper</button>
          </div>
        </div>
      </div>

      <div className="qrng-coach">
        <span className="qrng-coach-icon"><Compass size={15} /></span>
        <p className="qrng-coach-text"><span className="qrng-coach-label">Worth asking</span>{coach.text}</p>
        <div className="qrng-coach-actions">
          {coach.cta && <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={() => runCoach(coach.cta)}><Wand2 size={13} /> {coach.cta.label}</button>}
          {coach.jump && coach.jump !== stage && <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={() => setStage(coach.jump)}>Open {STAGES.find((x) => x.id === coach.jump).label} <ArrowRight size={13} /></button>}
        </div>
      </div>

      <div className="qrng-modules">
        <nav className="qrng-rail" role="tablist" aria-label="Lab modules" onKeyDown={railKeyDown}>
          {STAGES.map((st, i) => (
            <button key={st.id} type="button" role="tab" aria-selected={stage === st.id} tabIndex={stage === st.id ? 0 : -1} className={`qrng-rail-step${stage === st.id ? ' is-active' : ''}`} onClick={() => setStage(st.id)}>
              <span className="qrng-rail-num">{i + 1}</span>
              <span className="qrng-rail-label">{st.label}</span>
            </button>
          ))}
        </nav>
        <div className="qrng-module" role="tabpanel" aria-label={STAGES.find((s) => s.id === stage)?.label}>
          <section className="qrng-stage">
            <header className="qrng-stage-head">
              <span className="qrng-register-title"><Timer size={13} /> Device</span>
              <span className="qrng-stage-note">Changing the device clears both results.</span>
            </header>
            <div className="ftq-sweep-grid">
              <div className="ftq-field">
                <span className="ftq-field-label">Gap to the third level: anharmonicity Δ/2π (MHz)</span>
                <div className="bell-gate-row" role="group" aria-label="Anharmonicity in MHz">
                  {ANHARM_PRESETS.map((a) => <button key={a.mhz} type="button" className={`qaoa-pill${mhz === a.mhz ? ' is-on' : ''}`} aria-pressed={mhz === a.mhz} disabled={running} onClick={() => change(setMhz)(a.mhz)}>{a.mhz}</button>)}
                </div>
              </div>
              <div className="ftq-field">
                <span className="ftq-field-label">T1 (µs), T2 = {T2_RATIO} T1</span>
                <div className="bell-gate-row" role="group" aria-label="T1 in microseconds">
                  {T1_VALUES.map((v) => <button key={v} type="button" className={`qaoa-pill${t1us === v ? ' is-on' : ''}`} aria-pressed={t1us === v} disabled={running} onClick={() => change(setT1us)(v)}>{v}</button>)}
                </div>
              </div>
              {stage === 'rb' && (
                <>
                  <div className="ftq-field">
                    <span className="ftq-field-label">Pulse shape</span>
                    <div className="bell-gate-row" role="group" aria-label="Pulse">
                      {KINDS.map((k) => <button key={k} type="button" className={`qaoa-pill${kind === k ? ' is-on' : ''}`} aria-pressed={kind === k} disabled={running} onClick={() => setKind(k)} title={PULSES[k].blurb}>{PULSES[k].label}</button>)}
                    </div>
                  </div>
                  <label className="ftq-field">
                    <span className="ftq-field-label">X90 gate time {tg} ns</span>
                    <input type="range" min="4" max="40" step="1" value={tg} disabled={running} onChange={(e) => setTg(Number(e.target.value))} aria-valuetext={`${tg} nanoseconds`} />
                  </label>
                  <div className="ftq-field">
                    <span className="ftq-field-label">Random sequences per length, and the seed</span>
                    <div className="bell-gate-row" role="group" aria-label="Sequences per length, seed">
                      {Object.entries(SEQUENCES).map(([id, x]) => <button key={id} type="button" className={`qaoa-pill${precision === id ? ' is-on' : ''}`} aria-pressed={precision === id} disabled={running} onClick={() => setPrecision(id)}>{x.label} ({x.n})</button>)}
                      <span className="ftq-seed"><input type="number" min="1" value={seed} aria-label="Seed" disabled={running} onChange={(e) => setSeed(Math.max(1, Math.floor(Number(e.target.value) || 1)))} /></span>
                    </div>
                  </div>
                </>
              )}
            </div>
            {stage === 'tradeoff' && rows.length > 0 && (
              <div className="jss-scroll" tabIndex={0} role="region" aria-label="Gate time sweep table">
                <table className="mc-sweep ftq-table">
                  <thead><tr><th>gate time (ns)</th><th>Gaussian</th><th>DRAG, β = −1/2</th><th>best β</th><th>DRAG, best β</th><th>leakage at best β</th><th>lost to decoherence</th></tr></thead>
                  <tbody>
                    {rows.map((r) => <tr key={r.tg}><td>{r.tg}</td><td>{fmt(r.gaussian)}</td><td>{fmt(r.drag)}</td><td>{r.bestBeta.toFixed(3)}</td><td>{fmt(r.calibrated)}</td><td>{fmt(r.calibratedLeak)}</td><td>{fmt(r.decoherence)}</td></tr>)}
                  </tbody>
                </table>
              </div>
            )}
            {stage === 'rb' && s && s.points.length > 0 && (
              <div className="jss-scroll" tabIndex={0} role="region" aria-label="Benchmark survival table">
                <table className="mc-sweep ftq-table">
                  <thead><tr><th>gates m</th><th>returned to |0⟩</th><th>leaked to level 2</th></tr></thead>
                  <tbody>{s.points.map((x) => <tr key={x.m}><td>{x.m}</td><td>{x.survival.toFixed(4)}<small> ±{x.se.toFixed(4)}</small></td><td>{fmt(x.leak)}</td></tr>)}</tbody>
                </table>
              </div>
            )}
            <div className="qrng-control-btns ftq-export">
              <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={exportCSV} disabled={stage === 'tradeoff' ? !rows.length : !s}><Download size={13} /> CSV</button>
              {stage === 'rb' && <button type="button" className="qrng-btn-ghost qrng-btn-sm" onClick={copySummary} disabled={!fit}><ClipboardCopy size={13} /> Copy for notebook</button>}
            </div>
            <p className={note ? 'ftq-note' : 'sr-only'} role="status">{note}</p>
            <p className="qrng-fault-hint">
              Decoherence enters the benchmark as a Pauli channel after each pulse, with probability 1.5 times the first-order infidelity: a twirled
              stand-in for T1 and T2, not a simulation of them. Each Clifford is two X90 pulses with free virtual-Z rotations, so a Clifford costs two
              pulses of error.
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
