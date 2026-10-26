import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import { hhlRun, matrixFromEigen, successAt } from '../../lib/quantum/hhlLesson.js'

/*
 * The linear system lab: HHL on a 2×2 system, simulated exactly.
 *
 * The reader sets the two eigenvalues of A (eigenvectors fixed at −45° and
 * 45°, so the sliders set κ directly), the direction of b, the number of
 * phase estimation register qubits and the constant C. The evolution time is
 * t = π/2, so register value y reads the eigenvalue 4y/2ⁿ. The lab shows the
 * eigen decomposition of b, the register distribution after phase
 * estimation, the probability that the ancilla reads 1, the kept state
 * against the normalised classical solution, and the ideal success
 * probability against κ for this b with C = λ_min.
 *
 * Every number comes from lib/quantum/hhlLesson.js (hhlRun), which uses the
 * phase estimation of the project's lib/quantum/hhl.js.
 */

const T = Math.PI / 2

const Fact = ({ label, children }) => (
  <div>
    <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
    <dd className="font-mono" style={{ margin: 0 }}>{children}</dd>
  </div>
)

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: '12px 0 0', fontSize: 13 }
const fmt = (v) => `${v < -5e-4 ? '−' : ''}${Math.abs(v).toFixed(3)}`
const pair = (v) => `(${fmt(v[0])}, ${fmt(v[1])})`

function Dial({ label, value, min, max, step, onChange, aria, show }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 150 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={show} style={{ flex: 1, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 44, textAlign: 'right' }}>{show}</span>
    </label>
  )
}

function RegisterBars({ run }) {
  const W = 300
  const H = 110
  const P = 22
  const bw = (W - 2 * P) / run.N
  const sy = (v) => H - P - (H - 2 * P) * v
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: 360, width: '100%', display: 'block', margin: '0 auto' }}
      aria-label={`Register distribution over ${run.N} values after phase estimation.`}>
      <line x1={P} y1={H - P} x2={W - P} y2={H - P} stroke="var(--border)" />
      {run.register.map((p, y) => (
        <g key={y}>
          <rect x={P + y * bw + 1} y={sy(p)} width={Math.max(1, bw - 2)} height={sy(0) - sy(p)} fill="var(--accent)" />
          {run.N <= 16 && (
            <text x={P + (y + 0.5) * bw} y={H - P + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">
              {Number(run.readings[y].toFixed(2))}
            </text>
          )}
        </g>
      ))}
      <text x={W / 2} y={H - 2} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">eigenvalue read from the register</text>
    </svg>
  )
}

