import { useEffect, useMemo, useRef, useState } from 'react'
import { Sparkles, RotateCcw, Wand2, Play, Atom, Gauge } from 'lucide-react'

// Interactive Quantum Phase Estimation lab.
//
// Everything here is REAL QPE math, computed in the browser. For a true phase
// phi and t counting qubits, measuring outcome y has the exact probability
//   P(y) = (1/2^{2t}) * sin^2(pi * 2^t * (phi - y/2^t)) / sin^2(pi * (phi - y/2^t))
// (the Dirichlet kernel), with the limit P = 1 when phi - y/2^t is an integer.
// The peak sits at y ≈ round(2^t * phi); the spread away from a dyadic phi is
// the famous QPE "leakage". We also map the eigenphase to an energy the way
// chemistry QPE does: U = e^{-i H t0}  =>  E = -2*pi*phi / t0.

const TWO_PI = Math.PI * 2

// Chemistry presets: a real-ish eigenvalue (Hartree) we want QPE to read back.
const T0 = 4.0 // evolution time used by the U = e^{-iHt0} mapping
const PRESETS = [
  { label: 'H₂ ground', E: -1.137, note: 'minimal-basis H₂ at 0.74 Å' },
  { label: 'H₂ excited', E: -0.478, note: 'first excited state' },
  { label: 'LiH ground', E: -7.882, note: 'core energy, scaled into one window' },
]

// phase that encodes an energy E via U = e^{-iHt0}
const phaseOfEnergy = (E) => ((-E * T0) / TWO_PI - Math.floor((-E * T0) / TWO_PI))

// invert: pick the energy branch nearest E_ref so the readout is single-valued
function energyOfPhase(phi, Eref) {
  const base = (-TWO_PI * phi) / T0
  const step = TWO_PI / T0
  const n = Math.round((base - Eref) / step)
  return base - step * n
}

// exact QPE outcome distribution for true phase phi over 2^t outcomes
function qpeDistribution(phi, t) {
  const N = 2 ** t
  const out = new Array(N)
  for (let y = 0; y < N; y++) {
    const delta = phi - y / N
    const dd = delta - Math.round(delta) // distance to nearest integer
    let p
    if (Math.abs(dd) < 1e-9) {
      p = 1
    } else {
      const num = Math.sin(Math.PI * N * delta)
      const den = Math.sin(Math.PI * delta)
      p = (num * num) / (den * den) / (N * N)
    }
    out[y] = p
  }
  return out
}

function bestOutcome(phi, t) {
  const N = 2 ** t
  return ((Math.round(phi * N) % N) + N) % N
}

