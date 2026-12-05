import { useEffect, useMemo, useRef, useState } from 'react'
import { Activity, Compass, Cpu, Play, Square, Target, Wand2 } from 'lucide-react'
import {
  exactSeries, trajectory, ringEdges, lightConeGates, mulberry32, mixSeed, KIM_THETA_J,
} from '../../lib/research/errorMitigation.js'

// Dynamics of the circuit the mitigation bench corrects: Mz after each
// Trotter step, exact (a noiseless statevector) against a noisy device
// simulated one trajectory at a time, with the same Pauli-Lindblad noise
// and optional coherent error. Also what the circuit costs to simulate, and
// why a light cone, not the qubit count, sets that cost.

const QUBITS = [6, 8, 10, 12]
const MAX_STEPS = 20
const TRAJ = { quick: 150, careful: 600 }

function DynamicsChart({ exact, noisy, steps }) {
  const W = 420, H = 230, padL = 40, padR = 14, padT = 12, padB = 32
  const xOf = (t) => padL + 6 + (t / steps) * (W - padL - padR - 12)
  const vals = [...exact, ...noisy.flatMap((p) => [p.mean - p.se, p.mean + p.se])]
  const yMin = Math.max(-1, Math.floor(Math.min(0, ...vals) * 4) / 4), yMax = 1
  const yOf = (v) => padT + (1 - (v - yMin) / (yMax - yMin)) * (H - padT - padB)
  const grid = []
  for (let g = yMin; g <= yMax + 1e-9; g += 0.25) grid.push(g)
  const ticks = Array.from({ length: steps + 1 }, (_, t) => t).filter((t) => steps <= 10 || t % 2 === 0)
  return (
    <div className="jss-scroll" tabIndex={0} role="region" aria-label="Magnetization chart">
      <svg viewBox={`0 0 ${W} ${H}`} className="ftq-chart" role="img" aria-label="Mz against Trotter step, exact and noisy">
        {grid.map((g) => (
          <g key={g}>
            <line className="jss-grid" x1={padL} x2={W - padR} y1={yOf(g)} y2={yOf(g)} />
            <text className="jss-axis" x={padL - 5} y={yOf(g) + 3} textAnchor="end">{g.toFixed(2)}</text>
          </g>
        ))}
        <path className="ftq-line" d={`M${exact.slice(0, steps + 1).map((v, t) => `${xOf(t).toFixed(1)},${yOf(v).toFixed(1)}`).join(' L')}`} />
        {noisy.map((p) => (
          <g key={p.t}>
            <line className="ftq-errbar" x1={xOf(p.t)} x2={xOf(p.t)} y1={yOf(p.mean - p.se)} y2={yOf(p.mean + p.se)} />
            <circle className="ftq-mark is-hollow" cx={xOf(p.t)} cy={yOf(p.mean)} r="3.6" />
            <title>{`step ${p.t}: noisy ${p.mean.toFixed(3)} ± ${p.se.toFixed(3)}, exact ${exact[p.t].toFixed(3)}`}</title>
          </g>
        ))}
        <line className="jss-axis-line" x1={padL} x2={W - padR} y1={H - padB} y2={H - padB} />
        {ticks.map((t) => <text key={t} className="jss-axis" x={xOf(t)} y={H - padB + 13} textAnchor="middle">{t}</text>)}
        <text className="jss-axis" x={(padL + W - padR) / 2} y={H - 3} textAnchor="middle">Trotter step</text>
      </svg>
      <p className="jss-legend">
        <span><svg width="18" height="10" aria-hidden="true"><line className="ftq-line" x1="0" x2="18" y1="5" y2="5" /></svg> exact</span>
        <span><svg width="12" height="10" aria-hidden="true"><circle className="ftq-mark is-hollow" cx="6" cy="5" r="3.6" /></svg> noisy device, unmitigated</span>
      </p>
    </div>
  )
}

