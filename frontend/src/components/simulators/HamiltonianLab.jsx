import { useState } from 'react'
import BlochSphere from '../BlochSphere'
import RichMathText from '../RichMathText.jsx'

// Single-qubit time evolution under H = X + Z.
// Exact: e^{-iHt} = cos(ωt) I − i sin(ωt) H/ω,  ω = √2.
// Trotter: (e^{-iX t/m} e^{-iZ t/m})^m  — approximate because X and Z don't commute.
const cx = (re, im = 0) => ({ re, im })
const cmul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re)
const cadd = (a, b) => cx(a.re + b.re, a.im + b.im)
const cabs2 = (a) => a.re * a.re + a.im * a.im

// e^{-iθX} applied to [c0,c1]
function expX(state, theta) {
  const c = Math.cos(theta), s = Math.sin(theta)
  const m = cx(0, -s) // -i sinθ
  return [
    cadd(cmul(cx(c), state[0]), cmul(m, state[1])),
    cadd(cmul(m, state[0]), cmul(cx(c), state[1])),
  ]
}
// e^{-iθZ} applied to [c0,c1]
function expZ(state, theta) {
  const eMinus = cx(Math.cos(theta), -Math.sin(theta))
  const ePlus = cx(Math.cos(theta), Math.sin(theta))
  return [cmul(eMinus, state[0]), cmul(ePlus, state[1])]
}

function exactState(t) {
  const w = Math.SQRT2
  const c = Math.cos(w * t), s = Math.sin(w * t)
  // alpha = c - i(1/ω)s ; beta = -i(1/ω)s   (H/ω = (X+Z)/√2, applied to |0⟩ gives [1,1]/√2)
  const alpha = cx(c, -(1 / w) * s)
  const beta = cx(0, -(1 / w) * s)
  return [alpha, beta]
}

function trotterState(t, m) {
  let state = [cx(1), cx(0)]
  const step = t / m
  for (let i = 0; i < m; i += 1) {
    state = expX(state, step)
    state = expZ(state, step)
  }
  return state
}

export default function HamiltonianLab() {
  const [t, setT] = useState(1.0)
  const [m, setM] = useState(4)

  const exact = exactState(t)
  const trotter = trotterState(t, m)
  const pExact = cabs2(exact[1])
  const pTrotter = cabs2(trotter[1])
  const error = Math.abs(pExact - pTrotter)

  const blochState = { alpha: { real: exact[0].re, imag: exact[0].im }, beta: { real: exact[1].re, imag: exact[1].im } }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="soft-panel p-4 md:p-5">
        <RichMathText as="p" style={{ margin: '8px 0 0', color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.7 }}>
          A qubit starting in |0⟩ evolves under H = X + Z. Slide time t to watch the state precess on the
          Bloch sphere, and change the number of Trotter steps to see how the digital approximation
          converges to the exact evolution.
        </RichMathText>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <div style={{ marginBottom: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span className="section-eyebrow">Evolution time t</span>
            <span className="font-mono" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{t.toFixed(2)}</span>
          </div>
          <input type="range" min={0} max={2 * Math.PI} step={0.01} value={t}
            onChange={e => setT(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--accent)' }} />
        </div>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span className="section-eyebrow">Trotter steps m</span>
            <span className="font-mono" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{m}</span>
          </div>
          <input type="range" min={1} max={20} step={1} value={m}
            onChange={e => setM(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--accent)' }} />
        </div>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 14 }}>Exact state on the Bloch sphere</p>
        {/* auto-fit rather than lg:grid-cols-2 — that breakpoint keys off the
            viewport, but this lab renders inside the lesson's right rail, which
            is under 500px on a 1512px screen. The wide-window case therefore
            forced two columns into a container half that size. */}
        <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
          <BlochSphere state={blochState} sourceLabel="|ψ(t)⟩" stateLabel="|ψ(t)⟩" showDetails={false} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="value-card" style={{ textAlign: 'center' }}>
              <span className="value-label">P(1) — exact</span>
              <p className="font-mono" style={{ margin: '4px 0 0', fontSize: 22, fontWeight: 800, color: 'var(--accent-strong)' }}>{(pExact * 100).toFixed(1)}%</p>
            </div>
            <div className="value-card" style={{ textAlign: 'center' }}>
              <span className="value-label">P(1) — {m}-step Trotter</span>
              <p className="font-mono" style={{ margin: '4px 0 0', fontSize: 22, fontWeight: 800, color: 'var(--text-primary)' }}>{(pTrotter * 100).toFixed(1)}%</p>
            </div>
            <div className="value-card" style={{ textAlign: 'center' }}>
              <span className="value-label">Trotter error</span>
              <p className="font-mono" style={{ margin: '4px 0 0', fontSize: 20, fontWeight: 800, color: error < 0.01 ? 'var(--accent-strong)' : '#DB2777' }}>{error.toFixed(4)}</p>
              <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>shrinks as m grows</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
