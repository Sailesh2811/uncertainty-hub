import { useEffect, useMemo, useRef, useState } from 'react'
import { Compass, FlaskConical, Target, Waves, Wand2 } from 'lucide-react'
import { ANHARM_PRESETS, anharmRad, simulateGate, FIRST_ORDER_BETA } from '../../lib/research/pulseControl.js'
import { REPRO, fmt } from '../../lib/research/pulseBench.js'

// Pulse design for one gate on a qutrit transmon: shape the in-phase
// Gaussian and its DRAG quadrature, watch |2> fill and empty during the
// pulse, and sweep beta to find the best value, which first-order DRAG puts
// at -1/2 in this convention.

const BETAS = Array.from({ length: 26 }, (_, i) => -1.5 + i * 0.1)

function Chart({ series, xMax, yMin, yMax, yTicks, xLabel, markers = [], log = false, label }) {
  const W = 420, H = 200, padL = 44, padR = 12, padT = 10, padB = 30
  const xMin = series[0]?.pts[0]?.x ?? 0
  const xOf = (x) => padL + ((x - xMin) / (xMax - xMin || 1)) * (W - padL - padR)
  const yOf = (y) => padT + (1 - (Math.min(yMax, Math.max(yMin, y)) - yMin) / (yMax - yMin)) * (H - padT - padB)
  return (
    <div className="jss-scroll" tabIndex={0} role="region" aria-label={label}>
      <svg viewBox={`0 0 ${W} ${H}`} className="ftq-chart" role="img" aria-label={label}>
        {yTicks.map((t) => (
          <g key={t.v}>
            <line className="jss-grid" x1={padL} x2={W - padR} y1={yOf(t.v)} y2={yOf(t.v)} />
            <text className="jss-axis" x={padL - 5} y={yOf(t.v) + 3} textAnchor="end">{t.text}</text>
          </g>
        ))}
        {markers.map((m) => m.x >= xMin && m.x <= xMax && (
          <g key={m.text}>
            <line className={m.cls} x1={xOf(m.x)} x2={xOf(m.x)} y1={padT} y2={H - padB} />
            <text className="jss-axis" x={xOf(m.x) + 3} y={padT + 9}>{m.text}</text>
          </g>
        ))}
        {series.map((s) => s.pts.length > 1 && <path key={s.label} className={s.cls} fill="none" d={`M${s.pts.map((p) => `${xOf(p.x).toFixed(1)},${yOf(log ? Math.log10(Math.max(p.y, 1e-12)) : p.y).toFixed(1)}`).join(' L')}`} />)}
        <line className="jss-axis-line" x1={padL} x2={W - padR} y1={H - padB} y2={H - padB} />
        {[xMin, (xMin + xMax) / 2, xMax].map((x) => <text key={x} className="jss-axis" x={xOf(x)} y={H - padB + 12} textAnchor="middle">{Number(x.toFixed(2))}</text>)}
        <text className="jss-axis" x={(padL + W - padR) / 2} y={H - 3} textAnchor="middle">{xLabel}</text>
      </svg>
      <p className="jss-legend">
        {series.map((s) => <span key={s.label}><svg width="18" height="10" aria-hidden="true"><line className={s.cls} x1="0" x2="18" y1="5" y2="5" /></svg> {s.label}</span>)}
      </p>
    </div>
  )
}