function TrotterSchematic({ n }) {
  const shown = Math.min(n, 8)
  const pad = 30, top = 16, gap = 22
  const W = 190
  const H = shown * gap + top + 18
  const y = (q) => top + q * gap
  const xZZ = pad + 30, xRX = pad + 110
  return (
    <div className="jss-scroll" tabIndex={0} role="region" aria-label="Trotter step circuit">
      <svg viewBox={`0 0 ${W} ${H}`} className="em-schematic" role="img" aria-label={`One Trotter step on a ring of ${n}: RZZ on every bond, then RX on every qubit`}>
        {Array.from({ length: shown }, (_, q) => (
          <g key={q}>
            <text x={4} y={y(q) + 4} className="jss-axis">q{q}</text>
            <line x1={pad} y1={y(q)} x2={W - 6} y2={y(q)} className="rcs-wire" />
          </g>
        ))}
        {Array.from({ length: shown - 1 }, (_, i) => (
          <g key={i}>
            <line x1={xZZ + (i % 2) * 14} y1={y(i)} x2={xZZ + (i % 2) * 14} y2={y(i + 1)} className="em-zz-line" />
            <circle cx={xZZ + (i % 2) * 14} cy={y(i)} r={3.2} className="em-zz-dot" />
            <circle cx={xZZ + (i % 2) * 14} cy={y(i + 1)} r={3.2} className="em-zz-dot" />
          </g>
        ))}
        {n > 2 && (
          <g>
            <path d={`M${xZZ + 34} ${y(0)} V${y(shown - 1)}`} className="em-zz-line is-wrap" />
            <circle cx={xZZ + 34} cy={y(0)} r={3.2} className="em-zz-dot" />
            <circle cx={xZZ + 34} cy={y(shown - 1)} r={3.2} className="em-zz-dot" />
          </g>
        )}
        {Array.from({ length: shown }, (_, q) => (
          <g key={`rx${q}`}>
            <rect x={xRX - 12} y={y(q) - 9} width={24} height={18} rx={4} className="em-rx-gate" />
            <text x={xRX} y={y(q) + 4} textAnchor="middle" className="em-rx-label">Rx</text>
          </g>
        ))}
        <text x={xZZ + 17} y={H - 4} textAnchor="middle" className="jss-axis">RZZ(−π/2)</text>
        <text x={xRX} y={H - 4} textAnchor="middle" className="jss-axis">RX(θh)</text>
      </svg>
    </div>
  )
}

