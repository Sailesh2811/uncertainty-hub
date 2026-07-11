import { useMemo, useState } from 'react'
import { Cpu, Activity, Waves } from 'lucide-react'
import {
  idealMagnetization, noiseStrength, noisyExpectation, twoQubitGateCount,
} from '../../lib/research/errorMitigation.js'

// Trotterized transverse-field Ising dynamics — the "physics under test" in the
// utility experiment. Evolve H = −J Σ ZZ − h Σ X in Trotter steps and watch the
// average magnetization ⟨M⟩ both as a function of the drive angle θ_h (the Kim
// et al. sweep) and as dynamics across Trotter steps, with the noisy-device
// curve decaying away from the exact one.

const HALF_PI = Math.PI / 2
const N_OPTIONS = [6, 8, 10, 12]
const thetaJ = HALF_PI // RZZ(π/2): the Clifford entangler used in the experiment

export default function TrotterIsingLab() {
  const [n, setN] = useState(10)
  const [steps, setSteps] = useState(6)
  const [thetaH, setThetaH] = useState(0.6)
  const [errorRate, setErrorRate] = useState(0.005)

  // ⟨M⟩ vs drive angle θ_h (ideal + noisy device)
  const sweep = useMemo(() => {
    const pts = []
    const gates = twoQubitGateCount(n, steps)
    const gamma = noiseStrength(errorRate, gates)
    for (let i = 0; i <= 32; i++) {
      const th = (i / 32) * HALF_PI
      const ideal = idealMagnetization(n, steps, thetaJ, th)
      pts.push({ th, ideal, noisy: noisyExpectation(ideal, gamma, 1) })
    }
    return pts
  }, [n, steps, errorRate])

  // ⟨M⟩ dynamics vs Trotter step at the chosen θ_h
  const dynamics = useMemo(() => {
    const pts = []
    for (let t = 0; t <= steps; t++) {
      const gates = twoQubitGateCount(n, t)
      const gamma = noiseStrength(errorRate, gates)
      const ideal = idealMagnetization(n, t, thetaJ, thetaH)
      pts.push({ t, ideal, noisy: noisyExpectation(ideal, gamma, 1) })
    }
    return pts
  }, [n, steps, thetaH, errorRate])

  const gates = twoQubitGateCount(n, steps)
  const gamma = noiseStrength(errorRate, gates)
  const idealNow = idealMagnetization(n, steps, thetaJ, thetaH)
  const noisyNow = noisyExpectation(idealNow, gamma, 1)

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        The "utility" experiment runs <strong>Trotterized</strong> transverse-field Ising dynamics —{' '}
        <em>H = −J Σ Z<sub>i</sub>Z<sub>j</sub> − h Σ X<sub>i</sub></em> — on 100+ qubits, a circuit
        volume beyond brute-force simulation. Each Trotter step applies an <strong>RZZ</strong> layer on
        every bond then an <strong>RX(θ<sub>h</sub>)</strong> layer on every qubit. Here you run it
        exactly on a small lattice and watch the average magnetization ⟨M⟩ — and how hardware noise
        pulls the measured curve toward zero, the effect error mitigation must undo.
      </p>

      {/* controls */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Cpu size={13} style={{ verticalAlign: '-2px' }} /> Model & device</span>
          <span className="vqe-bond-readout">{gates} two-qubit gates · Γ = {gamma.toFixed(2)}</span>
        </div>
        <div className="rw-control-grid">
          <div className="rw-control">
            <span className="rw-control-label">Qubits n (ring)</span>
            <div className="bell-gate-row">
              {N_OPTIONS.map((q) => (
                <button key={q} type="button" className={`qaoa-pill${n === q ? ' is-on' : ''}`} onClick={() => setN(q)}>{q}</button>
              ))}
            </div>
          </div>
          <div className="rw-control">
            <span className="rw-control-label">Trotter steps = {steps}</span>
            <input type="range" min="1" max="12" step="1" value={steps} onChange={(e) => setSteps(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
          <div className="rw-control">
            <span className="rw-control-label">Drive angle θ_h = {(thetaH / HALF_PI).toFixed(2)}·(π/2)</span>
            <input type="range" min="0" max={HALF_PI} step="0.02" value={thetaH} onChange={(e) => setThetaH(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
          <div className="rw-control">
            <span className="rw-control-label">Error / 2-qubit gate = {(errorRate * 100).toFixed(2)}%</span>
            <input type="range" min="0" max="0.02" step="0.0005" value={errorRate} onChange={(e) => setErrorRate(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
        </div>
      </div>

      {/* Trotter layer schematic */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title">One Trotter step</span>
          <span className="vqe-bond-readout">RZZ bonds → RX(θ_h) sites</span>
        </div>
        <TrotterSchematic n={Math.min(n, 8)} />
      </div>

      {/* ⟨M⟩ vs θ_h */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Waves size={13} style={{ verticalAlign: '-2px' }} /> Magnetization vs drive angle θ_h</span>
          <span className="vqe-bond-readout">exact vs noisy device</span>
        </div>
        <CurveChart pts={sweep} xKey="th" xMax={HALF_PI} xLabel="drive angle θ_h (0 → π/2)"
          marker={thetaH} xTicks={[0, HALF_PI / 2, HALF_PI]} xTickLabels={['0', 'π/4', 'π/2']} />
      </div>

      {/* dynamics */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Activity size={13} style={{ verticalAlign: '-2px' }} /> Dynamics: ⟨M⟩ vs Trotter step</span>
          <span className="vqe-bond-readout">at θ_h = {(thetaH / HALF_PI).toFixed(2)}·(π/2)</span>
        </div>
        <CurveChart pts={dynamics} xKey="t" xMax={Math.max(1, steps)} xLabel="Trotter step" integerX />
        <div className="qaoa-scoreboard" style={{ marginTop: 12 }}>
          <div className="qaoa-stat is-good">
            <span className="qaoa-stat-label">Exact ⟨M⟩</span>
            <span className="qaoa-stat-value">{idealNow.toFixed(3)}</span>
            <span className="qaoa-stat-sub">noiseless truth</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Noisy device ⟨M⟩</span>
            <span className="qaoa-stat-value">{noisyNow.toFixed(3)}</span>
            <span className="qaoa-stat-sub">e^(−Γ)·⟨M⟩</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Suppression</span>
            <span className="qaoa-stat-value">{idealNow ? `${((1 - noisyNow / idealNow) * 100).toFixed(0)}%` : '—'}</span>
            <span className="qaoa-stat-sub">signal lost to noise</span>
          </div>
        </div>
        <p className="qrng-empty" style={{ marginTop: 8 }}>
          Noise multiplies every Pauli observable by e^(−Γ), Γ ∝ depth × error rate — so the measured
          signal decays exponentially with circuit volume. Recovering the exact value is the job of the
          error-mitigation tab (ZNE + PEC).
        </p>
      </div>
    </div>
  )
}

// --- Trotter-step schematic --------------------------------------------------

function TrotterSchematic({ n }) {
  const u = 40, pad = 30, top = 24
  const W = pad * 2 + (n - 1) * u + 60
  const H = n * 26 + 30
  const y = (q) => top + q * 26
  const xZZ = pad + 20, xRX = pad + 90

  return (
    <div className="vqe-chart" style={{ width: '100%', overflowX: 'auto' }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Trotter step" style={{ maxWidth: '100%' }}>
        {Array.from({ length: n }, (_, q) => (
          <g key={q}>
            <text x={8} y={y(q) + 4} className="vqe-axis">q{q}</text>
            <line x1={pad} y1={y(q)} x2={W - 8} y2={y(q)} className="rcs-wire" />
          </g>
        ))}
        {/* RZZ bonds (nearest-neighbour) */}
        {Array.from({ length: n - 1 }, (_, i) => (
          <g key={`zz${i}`}>
            <line x1={xZZ} y1={y(i)} x2={xZZ} y2={y(i + 1)} className="em-zz-line" />
            <circle cx={xZZ} cy={y(i)} r={3.4} className="em-zz-dot" />
            <circle cx={xZZ} cy={y(i + 1)} r={3.4} className="em-zz-dot" />
          </g>
        ))}
        <text x={xZZ} y={H - 6} textAnchor="middle" className="vqe-axis">RZZ</text>
        {/* RX(θ) boxes */}
        {Array.from({ length: n }, (_, q) => (
          <g key={`rx${q}`}>
            <rect x={xRX - 12} y={y(q) - 10} width={24} height={20} rx={4} className="em-rx-gate" />
            <text x={xRX} y={y(q) + 4} textAnchor="middle" className="em-rx-label">Rx</text>
          </g>
        ))}
        <text x={xRX} y={H - 6} textAnchor="middle" className="vqe-axis">RX(θ_h)</text>
      </svg>
    </div>
  )
}

// --- ideal-vs-noisy curve chart ---------------------------------------------

function CurveChart({ pts, xKey, xMax, xLabel, marker, integerX, xTicks, xTickLabels }) {
  const W = 620, H = 250, padL = 48, padR = 16, padT = 16, padB = 42
  const xOf = (x) => padL + (x / xMax) * (W - padL - padR)
  const yOf = (v) => padT + (1 - v) * (H - padT - padB) // M in [0,1]
  const line = (key) => 'M' + pts.map((p) => `${xOf(p[xKey]).toFixed(1)},${yOf(p[key]).toFixed(1)}`).join(' L')
  const ticks = xTicks || (integerX ? pts.map((p) => p[xKey]) : [0, xMax / 2, xMax])

  return (
    <div className="vqe-chart" style={{ width: '100%' }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={xLabel}>
        {[0, 0.25, 0.5, 0.75, 1].map((g) => (
          <g key={g}>
            <line x1={padL} y1={yOf(g)} x2={W - padR} y2={yOf(g)} className="qpe-axis-line" opacity="0.3" />
            <text x={padL - 8} y={yOf(g) + 4} textAnchor="end" className="vqe-axis">{g.toFixed(2)}</text>
          </g>
        ))}
        {marker != null && <line x1={xOf(marker)} y1={padT} x2={xOf(marker)} y2={H - padB} className="sc-threshold-line" />}
        {ticks.map((t, i) => (
          <text key={i} x={xOf(t)} y={H - 22} textAnchor="middle" className="vqe-axis">
            {xTickLabels ? xTickLabels[i] : (integerX ? t : t.toFixed(2))}
          </text>
        ))}
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} className="qpe-axis-line" />
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} className="qpe-axis-line" />
        <text x={(W + padL) / 2} y={H - 6} textAnchor="middle" className="vqe-axis">{xLabel}</text>
        <text x={16} y={H / 2} textAnchor="middle" className="vqe-axis" transform={`rotate(-90 16 ${H / 2})`}>⟨M⟩</text>
        <path d={line('noisy')} fill="none" stroke="var(--text-muted)" strokeWidth="2" strokeDasharray="5 4" />
        <path d={line('ideal')} fill="none" stroke="var(--_level-color)" strokeWidth="2.4" />
      </svg>
      <div className="qgan-legend">
        <span className="qgan-legend-item"><span className="qgan-swatch" style={{ background: 'var(--track-research)' }} /> exact</span>
        <span className="qgan-legend-item"><span className="em-legend-dash" /> noisy device</span>
      </div>
    </div>
  )
}