export default function QPELab() {
  const [phi, setPhi] = useState(0.125) // true eigenphase in [0,1)
  const [t, setT] = useState(4) // counting qubits
  const [Eref, setEref] = useState(-1.137) // energy branch reference for readout
  const [stage, setStage] = useState('idle') // idle | super | kick | iqft | done
  const [spin, setSpin] = useState(0) // accumulated phasor angle during kickback
  const [measured, setMeasured] = useState(null) // sampled outcome after a run
  const timers = useRef([])

  const N = 2 ** t
  const dist = useMemo(() => qpeDistribution(phi, t), [phi, t])
  const peak = bestOutcome(phi, t)
  const est = peak / N
  const estEnergy = energyOfPhase(est, Eref)
  const phaseError = Math.min(Math.abs(phi - est), 1 - Math.abs(phi - est))
  const peakProb = dist[peak]
  const shown = measured ?? peak
  const isExact = Math.abs(phi * N - Math.round(phi * N)) < 1e-9

  function clearTimers() {
    timers.current.forEach((id) => clearTimeout(id))
    timers.current = []
  }
  useEffect(() => () => clearTimers(), [])

  function reset() {
    clearTimers()
    setStage('idle')
    setSpin(0)
    setMeasured(null)
  }

  function setPhase(v) {
    reset()
    setPhi(v)
  }
  function setQubits(v) {
    reset()
    setT(v)
  }
  function applyPreset(p) {
    reset()
    setEref(p.E)
    setPhi(phaseOfEnergy(p.E))
  }

  // Sample one measurement outcome from the exact distribution (a "shot").
  function sample() {
    const r = Math.random()
    let acc = 0
    for (let y = 0; y < N; y++) {
      acc += dist[y]
      if (r <= acc) return y
    }
    return peak
  }

  // Animate the four QPE stages, spinning the phasor during kickback.
  function run() {
    clearTimers()
    setMeasured(null)
    setSpin(0)
    setStage('super')
    const push = (fn, ms) => timers.current.push(setTimeout(fn, ms))

    push(() => setStage('kick'), 650)
    // spin the phasor through several controlled-U powers
    const spins = 18
    for (let i = 1; i <= spins; i++) {
      push(() => setSpin((i / spins) * TWO_PI * phi * 6), 650 + (i / spins) * 1100)
    }
    push(() => setStage('iqft'), 1900)
    push(() => {
      setStage('done')
      setMeasured(sample())
    }, 2550)
  }

  const stageLabel = {
    idle: 'Ready',
    super: 'Counting register → superposition',
    kick: 'Controlled-U²ʲ phase kickback',
    iqft: 'Inverse QFT decoding',
    done: 'Measured',
  }[stage]

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        Quantum Phase Estimation reads the hidden phase <em>φ</em> from a unitary&apos;s eigenvalue{' '}
        <em>e<sup>2πiφ</sup></em>. Drag the <strong>true phase</strong> (or load a molecule, whose
        energy IS the phase), choose how many <strong>counting qubits</strong> to spend on precision,
        then hit <strong>Run QPE</strong> to watch the phase get kicked onto the register, decoded by
        the inverse QFT, and measured. With <em>t</em> qubits you read φ to <em>t</em> binary digits.
      </p>

      {/* eigenphase + unit-circle phasor */}
      <PhasePanel phi={phi} spin={spin} stage={stage} onPhase={setPhase} />

      {/* live scoreboard */}
      <div className="qaoa-scoreboard">
        <div className="qaoa-stat">
          <span className="qaoa-stat-label">True phase φ</span>
          <span className="qaoa-stat-value">{phi.toFixed(4)}</span>
          <span className="qaoa-stat-sub">{toBinaryFraction(phi, 6)}</span>
        </div>
        <div className="qaoa-stat">
          <span className="qaoa-stat-label">Estimate ŷ/2ᵗ</span>
          <span className="qaoa-stat-value">{est.toFixed(4)}</span>
          <span className="qaoa-stat-sub">{peak} / {N} · {toBits(peak, t)}</span>
        </div>
        <div className={`qaoa-stat${phaseError < 1 / N ? ' is-good' : ''}`}>
          <span className="qaoa-stat-label">Phase error</span>
          <span className="qaoa-stat-value">{(phaseError * 1000).toFixed(1)}</span>
          <span className="qaoa-stat-sub">×10⁻³ · resolution {(1 / N).toFixed(4)}</span>
        </div>
        <div className="qaoa-stat">
          <span className="qaoa-stat-label">Energy E = −2πφ/t₀</span>
          <span className="qaoa-stat-value">{estEnergy.toFixed(4)}</span>
          <span className="qaoa-stat-sub">Ha · t₀ = {T0}</span>
        </div>
      </div>

      {/* controls */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">
            <Gauge size={13} style={{ verticalAlign: '-2px' }} /> Precision &amp; phase controls
          </span>
          <span className="vqe-bond-readout">{t} counting qubits · {N} outcomes</span>
        </div>

        <div className="qaoa-layer">
          <label className="qaoa-slider">
            <span>True phase φ <strong>{phi.toFixed(4)}</strong></span>
            <input
              type="range" min="0" max="0.999" step="0.001"
              value={phi}
              onChange={(e) => setPhase(Number(e.target.value))}
            />
          </label>
        </div>
        <div className="qaoa-layer">
          <label className="qaoa-slider">
            <span>Counting qubits t <strong>{t}</strong></span>
            <input
              type="range" min="2" max="8" step="1"
              value={t}
              onChange={(e) => setQubits(Number(e.target.value))}
            />
          </label>
        </div>

        <div className="qpe-presets">
          <span className="qpe-presets-label">Load a molecule:</span>
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              className={`qpe-preset${Math.abs(Eref - p.E) < 1e-6 ? ' is-active' : ''}`}
              onClick={() => applyPreset(p)}
              title={p.note}
            >
              <Atom size={12} /> {p.label}
            </button>
          ))}
        </div>

        <div className="qrng-control-btns" style={{ marginTop: 'var(--space-sm)' }}>
          <button
            type="button"
            className="qrng-btn-primary"
            onClick={run}
            disabled={stage !== 'idle' && stage !== 'done'}
          >
            {stage !== 'idle' && stage !== 'done'
              ? <><Play size={16} className="animate-spin" /> {stageLabel}…</>
              : <><Wand2 size={16} /> Run QPE</>}
          </button>
          <button type="button" className="qrng-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>

        {/* stage pipeline indicator */}
        <div className="qpe-pipeline" aria-hidden="true">
          {['super', 'kick', 'iqft', 'done'].map((s, i) => (
            <div
              key={s}
              className={`qpe-pipe-step${stageReached(stage, s) ? ' is-on' : ''}${stage === s ? ' is-active' : ''}`}
            >
              <span className="qpe-pipe-dot">{i + 1}</span>
              <span className="qpe-pipe-label">{['H⊗ᵗ', 'C-U²ʲ', 'QFT†', '↻ measure'][i]}</span>
            </div>
          ))}
        </div>
      </div>

      {/* outcome histogram */}
      <OutcomeHistogram dist={dist} t={t} peak={peak} measured={measured} stage={stage} />

      {/* precision vs qubits */}
      <PrecisionChart phi={phi} t={t} />

      <p className="qrng-empty">
        <Sparkles size={13} style={{ verticalAlign: '-1px' }} />{' '}
        {isExact ? (
          <>φ = {peak}/{N} is an exact <em>t</em>-bit fraction, so one outcome carries{' '}
            {(peakProb * 100).toFixed(1)}% of the probability — a perfectly sharp peak.</>
        ) : (
          <>φ is not an exact <em>t</em>-bit fraction, so the peak ({(peakProb * 100).toFixed(1)}%)
            leaks into its neighbours. Add a counting qubit to sharpen it and halve the error.</>
        )}{' '}
        {stage === 'done' && measured != null && (
          <>This shot measured <strong>{toBits(measured, t)}</strong> ({measured}).</>
        )}
      </p>
    </div>
  )
}