function KappaCurve({ kappa, wMin }) {
  const W = 300
  const H = 120
  const P = 26
  const KMAX = 16
  const sx = (k) => P + (W - 2 * P) * ((k - 1) / (KMAX - 1))
  const sy = (p) => H - P - (H - 2 * P) * p
  const pts = []
  for (let k = 1; k <= KMAX + 1e-9; k += 0.25) pts.push(`${sx(k).toFixed(1)},${sy(successAt(k, wMin)).toFixed(1)}`)
  const worst = []
  for (let k = 1; k <= KMAX + 1e-9; k += 0.25) worst.push(`${sx(k).toFixed(1)},${sy(successAt(k, 0)).toFixed(1)}`)
  const kk = Math.min(kappa, KMAX)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: 360, width: '100%', display: 'block', margin: '0 auto' }}
      aria-label={`Ideal success probability against kappa for this b with C equal to the smallest eigenvalue. At kappa ${kappa.toFixed(2)} it is ${successAt(kappa, wMin).toFixed(3)}.`}>
      <line x1={P} y1={H - P} x2={W - P} y2={H - P} stroke="var(--border)" />
      <line x1={P} y1={P / 2} x2={P} y2={H - P} stroke="var(--border)" />
      {[1, 4, 8, 12, 16].map((k) => (
        <text key={k} x={sx(k)} y={H - P + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{k}</text>
      ))}
      <text x={P - 4} y={sy(1) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">1</text>
      <text x={P - 4} y={sy(0) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">0</text>
      <polyline points={worst.join(' ')} fill="none" stroke="var(--border-strong)" strokeDasharray="4 3" />
      <polyline points={pts.join(' ')} fill="none" stroke="var(--accent)" strokeWidth="2" />
      <circle cx={sx(kk)} cy={sy(successAt(kk, wMin))} r="4.5" fill="var(--signal)" />
      <text x={W / 2} y={H - 2} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">condition number κ (dashed: 1/κ²)</text>
    </svg>
  )
}

export default function LinearSystemLab({ lesson }) {
  const [l1, setL1] = useState(1)
  const [l2, setL2] = useState(3)
  const [deg, setDeg] = useState(0)
  const [n, setN] = useState(2)
  const [C, setC] = useState(1)

  const th = (deg * Math.PI) / 180
  const b = [Math.cos(th), Math.sin(th)]
  const A = matrixFromEigen(l1, l2)
  const run = hhlRun(A, b, { n, t: T, C })
  const lamMin = run.lam[0]
  const wMin = run.beta[0] ** 2
  const clipped = C > lamMin + 1e-9

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Predict the success probability or the fidelity before you move a slider, then read it." />

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Dial label="Eigenvalue λ₁ (along −45°)" value={l1} min={0.25} max={3.75} step={0.25} onChange={setL1} aria="Eigenvalue lambda 1" show={l1.toFixed(2)} />
        <Dial label="Eigenvalue λ₂ (along 45°)" value={l2} min={0.25} max={3.75} step={0.25} onChange={setL2} aria="Eigenvalue lambda 2" show={l2.toFixed(2)} />
        <Dial label="Angle of b" value={deg} min={0} max={180} step={15} onChange={setDeg} aria="Angle of b" show={`${deg}°`} />
        <Dial label="Register qubits n" value={n} min={1} max={5} step={1} onChange={setN} aria="Register qubits n" show={`${n}`} />
        <Dial label="Constant C" value={C} min={0.25} max={2} step={0.25} onChange={setC} aria="Constant C" show={C.toFixed(2)} />
        <button type="button" className="btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setC(lamMin)}>
          Set C to the smallest eigenvalue
        </button>
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
          Time t = π/2, so the register reads eigenvalues on a grid of step {(4 / run.N).toFixed(3)} from 0 up to 4.
        </p>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ margin: 0 }}>Eigen decomposition</p>
        <dl style={facts}>
          <Fact label="A">[[{fmt(A[0][0])}, {fmt(A[0][1])}], [{fmt(A[1][0])}, {fmt(A[1][1])}]]</Fact>
          <Fact label="κ">{run.kappa.toFixed(3)}</Fact>
          <Fact label="β on smaller λ">{fmt(run.beta[0])}</Fact>
          <Fact label="β on larger λ">{fmt(run.beta[1])}</Fact>
        </dl>

        <p className="section-eyebrow" style={{ margin: '16px 0 4px' }}>Register after phase estimation</p>
        <RegisterBars run={run} />
      </div>

      <div className="soft-panel p-4 md:p-5">
        <dl style={{ ...facts, margin: 0 }}>
          <Fact label="P(ancilla 1)">{run.pAnc.toFixed(3)}</Fact>
          <Fact label="Runs per success">{run.pAnc > 1e-9 ? (1 / run.pAnc).toFixed(1) : 'none'}</Fact>
          <Fact label="Output state">{pair(run.out)}</Fact>
          <Fact label="Classical |x⟩">{pair(run.xState)}</Fact>
          <Fact label="Fidelity">{run.fidelity.toFixed(3)}</Fact>
        </dl>
        {clipped && (
          <p style={{ margin: '10px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
            C is above the smallest eigenvalue, so the rotation is clipped at amplitude 1 there.
          </p>
        )}

        <p className="section-eyebrow" style={{ margin: '16px 0 4px' }}>Ideal success against <span style={{ textTransform: 'none' }}>κ</span>, this b, C = smaller <span style={{ textTransform: 'none' }}>λ</span></p>
        <KappaCurve kappa={run.kappa} wMin={wMin} />
        <SettledReadout text={`Kappa ${run.kappa.toFixed(3)}, ${n} register qubits, C ${C.toFixed(2)}: ancilla success ${run.pAnc.toFixed(3)}, fidelity ${run.fidelity.toFixed(3)}.`} />
      </div>
    </div>
  )
}
