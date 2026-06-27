import { useState } from 'react'
import RichMathText from '../RichMathText.jsx'
import MathText from '../MathText.jsx'

// Quantum Phase Estimation: a unitary U has eigenphase φ (U|u⟩ = e^{2πiφ}|u⟩).
// With n counting qubits, the register measures k with probability
//   P(k) = |(1/2ⁿ) Σ_j e^{2πi j (φ − k/2ⁿ)}|²  =  (sin(πNδ) / (N sin(πδ)))²,  δ = φ − k/N
// When φ is exactly k/2ⁿ the peak is a single spike; otherwise it spreads.
function probK(phi, k, n) {
  const N = 2 ** n
  const delta = phi - k / N
  const sinDen = Math.sin(Math.PI * delta)
  if (Math.abs(sinDen) < 1e-12) return 1 // delta → integer
  const num = Math.sin(Math.PI * N * delta)
  return (num / (N * sinDen)) ** 2
}

export default function PhaseEstimationLab() {
  const [phi, setPhi] = useState(0.3)
  const [n, setN] = useState(3)
  const N = 2 ** n

  const probs = Array.from({ length: N }, (_, k) => ({ k, p: probK(phi, k, n) }))
  const best = probs.reduce((a, b) => (b.p > a.p ? b : a), probs[0])
  const estimate = best.k / N
  const maxP = Math.max(...probs.map(p => p.p), 1e-9)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 6 }}>Interactive Lab</p>
        <h3 className="section-title">Quantum Phase Estimation</h3>
        <RichMathText as="p" style={{ margin: '8px 0 0', color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.7 }}>
          Set the true eigenphase φ and the number of counting qubits, then read the measurement
          distribution. The register collapses to the best n-bit estimate of φ — and adding qubits
          sharpens the peak.
        </RichMathText>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-end' }}>
          <div style={{ flex: 1, minWidth: 240 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span className="section-eyebrow">True phase <MathText value="\\phi" /></span>
              <span className="font-mono" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{phi.toFixed(3)}</span>
            </div>
            <input type="range" min={0} max={0.999} step={0.001} value={phi}
              onChange={e => setPhi(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--accent)' }} />
          </div>
          <div>
            <span className="section-eyebrow" style={{ display: 'block', marginBottom: 8 }}>Counting qubits</span>
            <div style={{ display: 'flex', gap: 6 }}>
              {[2, 3, 4, 5].map(v => (
                <button key={v} type="button" onClick={() => setN(v)}
                  style={{
                    padding: '6px 12px', borderRadius: 8, cursor: 'pointer',
                    fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 14,
                    border: `2px solid ${n === v ? 'var(--accent)' : 'var(--border)'}`,
                    background: n === v ? 'rgba(var(--accent-rgb),0.12)' : 'var(--surface-soft)',
                    color: n === v ? 'var(--accent-strong)' : 'var(--text-secondary)',
                  }}>{v}</button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 14 }}>Measurement distribution P(k)</p>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: N > 16 ? 2 : 4, height: 170, padding: '0 4px' }}>
          {probs.map(({ k, p }) => {
            const isBest = k === best.k
            return (
              <div key={k} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, minWidth: 0 }}>
                <div style={{ flex: 1, width: '100%', display: 'flex', alignItems: 'flex-end' }}>
                  <div style={{
                    width: '100%', height: `${(p / maxP) * 100}%`, minHeight: p > 0.001 ? 2 : 0,
                    borderRadius: '4px 4px 0 0',
                    background: isBest ? 'var(--accent)' : 'rgba(148,163,184,0.4)',
                    transition: 'height 0.3s',
                  }} />
                </div>
                {N <= 16 && (
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: isBest ? 'var(--accent-strong)' : 'var(--text-muted)' }}>
                    {k.toString(2).padStart(n, '0')}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <div className="section-grid" data-columns="2">
        <div className="value-card" style={{ textAlign: 'center' }}>
          <span className="value-label">Most likely estimate</span>
          <p className="font-mono" style={{ margin: '4px 0 0', fontSize: 22, fontWeight: 800, color: 'var(--accent-strong)' }}>
            {estimate.toFixed(3)}
          </p>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-secondary)' }}>= {best.k}/{N} ({best.k.toString(2).padStart(n, '0')})</p>
        </div>
        <div className="value-card" style={{ textAlign: 'center' }}>
          <span className="value-label">Peak probability</span>
          <p className="font-mono" style={{ margin: '4px 0 0', fontSize: 22, fontWeight: 800, color: 'var(--text-primary)' }}>
            {(best.p * 100).toFixed(1)}%
          </p>
          <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-secondary)' }}>error {Math.abs(estimate - phi).toFixed(3)}</p>
        </div>
      </div>
    </div>
  )
}