function stageReached(current, target) {
  const order = ['idle', 'super', 'kick', 'iqft', 'done']
  return order.indexOf(current) >= order.indexOf(target)
}

// binary fraction string like 0.0010… for a phase in [0,1)
function toBinaryFraction(x, bits) {
  let s = '0.'
  let v = x
  for (let i = 0; i < bits; i++) {
    v *= 2
    if (v >= 1) {
      s += '1'
      v -= 1
    } else {
      s += '0'
    }
  }
  return s
}

const toBits = (y, t) => y.toString(2).padStart(t, '0')

// ---- unit-circle phasor for the eigenvalue e^{2*pi*i*phi} ---------------------
function PhasePanel({ phi, spin, stage, onPhase }) {
  const W = 320, H = 150, cx = 75, cy = H / 2, R = 52
  const live = stage === 'kick' ? spin : TWO_PI * phi
  const ang = -live // SVG y is down; rotate counter-clockwise visually
  const px = cx + R * Math.cos(ang)
  const py = cy + R * Math.sin(ang)
  const baseX = cx + R * Math.cos(-TWO_PI * phi)
  const baseY = cy + R * Math.sin(-TWO_PI * phi)

  return (
    <div className="qrng-register">
      <div className="qrng-register-head">
        <span className="qrng-register-title">Eigenvalue e<sup>2πiφ</sup> on the unit circle</span>
        <span className="vqe-bond-readout">{(phi * 360).toFixed(0)}° · φ = {phi.toFixed(3)}</span>
      </div>
      <div className="vqe-molecule-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} className="qpe-phasor" role="img" aria-label="Eigenphase on the unit circle">
          {/* circle + axes */}
          <circle cx={cx} cy={cy} r={R} className="qpe-circle" />
          <line x1={cx - R - 8} y1={cy} x2={cx + R + 8} y2={cy} className="qpe-axis-line" />
          <line x1={cx} y1={cy - R - 8} x2={cx} y2={cy + R + 8} className="qpe-axis-line" />
          {/* target phase (faint) */}
          <line x1={cx} y1={cy} x2={baseX} y2={baseY} className="qpe-phasor-ghost" />
          {/* live phasor */}
          <line x1={cx} y1={cy} x2={px} y2={py} className="qpe-phasor-arm" />
          <circle cx={px} cy={py} r={6} className="vqe-marker-dot" />
          {/* swept arc */}
          <path d={arcPath(cx, cy, R - 14, 0, live)} className="qpe-arc" />
          {/* explanation text on the right */}
          <text x={150} y={42} className="qpe-note-title">{stageTitle(stage)}</text>
          <foreignObject x={150} y={52} width={162} height={92}>
            <div className="qpe-note-body">{stageBody(stage)}</div>
          </foreignObject>
        </svg>
      </div>
      <div className="qaoa-layer">
        <label className="qaoa-slider">
          <span>Rotate the eigenphase φ <strong>{phi.toFixed(3)}</strong></span>
          <input
            type="range" min="0" max="0.999" step="0.001"
            value={phi}
            onChange={(e) => onPhase(Number(e.target.value))}
          />
        </label>
      </div>
    </div>
  )
}