export default function PulseStudio({ budgetMs = 30 }) {
  const [mhz, setMhz] = useState(-270)
  const [tg, setTg] = useState(20)
  const [beta, setBeta] = useState(0)
  const [target, setTarget] = useState('x180')
  const [sweep, setSweep] = useState({ key: '', points: [] })
  const timer = useRef(null)

  const delta = anharmRad(mhz)
  const gate = useMemo(() => simulateGate({ delta, tg, beta, target, sampleTraj: true }), [delta, tg, beta, target])
  const gauss = useMemo(() => simulateGate({ delta, tg, beta: 0, target }), [delta, tg, target])
  const key = `${mhz}|${tg}|${target}`

  // The beta sweep runs in chunks so dragging the gate-time slider stays smooth.
  useEffect(() => {
    clearTimeout(timer.current)
    const pts = []
    const tick = () => {
      const t0 = performance.now()
      while (pts.length < BETAS.length && performance.now() - t0 < budgetMs) {
        const b = BETAS[pts.length]
        const r = simulateGate({ delta: anharmRad(mhz), tg, beta: b, target })
        pts.push({ beta: b, error: r.error, leakage: r.leakage })
      }
      setSweep({ key, points: [...pts] })
      if (pts.length < BETAS.length) timer.current = setTimeout(tick, 0)
    }
    timer.current = setTimeout(tick, 0)
    return () => clearTimeout(timer.current)
  }, [key, mhz, tg, target, budgetMs])

  const ready = sweep.key === key && sweep.points.length === BETAS.length
  // best beta: parabola through the three lowest grid points of log error
  const best = (() => {
    if (!ready) return null
    const pts = sweep.points
    let i = pts.reduce((k, p, j) => (p.error < pts[k].error ? j : k), 0)
    i = Math.min(pts.length - 2, Math.max(1, i))
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]].map((p) => Math.log(p.error))
    const off = (a - c) / (2 * (a - 2 * b + c))
    return { beta: pts[i].beta + (Number.isFinite(off) ? off * 0.1 : 0) }
  })()

  const traj = gate.traj || []
  const env = Math.max(...traj.map((s) => Math.max(Math.abs(s.I), Math.abs(s.Q))), 1e-9)
  const peakLeak = Math.max(...traj.map((s) => s.p2), 0)

  const coach = (() => {
    if (!(mhz === REPRO.mhz && tg === REPRO.tg && target === 'x180' && Math.abs(beta - FIRST_ORDER_BETA) < 1e-9)) {
      return { text: 'Motzoi et al. predict that a quadrature drive Q = −İ/(2Δ) removes leakage to first order. On a 20 ns π pulse at −270 MHz, how much does it remove, and is −1/2 really the best β?', cta: { label: 'Set up Motzoi et al. and apply β = −1/2', do: 'repro' } }
    }
    if (tg > 8) return { text: 'First order means slow compared with 1/|Δ|. Make the pulse 6 ns: is −1/2 still the best β, and how much error is left?', cta: { label: 'Shorten to 6 ns', do: 'fast' } }
    return { text: 'At 6 ns the best β moves and even the best pulse leaves error that a longer gate would not. A longer gate pays in decoherence instead. Open the Benchmark tab to find where the two meet, and to measure the error with randomized benchmarking.' }
  })()
  function runCoach(cta) {
    if (cta.do === 'repro') { setMhz(REPRO.mhz); setTg(REPRO.tg); setTarget('x180'); setBeta(FIRST_ORDER_BETA) }
    else if (cta.do === 'fast') setTg(6)
  }

  return (
    <div className="qrng-lab ftq-lab">
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Waves size={14} /> Shaping a fast gate</span>
          <span className="qrng-lamps">
            <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> Δ/2π {mhz} MHz, {tg} ns {target === 'x180' ? 'π' : 'π/2'} pulse</span>
            <span className={`qrng-lamp is-${ready ? 'ok' : 'busy'}`} role="status"><span className="qrng-lamp-dot" /> {ready ? 'β sweep ready' : 'Sweeping β'}</span>
          </span>
        </header>
        <p className="qrng-mission">
          <Target size={14} />
          <span><strong>Question:</strong> a transmon has a third energy level just above the two used as a qubit. How much error does it cause in a fast gate, and how much of that does a DRAG pulse (a second, out-of-phase control signal) remove?</span>
        </p>
        <div className="qrng-screen">
          <div className="qrng-readout">
            <span className="qrng-screen-label">Gate error 1 − F at β = {beta.toFixed(2)}</span>
            <span className="qrng-readout-value">{fmt(gate.error)}</span>
            <span className="qrng-readout-meta">
              <span className="mc-meta-line">leakage left in |2⟩ {fmt(gate.leakage)}, peak during the pulse {fmt(peakLeak)}</span>
              <span className="mc-meta-line">plain Gaussian (β = 0): {fmt(gauss.error)}, ×{(gauss.error / Math.max(gate.error, 1e-15)).toFixed(0)} this pulse</span>
              <span className="mc-meta-line">{best ? `best β on this gate ${best.beta.toFixed(3)}; first-order DRAG says −0.5` : 'finding the best β'}</span>
              <span className="mc-meta-line">peak Rabi Ω/2π {gate.peakRabiMHz.toFixed(0)} MHz</span>
            </span>
          </div>
          <div className="ftq-display">
            <span className="qrng-screen-label">Chance of being in each level during the pulse, starting in |0⟩</span>
            <Chart label="Populations of |0>, |1> and |2> during the pulse" xMax={tg} yMin={0} yMax={1.02} xLabel="time (ns)"
              yTicks={[0, 0.5, 1].map((v) => ({ v, text: v.toFixed(1) }))}
              series={[
                { label: '|0⟩', cls: 'pulse-p0', pts: traj.map((s) => ({ x: s.t, y: s.p0 })) },
                { label: '|1⟩', cls: 'pulse-p1', pts: traj.map((s) => ({ x: s.t, y: s.p1 })) },
                { label: '|2⟩ × 20', cls: 'pulse-p2', pts: traj.map((s) => ({ x: s.t, y: Math.min(1, s.p2 * 20) })) },
              ]} />
            <span className="qrng-screen-hint ftq-model-line">Qutrit, rotating frame, RWA · Gaussian σ = t_g/4, area {target === 'x180' ? 'π' : 'π/2'} · Q = βİ/Δ · best virtual-Z frames · no decoherence here</span>
          </div>
        </div>
      </div>

      <div className="qrng-coach">
        <span className="qrng-coach-icon"><Compass size={15} /></span>
        <p className="qrng-coach-text"><span className="qrng-coach-label">Worth asking</span>{coach.text}</p>
        <div className="qrng-coach-actions">
          {coach.cta && <button type="button" className="qrng-btn-primary qrng-btn-sm" onClick={() => runCoach(coach.cta)}><Wand2 size={13} /> {coach.cta.label}</button>}
        </div>
      </div>

      <div className="qrng-modules">
        <div className="qrng-module">
          <section className="qrng-stage">
            <header className="qrng-stage-head">
              <span className="qrng-register-title">Pulse and transmon</span>
              <span className="qrng-stage-note">Every change simulates the gate again.</span>
            </header>
            <div className="ftq-sweep-grid">
              <div className="ftq-field">
                <span className="ftq-field-label">Gap to the third level: anharmonicity Δ/2π (MHz)</span>
                <div className="bell-gate-row" role="group" aria-label="Anharmonicity in MHz">
                  {ANHARM_PRESETS.map((a) => <button key={a.mhz} type="button" className={`qaoa-pill${mhz === a.mhz ? ' is-on' : ''}`} aria-pressed={mhz === a.mhz} title={a.note} onClick={() => setMhz(a.mhz)}>{a.mhz}</button>)}
                </div>
              </div>
              <label className="ftq-field">
                <span className="ftq-field-label">Gate time {tg} ns</span>
                <input type="range" min="4" max="60" step="1" value={tg} onChange={(e) => setTg(Number(e.target.value))} aria-valuetext={`${tg} nanoseconds`} />
              </label>
              <label className="ftq-field">
                <span className="ftq-field-label">Strength of the DRAG signal, β {beta.toFixed(2)}</span>
                <input type="range" min="-1.5" max="1" step="0.01" value={beta} onChange={(e) => setBeta(Number(e.target.value))} aria-valuetext={`beta ${beta.toFixed(2)}`} />
              </label>
              <div className="ftq-field">
                <span className="ftq-field-label">Gate, and shortcuts</span>
                <div className="bell-gate-row" role="group" aria-label="Gate, and shortcuts">
                  <button type="button" className={`qaoa-pill${target === 'x180' ? ' is-on' : ''}`} aria-pressed={target === 'x180'} onClick={() => setTarget('x180')}>X (π)</button>
                  <button type="button" className={`qaoa-pill${target === 'x90' ? ' is-on' : ''}`} aria-pressed={target === 'x90'} onClick={() => setTarget('x90')}>X (π/2)</button>
                  <button type="button" className="qaoa-pill" onClick={() => setBeta(0)}>β = 0</button>
                  <button type="button" className="qaoa-pill" onClick={() => setBeta(FIRST_ORDER_BETA)}><FlaskConical size={12} /> β = −1/2</button>
                  {best && <button type="button" className="qaoa-pill" onClick={() => setBeta(Number(best.beta.toFixed(2)))}>best β</button>}
                </div>
              </div>
            </div>

            <header className="qrng-stage-head">
              <span className="qrng-register-title">The control signals</span>
              <span className="qrng-stage-note">In MHz (Ω/2π). I is the main signal and Q is the DRAG signal.</span>
            </header>
            <Chart label="In-phase and quadrature drive envelopes" xMax={tg} yMin={-env * 1.15} yMax={env * 1.15} xLabel="time (ns)"
              yTicks={[-env, 0, env].map((v) => ({ v, text: ((v * 1000) / (2 * Math.PI)).toFixed(0) }))}
              series={[
                { label: 'I(t)', cls: 'pulse-i-line', pts: traj.map((s) => ({ x: s.t, y: s.I })) },
                { label: 'Q(t)', cls: 'pulse-q-line', pts: traj.map((s) => ({ x: s.t, y: s.Q })) },
              ]} />

            <header className="qrng-stage-head">
              <span className="qrng-register-title">Gate error and leakage at each β</span>
              <span className="qrng-stage-note">{ready ? `${BETAS.length} simulated gates` : `${sweep.key === key ? sweep.points.length : 0} of ${BETAS.length}`}</span>
            </header>
            {ready ? (
              <Chart label="Gate error and leakage against beta, log scale" log xMax={BETAS[BETAS.length - 1]} yMin={-8} yMax={-1} xLabel="β"
                yTicks={[-8, -6, -4, -2].map((v) => ({ v, text: `1e${v}` }))}
                markers={[{ x: beta, text: 'β', cls: 'pulse-marker' }, ...(best ? [{ x: best.beta, text: 'best', cls: 'pulse-marker-opt' }] : [])]}
                series={[
                  { label: 'gate error', cls: 'pulse-err-line', pts: sweep.points.map((p) => ({ x: p.beta, y: p.error })) },
                  { label: 'leakage', cls: 'pulse-leak-line', pts: sweep.points.map((p) => ({ x: p.beta, y: p.leakage })) },
                ]} />
            ) : <p className="qrng-empty">Simulating the β sweep.</p>}
            <p className="qrng-fault-hint">
              The third level does two things to a fast pulse: it takes population (leakage) and it shifts the qubit frequency during the
              pulse (an AC Stark shift, a phase error). β = −1/2 cancels the leakage to first order; the β that minimises the total error also
              trades against the phase error, which is why the minimum of the two curves can differ.
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