export default function TrotterIsingLab({ budgetMs = 30 }) {
  const [n, setN] = useState(8)
  const [steps, setSteps] = useState(10)
  const [thetaH, setThetaH] = useState(0.6)
  const [p2, setP2] = useState(0.01)
  const [eps, setEps] = useState(0)
  const [precision, setPrecision] = useState('quick')
  const [seed, setSeed] = useState(1)
  const [noisy, setNoisy] = useState([])
  const [running, setRunning] = useState(false)
  const timer = useRef(null)
  const job = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  const exact = useMemo(() => exactSeries(n, MAX_STEPS, thetaH, KIM_THETA_J), [n, thetaH])
  const coherentExact = useMemo(() => (eps ? exactSeries(n, MAX_STEPS, thetaH, KIM_THETA_J + eps) : null), [n, thetaH, eps])

  function halt() { clearTimeout(timer.current); job.current = null; setRunning(false) }
  const change = (setter) => (v) => { setter(v); halt(); setNoisy([]) }

  // Noisy Mz at every step: trajectories run through all steps and record Mz
  // after each, so one trajectory gives the whole curve.
  function run() {
    halt()
    const total = TRAJ[precision]
    const rng = mulberry32(mixSeed(seed, n, Math.round(thetaH * 1e6), Math.round(p2 * 1e7), Math.round(eps * 1e6)))
    const sums = Array.from({ length: steps + 1 }, () => ({ s: 0, s2: 0 }))
    const state = { done: 0 }
    job.current = state
    setRunning(true)
    const tick = () => {
      if (job.current !== state) return
      const t0 = performance.now()
      while (state.done < total && performance.now() - t0 < budgetMs) {
        for (let t = 1; t <= steps; t++) {
          const v = trajectory({ n, steps: t, thetaH, p2, eps, shotsPerTrajectory: 4 }, rng).value
          sums[t].s += v
          sums[t].s2 += v * v
        }
        state.done++
      }
      const k = state.done
      setNoisy(sums.slice(1).map((x, i) => {
        const mean = x.s / k
        return { t: i + 1, mean, se: k > 1 ? Math.sqrt(Math.max(0, x.s2 / k - mean * mean) / (k - 1)) : 0 }
      }))
      if (k >= total) { job.current = null; setRunning(false); return }
      timer.current = setTimeout(tick, 0)
    }
    timer.current = setTimeout(tick, 0)
  }

  const last = noisy[noisy.length - 1]
  const cone = lightConeGates(n, steps)
  const coach = (() => {
    if (running) return { text: 'Running. Each step is its own set of noisy trajectories with the same seed.' }
    if (!noisy.length) return { text: 'How fast does noise pull the signal toward zero, and is the loss a fixed fraction per step?', cta: { label: 'Run the noisy device', do: 'run' } }
    if (!eps) return { text: 'Pauli noise only shrinks the signal. A coherent over-rotation changes the dynamics themselves. Add 0.1 rad and compare the two exact curves.', cta: { label: 'Add a 0.1 rad coherent error', do: 'eps' } }
    return { text: `Simulating this exactly takes ${(16 * 2 ** n).toLocaleString()} bytes of amplitudes. At 127 qubits that is impossible, but one ⟨Z⟩ after ${steps} steps depends on only ${cone} gates in its light cone, which is how Tindall et al. and Begušić and Chan simulated Kim et al.'s circuits classically.` }
  })()
  function runCoach(cta) { if (cta.do === 'run') run(); else if (cta.do === 'eps') { setEps(0.1); halt(); setNoisy([]) } }

  return (
    <div className="qrng-lab ftq-lab">
      <div className="qrng-console">
        <header className="qrng-console-head">
          <span className="qrng-console-name"><Activity size={14} /> A spin chain, step by step</span>
          <span className="qrng-lamps">
            <span className="qrng-lamp is-ok"><span className="qrng-lamp-dot" /> ring of {n}, {(p2 * 100).toFixed(1)}% per RZZ{eps ? `, ε ${eps}` : ''}</span>
            <span className={`qrng-lamp is-${running ? 'busy' : noisy.length ? 'ok' : 'idle'}`} role="status"><span className="qrng-lamp-dot" /> {running ? 'Running' : noisy.length ? 'Device run complete' : 'Exact only'}</span>
          </span>
        </header>
        <p className="qrng-mission">
          <Target size={14} />
          <span><strong>Question:</strong> what does noise do to the average spin (the magnetization Mz) as the circuit gets longer, and what would the exact answer cost on a classical computer?</span>
        </p>
        <div className="qrng-screen">
          <div className="qrng-readout">
            <span className="qrng-screen-label">Magnetization Mz after {steps} steps</span>
            <span className="qrng-readout-value">{exact[steps].toFixed(3)}</span>
            <span className="qrng-readout-meta">
              <span className="mc-meta-line">exact, noiseless statevector</span>
              {last && <span className="mc-meta-line">noisy device {last.mean.toFixed(3)} ± {last.se.toFixed(3)}, ratio {(last.mean / exact[steps]).toFixed(2)}</span>}
              {coherentExact && <span className="mc-meta-line">with ε = {eps} rad and no other noise: {coherentExact[steps].toFixed(3)}</span>}
              <span className="mc-meta-line">{steps * n} RZZ gates; one ⟨Z⟩ depends on {cone}</span>
              <span className="mc-meta-line">statevector: 2^{n} = {(2 ** n).toLocaleString()} amplitudes</span>
            </span>
          </div>
          <div className="ftq-display">
            <span className="qrng-screen-label">Magnetization after each time step (bars are 1σ)</span>
            <DynamicsChart exact={exact} noisy={noisy} steps={steps} />
            <span className="qrng-screen-hint ftq-model-line">
              Ring of {n}, RZZ(−π/2) then RX({thetaH.toFixed(2)}) · Pauli-Lindblad {(p2 * 100).toFixed(1)}% per RZZ{eps ? ` · coherent ε ${eps} rad` : ''} · {TRAJ[precision]} trajectories per step, 4 shots each · seed {seed}
            </span>
          </div>
        </div>
        <div className="qrng-transport">
          <span className="ftq-transport-note">θh = {thetaH.toFixed(2)}, up to {steps} steps</span>
          <div className="qrng-control-btns">
            {running
              ? <button type="button" className="qrng-btn-primary" onClick={halt}><Square size={14} /> Stop</button>
              : <button type="button" className="qrng-btn-primary" onClick={run}><Play size={15} /> Run noisy device</button>}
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
              <span className="qrng-register-title"><Cpu size={13} /> Circuit</span>
              <span className="qrng-stage-note">{ringEdges(n).length} bonds on a ring; Kim et al. used 127 qubits on IBM's heavy-hex lattice.</span>
            </header>
            <div className="ftq-sweep-grid">
              <div className="ftq-field">
                <span className="ftq-field-label">Qubits</span>
                <div className="bell-gate-row" role="group" aria-label="Qubits">
                  {QUBITS.map((q) => <button key={q} type="button" className={`qaoa-pill${n === q ? ' is-on' : ''}`} aria-pressed={n === q} onClick={() => change(setN)(q)}>{q}</button>)}
                </div>
              </div>
              <label className="ftq-field">
                <span className="ftq-field-label">Time steps (Trotter steps) {steps}</span>
                <input type="range" min="1" max={MAX_STEPS} step="1" value={steps} onChange={(e) => change(setSteps)(Number(e.target.value))} aria-valuetext={`${steps} Trotter steps`} />
              </label>
              <label className="ftq-field">
                <span className="ftq-field-label">Drive angle θh {thetaH.toFixed(2)} (Clifford at 0 and π/2)</span>
                <input type="range" min="0" max={Math.PI / 2} step="0.05" value={thetaH} onChange={(e) => change(setThetaH)(Number(e.target.value))} aria-valuetext={`theta h ${thetaH.toFixed(2)} radians`} />
              </label>
              <label className="ftq-field">
                <span className="ftq-field-label">Error per two-qubit gate (RZZ) {(p2 * 100).toFixed(1)}%</span>
                <input type="range" min="0" max="0.03" step="0.0025" value={p2} onChange={(e) => change(setP2)(Number(e.target.value))} aria-valuetext={`${(p2 * 100).toFixed(1)} percent error per RZZ`} />
              </label>
              <div className="ftq-field">
                <span className="ftq-field-label">Steady over-rotation of each gate</span>
                <div className="bell-gate-row" role="group" aria-label="Coherent over-rotation">
                  {[0, 0.05, 0.1].map((v) => <button key={v} type="button" className={`qaoa-pill${eps === v ? ' is-on' : ''}`} aria-pressed={eps === v} onClick={() => change(setEps)(v)}>{v ? `${v} rad` : 'none'}</button>)}
                </div>
              </div>
              <div className="ftq-field">
                <span className="ftq-field-label">Precision and random seed</span>
                <div className="bell-gate-row" role="group" aria-label="Precision, seed">
                  {Object.keys(TRAJ).map((k) => <button key={k} type="button" className={`qaoa-pill${precision === k ? ' is-on' : ''}`} aria-pressed={precision === k} onClick={() => change(setPrecision)(k)}>{k === 'quick' ? 'Quick' : 'Careful'}</button>)}
                  <span className="ftq-seed"><input type="number" min="1" value={seed} aria-label="Seed" onChange={(e) => change(setSeed)(Math.max(1, Math.floor(Number(e.target.value) || 1)))} /></span>
                </div>
              </div>
            </div>
            <TrotterSchematic n={n} />
            <p className="qrng-fault-hint">
              One Trotter step approximates exp(−iHδt) for H = −J Σ Z<sub>i</sub>Z<sub>i+1</sub> − h Σ X<sub>i</sub>; Kim et al. fixed the ZZ angle at −π/2 so each RZZ needs one CNOT,
              which also means the circuit is a kicked Ising model rather than a small-time-step approximation. The dashed bond closes the ring{n > 8 ? ` (only 8 of ${n} qubits drawn)` : ''}.
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
