import { useState, useEffect, useRef } from 'react'
import { Play, RotateCcw } from 'lucide-react'
import RichMathText from '../RichMathText.jsx'
import MathText from '../MathText.jsx'

// VQE on a single-qubit Hamiltonian H = a·Z + b·X.
// Ansatz |ψ(θ)⟩ = Ry(θ)|0⟩  →  E(θ) = a·cos θ + b·sin θ
// Ground-state energy = −√(a² + b²).
const A = 1.0
const B = 0.6
const GROUND = -Math.hypot(A, B)
const energy = (t) => A * Math.cos(t) + B * Math.sin(t)
const gradient = (t) => -A * Math.sin(t) + B * Math.cos(t)

const W = 460
const Hgt = 200
const PAD = 34
const T_MAX = 2 * Math.PI
const E_MIN = -1.4
const E_MAX = 1.4

function xPix(t) { return PAD + (t / T_MAX) * (W - 2 * PAD) }
function yPix(e) { return PAD + (1 - (e - E_MIN) / (E_MAX - E_MIN)) * (Hgt - 2 * PAD) }

export default function VqeLab() {
  const [theta, setTheta] = useState(0.6)
  const [optimizing, setOptimizing] = useState(false)
  const rafRef = useRef(null)

  useEffect(() => {
    if (!optimizing) return
    let t = theta
    const lr = 0.15
    const tick = () => {
      const g = gradient(t)
      t = t - lr * g
      setTheta(t)
      if (Math.abs(g) < 1e-3) {
        setOptimizing(false)
        return
      }
      rafRef.current = setTimeout(tick, 40)
    }
    rafRef.current = setTimeout(tick, 40)
    return () => clearTimeout(rafRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [optimizing])

  const e = energy(theta)
  const curve = Array.from({ length: 121 }, (_, i) => {
    const t = (i / 120) * T_MAX
    return `${xPix(t).toFixed(1)},${yPix(energy(t)).toFixed(1)}`
  }).join(' ')

  const gap = e - GROUND

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 6 }}>Interactive Lab</p>
        <h3 className="section-title">VQE Energy Minimization</h3>
        <RichMathText as="p" style={{ margin: '8px 0 0', color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.7 }}>
          Tune the ansatz angle θ to minimize the energy ⟨ψ(θ)|H|ψ(θ)⟩ of the Hamiltonian
          H = Z + 0.6·X, or let the classical optimizer descend to the ground state for you.
        </RichMathText>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 12 }}>Energy landscape <MathText value="E(\\theta)" /></p>
        <svg viewBox={`0 0 ${W} ${Hgt}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
          {/* ground line */}
          <line x1={PAD} y1={yPix(GROUND)} x2={W - PAD} y2={yPix(GROUND)} stroke="var(--accent)" strokeWidth="1.4" strokeDasharray="5 4" opacity="0.7" />
          <text x={W - PAD} y={yPix(GROUND) - 6} textAnchor="end" fill="var(--accent-strong)" fontFamily="var(--font-mono)" fontSize="11">ground = {GROUND.toFixed(3)}</text>
          {/* axis */}
          <line x1={PAD} y1={yPix(0)} x2={W - PAD} y2={yPix(0)} stroke="var(--border)" strokeWidth="1" />
          {/* curve */}
          <polyline points={curve} fill="none" stroke="#A855F7" strokeWidth="2.5" strokeLinecap="round" />
          {/* current point */}
          <line x1={xPix(theta)} y1={PAD} x2={xPix(theta)} y2={Hgt - PAD} stroke="var(--border)" strokeWidth="1" strokeDasharray="3 3" />
          <circle cx={xPix(theta)} cy={yPix(e)} r="7" fill="#FB923C" stroke="#FFFDF7" strokeWidth="2" />
          <text x={PAD} y={Hgt - 10} fill="var(--text-muted)" fontFamily="var(--font-mono)" fontSize="10">θ = 0</text>
          <text x={W - PAD} y={Hgt - 10} textAnchor="end" fill="var(--text-muted)" fontFamily="var(--font-mono)" fontSize="10">θ = 2π</text>
        </svg>

        <div style={{ marginTop: 8 }}>
          <input
            type="range" min={0} max={T_MAX} step={0.01} value={theta}
            onChange={e => { setOptimizing(false); setTheta(Number(e.target.value)) }}
            style={{ width: '100%', accentColor: 'var(--accent)' }}
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 12 }}>
          <button
            type="button"
            onClick={() => setOptimizing(true)}
            disabled={optimizing}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '8px 16px', borderRadius: 10, cursor: optimizing ? 'default' : 'pointer',
              border: '1px solid var(--accent)', background: 'var(--accent)',
              color: 'var(--text-inverse)', fontSize: 13, fontWeight: 700, opacity: optimizing ? 0.6 : 1,
            }}
          >
            <Play size={14} /> {optimizing ? 'Optimizing…' : 'Optimize'}
          </button>
          <button
            type="button"
            onClick={() => { setOptimizing(false); setTheta(0.6) }}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '8px 14px', borderRadius: 10, cursor: 'pointer',
              border: '1px solid var(--border)', background: 'var(--surface-soft)',
              color: 'var(--text-primary)', fontSize: 13, fontWeight: 600,
            }}
          >
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </div>

      <div className="section-grid" data-columns="2">
        <div className="value-card" style={{ textAlign: 'center' }}>
          <span className="value-label">Current energy <MathText value="E(\\theta)" /></span>
          <p className="font-mono" style={{ margin: '4px 0 0', fontSize: 24, fontWeight: 800, color: 'var(--text-primary)' }}>{e.toFixed(4)}</p>
        </div>
        <div className="value-card" style={{ textAlign: 'center' }}>
          <span className="value-label">Gap above ground</span>
          <p className="font-mono" style={{
            margin: '4px 0 0', fontSize: 24, fontWeight: 800,
            color: gap < 0.01 ? 'var(--accent-strong)' : '#EA580C',
          }}>{gap.toFixed(4)}</p>
        </div>
      </div>
    </div>
  )
}