function stageTitle(stage) {
  return {
    idle: 'Hidden phase',
    super: 'Step 1 — superpose',
    kick: 'Step 2 — kickback',
    iqft: 'Step 3 — inverse QFT',
    done: 'Step 4 — measured',
  }[stage]
}
function stageBody(stage) {
  return {
    idle: 'U|u⟩ = e^{2πiφ}|u⟩. The phase is invisible to a direct look — QPE moves it somewhere measurable.',
    super: 'All t counting qubits go into an equal superposition, ready to absorb the phase.',
    kick: 'Controlled-U^{2ʲ} stamps the phase 2ʲφ onto qubit j — the binary weights of φ.',
    iqft: 'The inverse QFT turns those relative phases into an ordinary binary number.',
    done: 'Measuring the register reads φ as ŷ/2ᵗ. More qubits → more digits.',
  }[stage]
}

// SVG arc path from angle 0 to angle `a` (radians, screen-space, y-down)
function arcPath(cx, cy, r, a0, a1) {
  const sweep = Math.min(Math.abs(a1), TWO_PI * 0.999)
  const s = -a0
  const e = -sweep
  const x0 = cx + r * Math.cos(s), y0 = cy + r * Math.sin(s)
  const x1 = cx + r * Math.cos(e), y1 = cy + r * Math.sin(e)
  const large = sweep > Math.PI ? 1 : 0
  return `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`
}

