import { useMemo, useState } from 'react'
import { SlidersHorizontal, TrendingUp, Layers, RefreshCw } from 'lucide-react'
import {
  idealMagnetization, twoQubitGateCount, noiseStrength, noisyExpectation,
  measureNoisyPoints, zneLinear, zneExponential, shotSigma, pecEstimate, pecOverhead,
} from '../../lib/research/errorMitigation.js'

// Error-mitigation studio: recover the exact observable from a noisy device with
//   * Zero-Noise Extrapolation (ZNE) — measure at amplified noise λ = 1,2,3…,
//     extrapolate to λ = 0 (linear = biased for exp decay, exponential = unbiased);
//   * Probabilistic Error Cancellation (PEC) — quasi-probability inversion that is
//     unbiased but pays a sampling overhead γ² = e^{2Γ}.
// The two together expose the central near-term trade-off: bias vs variance vs cost.

const HALF_PI = Math.PI / 2
const LAMBDAS = [1, 1.5, 2, 2.5, 3]

export default function ErrorMitigationStudio() {
  const [n, setN] = useState(10)
  const [steps, setSteps] = useState(8)
  const [thetaH, setThetaH] = useState(0.6)
  const [errorRate, setErrorRate] = useState(0.006)
  const [shots, setShots] = useState(8000)
  const [seed, setSeed] = useState(1)

  const R = useMemo(() => {
    const thetaJ = HALF_PI
    const ideal = idealMagnetization(n, steps, thetaJ, thetaH)
    const gates = twoQubitGateCount(n, steps)
    const gamma = noiseStrength(errorRate, gates)
    const points = measureNoisyPoints(ideal, gamma, LAMBDAS, shots, seed)
    const zLin = zneLinear(points)
    const zExp = zneExponential(points)
    const pec = pecEstimate(ideal, gamma, shots, seed + 7)
    const unmitVal = noisyExpectation(ideal, gamma, 1)
    return {
      ideal, gates, gamma, points, zLin, zExp, pec,
      unmit: { value: unmitVal, sigma: shotSigma(unmitVal, shots) },
    }
  }, [n, steps, thetaH, errorRate, shots, seed])

  const overhead = pecOverhead(R.gamma)

  return (
    <div className="qrng-lab">
      <p className="qrng-lab-intro">
        A noisy device reports <em>e^(−Γ)·⟨O⟩</em> instead of the true observable. Two mitigation
        strategies undo this without any error correction. <strong>ZNE</strong> deliberately{' '}
        <em>amplifies</em> the noise (λ = 1, 2, 3…), then extrapolates the trend back to zero noise.{' '}
        <strong>PEC</strong> learns the noise channel and inverts it by sampling a signed
        quasi-probability — unbiased, but at an exponential <em>sampling overhead</em> γ² = e^(2Γ).
        Both are the tools behind "utility before fault tolerance."
      </p>

      {/* operating point */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><SlidersHorizontal size={13} style={{ verticalAlign: '-2px' }} /> Operating point</span>
          <span className="vqe-bond-readout">{R.gates} gates · Γ = {R.gamma.toFixed(2)} · γ² = {overhead.toFixed(1)}</span>
        </div>
        <div className="rw-control-grid">
          <div className="rw-control">
            <span className="rw-control-label">Qubits n</span>
            <div className="bell-gate-row">
              {[6, 8, 10, 12].map((q) => (
                <button key={q} type="button" className={`qaoa-pill${n === q ? ' is-on' : ''}`} onClick={() => setN(q)}>{q}</button>
              ))}
            </div>
          </div>
          <div className="rw-control">
            <span className="rw-control-label">Trotter steps = {steps}</span>
            <input type="range" min="2" max="14" step="1" value={steps} onChange={(e) => setSteps(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
          <div className="rw-control">
            <span className="rw-control-label">Drive θ_h = {(thetaH / HALF_PI).toFixed(2)}·(π/2)</span>
            <input type="range" min="0.1" max={HALF_PI - 0.05} step="0.02" value={thetaH} onChange={(e) => setThetaH(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
          <div className="rw-control">
            <span className="rw-control-label">Error / 2q gate = {(errorRate * 100).toFixed(2)}%</span>
            <input type="range" min="0.001" max="0.02" step="0.0005" value={errorRate} onChange={(e) => setErrorRate(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
          <div className="rw-control">
            <span className="rw-control-label">Shots = {shots.toLocaleString()}</span>
            <input type="range" min="1000" max="40000" step="1000" value={shots} onChange={(e) => setShots(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
          <div className="rw-control">
            <span className="rw-control-label">Measurement run</span>
            <div className="qrng-control-btns">
              <button type="button" className="qrng-btn-ghost" onClick={() => setSeed((s) => s + 1)}>
                <RefreshCw size={14} /> Resample shots (#{seed})
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ZNE */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><TrendingUp size={13} style={{ verticalAlign: '-2px' }} /> Zero-noise extrapolation</span>
          <span className="vqe-bond-readout">amplify noise λ, extrapolate to 0</span>
        </div>
        <ZNEChart R={R} />
        <div className="qaoa-scoreboard" style={{ marginTop: 12 }}>
          <div className="qaoa-stat is-good">
            <span className="qaoa-stat-label">Exact ⟨M⟩</span>
            <span className="qaoa-stat-value">{R.ideal.toFixed(3)}</span>
            <span className="qaoa-stat-sub">target</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Unmitigated (λ=1)</span>
            <span className="qaoa-stat-value">{R.unmit.value.toFixed(3)}</span>
            <span className="qaoa-stat-sub">bias {(R.unmit.value - R.ideal).toFixed(3)}</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">ZNE linear</span>
            <span className="qaoa-stat-value">{R.zLin.value.toFixed(3)}</span>
            <span className="qaoa-stat-sub">bias {(R.zLin.value - R.ideal).toFixed(3)}</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">ZNE exponential</span>
            <span className="qaoa-stat-value">{R.zExp.value.toFixed(3)}</span>
            <span className="qaoa-stat-sub">bias {(R.zExp.value - R.ideal).toFixed(3)}</span>
          </div>
        </div>
      </div>

      {/* PEC + comparison */}
      <div className="qrng-register">
        <div className="qrng-register-head">
          <span className="qrng-register-title"><Layers size={13} style={{ verticalAlign: '-2px' }} /> Method comparison & PEC overhead</span>
          <span className="vqe-bond-readout">PEC sampling overhead γ² = {overhead.toFixed(1)}×</span>
        </div>
        <ComparisonChart R={R} />
        <div className="qaoa-scoreboard" style={{ marginTop: 12 }}>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">PEC estimate</span>
            <span className="qaoa-stat-value">{R.pec.value.toFixed(3)}</span>
            <span className="qaoa-stat-sub">unbiased mean</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">PEC error bar ±</span>
            <span className="qaoa-stat-value">{R.pec.sigma.toFixed(3)}</span>
            <span className="qaoa-stat-sub">√γ² larger than raw</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Shots for PEC parity</span>
            <span className="qaoa-stat-value">{Math.round(overhead).toLocaleString()}×</span>
            <span className="qaoa-stat-sub">to match raw variance</span>
          </div>
          <div className="qaoa-stat">
            <span className="qaoa-stat-label">Best mitigated bias</span>
            <span className="qaoa-stat-value">{Math.min(Math.abs(R.zExp.value - R.ideal), Math.abs(R.pec.value - R.ideal)).toFixed(3)}</span>
            <span className="qaoa-stat-sub">vs {Math.abs(R.unmit.value - R.ideal).toFixed(3)} raw</span>
          </div>
        </div>
        <p className="qrng-empty" style={{ marginTop: 8 }}>
          <strong>The trade-off:</strong> ZNE is cheap (a few noise levels) but its extrapolation adds
          variance and keeps a small model bias; PEC is unbiased but its cost γ² = e^(2Γ) explodes with
          circuit volume. Push the error rate and depth up and watch the PEC overhead run away — that is
          why utility-scale runs blend both and validate against classical baselines.
        </p>
      </div>
    </div>
  )
}

// --- ZNE extrapolation chart -------------------------------------------------

function ZNEChart({ R }) {
  const W = 620, H = 260, padL = 48, padR = 16, padT = 16, padB = 42
  const xMax = 3.3
  const xOf = (lam) => padL + (lam / xMax) * (W - padL - padR)
  const vals = [...R.points.map((p) => p.value), R.ideal, R.zLin.value, R.zExp.value]
  const yMax = Math.max(0.05, ...vals) * 1.1
  const yOf = (v) => padT + (1 - v / yMax) * (H - padT - padB)

  const linLine = `M${xOf(0)},${yOf(R.zLin.value)} L${xOf(3)},${yOf(R.zLin.value + R.zLin.slope * 3)}`
  const expPts = []
  for (let i = 0; i <= 30; i++) {
    const lam = (i / 30) * 3
    const v = R.zExp.value * Math.exp(-(R.zExp.rate || 0) * lam)
    expPts.push(`${xOf(lam).toFixed(1)},${yOf(v).toFixed(1)}`)
  }

  return (
    <div className="vqe-chart" style={{ width: '100%' }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="ZNE extrapolation">
        {[0, 0.25, 0.5, 0.75, 1].map((g) => (
          <g key={g}>
            <line x1={padL} y1={yOf(g * yMax)} x2={W - padR} y2={yOf(g * yMax)} className="qpe-axis-line" opacity="0.3" />
            <text x={padL - 8} y={yOf(g * yMax) + 4} textAnchor="end" className="vqe-axis">{(g * yMax).toFixed(2)}</text>
          </g>
        ))}
        {[0, 1, 2, 3].map((l) => <text key={l} x={xOf(l)} y={H - 22} textAnchor="middle" className="vqe-axis">{l}</text>)}
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} className="qpe-axis-line" />
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} className="qpe-axis-line" />
        <text x={(W + padL) / 2} y={H - 6} textAnchor="middle" className="vqe-axis">noise scale factor λ</text>
        <text x={16} y={H / 2} textAnchor="middle" className="vqe-axis" transform={`rotate(-90 16 ${H / 2})`}>⟨M⟩</text>

        {/* ideal reference */}
        <line x1={padL} y1={yOf(R.ideal)} x2={W - padR} y2={yOf(R.ideal)} className="em-ideal-line" />
        <text x={W - padR - 4} y={yOf(R.ideal) - 5} textAnchor="end" className="vqe-axis">exact</text>

        {/* extrapolation curves */}
        <path d={linLine} className="em-fit-linear" />
        <path d={'M' + expPts.join(' L')} className="em-fit-exp" />

        {/* measured points */}
        {R.points.map((p, i) => <circle key={i} cx={xOf(p.lambda)} cy={yOf(p.value)} r={4} className="em-point" />)}
        {/* extrapolated estimates at λ=0 */}
        <circle cx={xOf(0)} cy={yOf(R.zLin.value)} r={5} className="em-est-linear" />
        <circle cx={xOf(0)} cy={yOf(R.zExp.value)} r={5} className="em-est-exp" />
      </svg>
      <div className="qgan-legend">
        <span className="qgan-legend-item"><span className="em-point-dot" /> measured at λ</span>
        <span className="qgan-legend-item"><span className="em-legend-linear" /> linear fit → λ=0</span>
        <span className="qgan-legend-item"><span className="em-legend-exp" /> exponential fit → λ=0</span>
        <span className="qgan-legend-item"><span className="em-legend-ideal" /> exact</span>
      </div>
    </div>
  )
}

// --- method comparison bars (with error bars) -------------------------------

function ComparisonChart({ R }) {
  const W = 620, H = 200, padL = 130, padR = 40, padT = 14, padB = 30
  const rows = [
    { label: 'Unmitigated', v: R.unmit.value, s: R.unmit.sigma, cls: 'em-bar-raw' },
    { label: 'ZNE (linear)', v: R.zLin.value, s: R.unmit.sigma * 1.6, cls: 'em-bar-zne' },
    { label: 'ZNE (exp)', v: R.zExp.value, s: R.unmit.sigma * 2.2, cls: 'em-bar-zne' },
    { label: 'PEC', v: R.pec.value, s: R.pec.sigma, cls: 'em-bar-pec' },
  ]
  const yMax = Math.max(0.05, R.ideal, ...rows.map((r) => r.v + r.s)) * 1.1
  const barW = (W - padL - padR) / rows.length - 18
  const xOf = (i) => padL + i * ((W - padL - padR) / rows.length) + 9
  const yOf = (v) => padT + (1 - v / yMax) * (H - padT - padB)

  return (
    <div className="vqe-chart" style={{ width: '100%' }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Method comparison">
        {/* ideal band */}
        <line x1={padL - 6} y1={yOf(R.ideal)} x2={W - padR} y2={yOf(R.ideal)} className="em-ideal-line" />
        <text x={padL - 10} y={yOf(R.ideal) + 4} textAnchor="end" className="vqe-axis">exact {R.ideal.toFixed(2)}</text>
        {rows.map((r, i) => {
          const x = xOf(i)
          return (
            <g key={r.label}>
              <rect x={x} y={yOf(Math.max(0, r.v))} width={barW} height={Math.abs(yOf(0) - yOf(Math.max(0, r.v)))} rx={4} className={r.cls} />
              {/* error bar */}
              <line x1={x + barW / 2} y1={yOf(r.v - r.s)} x2={x + barW / 2} y2={yOf(r.v + r.s)} className="em-errbar" />
              <line x1={x + barW / 2 - 5} y1={yOf(r.v + r.s)} x2={x + barW / 2 + 5} y2={yOf(r.v + r.s)} className="em-errbar" />
              <line x1={x + barW / 2 - 5} y1={yOf(r.v - r.s)} x2={x + barW / 2 + 5} y2={yOf(r.v - r.s)} className="em-errbar" />
              <text x={x + barW / 2} y={H - 16} textAnchor="middle" className="vqe-axis">{r.label}</text>
              <text x={x + barW / 2} y={yOf(r.v + r.s) - 6} textAnchor="middle" className="vqe-axis">{r.v.toFixed(2)}</text>
            </g>
          )
        })}
        <line x1={padL - 6} y1={yOf(0)} x2={W - padR} y2={yOf(0)} className="qpe-axis-line" />
      </svg>
    </div>
  )
}