// ---- measured-outcome histogram (the heart of the visualization) --------------
function OutcomeHistogram({ dist, t, peak, measured, stage }) {
  const N = 2 ** t
  const W = 620, H = 180, padL = 30, padB = 30, padT = 14
  const maxP = Math.max(...dist, 1e-6)
  const bw = (W - padL - 10) / N
  const yOf = (p) => padT + (1 - p / maxP) * (H - padT - padB)
  const revealed = stage === 'done' || stage === 'idle'

  return (
    <div className="qrng-register">
      <div className="qrng-register-head">
        <span className="qrng-register-title">Measurement outcome distribution P(y)</span>
        <span className="vqe-bond-readout">peak at y = {peak} · {(dist[peak] * 100).toFixed(1)}%</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="qpe-hist" role="img" aria-label="QPE outcome probabilities">
        {/* baseline */}
        <line x1={padL} y1={H - padB} x2={W - 6} y2={H - padB} className="qpe-axis-line" />
        {dist.map((p, y) => {
          const x = padL + y * bw
          const h = H - padB - yOf(p)
          const isPeak = y === peak
          const isMeasured = measured === y
          return (
            <g key={y}>
              <rect
                x={x + bw * 0.12}
                y={revealed ? yOf(p) : H - padB}
                width={bw * 0.76}
                height={revealed ? Math.max(h, 0) : 0}
                className={`qpe-bar${isPeak ? ' is-peak' : ''}${isMeasured ? ' is-measured' : ''}`}
              />
              {(isPeak || N <= 16) && (
                <text x={x + bw / 2} y={H - padB + 12} textAnchor="middle" className="qpe-bar-label">
                  {N <= 16 ? y : ''}
                </text>
              )}
            </g>
          )
        })}
        {/* peak callout */}
        {revealed && (
          <text
            x={Math.min(padL + peak * bw + bw / 2, W - 60)}
            y={Math.max(yOf(dist[peak]) - 6, padT + 8)}
            textAnchor="middle"
            className="qpe-peak-label"
          >
            ŷ = {peak}
          </text>
        )}
        <text x={padL} y={H - 6} className="vqe-axis">y = 0</text>
        <text x={W - 8} y={H - 6} className="vqe-axis" textAnchor="end">y = {N - 1}</text>
      </svg>
    </div>
  )
}

// ---- precision vs counting-qubits chart ---------------------------------------
function PrecisionChart({ phi, t }) {
  const W = 620, H = 110, padL = 36, padB = 26, padT = 12
  const ts = [2, 3, 4, 5, 6, 7, 8]
  // success probability = probability the nearest outcome lands within one bin
  const pts = ts.map((tt) => {
    const N = 2 ** tt
    const d = qpeDistribution(phi, tt)
    const y = bestOutcome(phi, tt)
    return { t: tt, p: d[y], err: Math.min(Math.abs(phi - y / N), 1 - Math.abs(phi - y / N)) }
  })
  const xOf = (i) => padL + (i / (ts.length - 1)) * (W - padL - 12)
  const yOf = (p) => padT + (1 - p) * (H - padT - padB)
  const path = 'M' + pts.map((d, i) => `${xOf(i).toFixed(1)},${yOf(d.p).toFixed(1)}`).join(' L')

  return (
    <div className="vqe-chart" style={{ width: '100%' }}>
      <span className="vqe-chart-title">Peak probability vs counting qubits</span>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Success probability versus number of counting qubits">
        <line x1={padL} y1={yOf(1)} x2={W - 10} y2={yOf(1)} className="vqe-ref-exact" />
        <text x={W - 12} y={yOf(1) + 12} className="vqe-ref-label" textAnchor="end">P = 1</text>
        <path d={path} className="vqe-curve" />
        {pts.map((d, i) => (
          <g key={d.t}>
            <circle
              cx={xOf(i)}
              cy={yOf(d.p)}
              r={d.t === t ? 6 : 3.4}
              className={d.t === t ? 'vqe-marker-dot' : 'vqe-converge-dot'}
            />
            <text x={xOf(i)} y={H - 8} textAnchor="middle" className="vqe-axis">{d.t}</text>
          </g>
        ))}
      </svg>
    </div>
  )
}
