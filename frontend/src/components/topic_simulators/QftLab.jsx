import { useState } from 'react'
import MathText from '../MathText.jsx'
import RichMathText from '../RichMathText.jsx'

// QFT of a computational basis state |x⟩ on n qubits:
//   QFT|x⟩ = (1/√N) Σ_k e^{2πi·x·k/N} |k⟩
// Every output amplitude has equal magnitude 1/√N; the information lives
// entirely in the phases, which wind around x times across the register.
export default function QftLab() {
  const [n, setN] = useState(3)
  const N = 2 ** n
  const [xRaw, setXraw] = useState(1)
  const x = Math.min(Math.max(0, xRaw), N - 1)

  function setX(v) { setXraw(Math.max(0, Math.min(v, N - 1))) }

  const mag = 1 / Math.sqrt(N)
  const outputs = Array.from({ length: N }, (_, k) => {
    let phaseDeg = ((360 * x * k) / N) % 360
    if (phaseDeg < 0) phaseDeg += 360
    return { k, phaseDeg }
  })

  const cell = (o) => {
    const rad = (o.phaseDeg * Math.PI) / 180
    const ax = Math.cos(rad - Math.PI / 2) * 13
    const ay = Math.sin(rad - Math.PI / 2) * 13
    return (
      <div key={o.k} style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
        padding: '10px 4px', borderRadius: 10, background: 'var(--surface-soft)', border: '1px solid var(--border)',
      }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>
          <MathText value={`|${o.k.toString(2).padStart(n, '0')}⟩`} />
        </span>
        <svg width="34" height="34" viewBox="-17 -17 34 34">
          <circle cx="0" cy="0" r="15" fill="none" stroke="var(--border)" strokeWidth="1" />
          <line x1="0" y1="0" x2={ax.toFixed(1)} y2={ay.toFixed(1)}
            stroke={`hsl(${o.phaseDeg}, 70%, 50%)`} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="0" cy="0" r="2" fill="var(--text-primary)" />
        </svg>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-secondary)' }}>
          {Math.round(o.phaseDeg)}°
        </span>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 6 }}>Interactive Lab</p>
        <h3 className="section-title">Quantum Fourier Transform Visualizer</h3>
        <RichMathText as="p" style={{ margin: '8px 0 0', color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.7 }}>
          The QFT turns a basis state |x⟩ into a uniform superposition where every amplitude shares the
          magnitude 1/√N but carries a different phase. The phases wind around exactly <strong>x</strong> times —
          encoding x as a frequency. Change x and watch the phase arrows rotate.
        </RichMathText>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'center' }}>
          <div>
            <span className="section-eyebrow" style={{ display: 'block', marginBottom: 8 }}>Qubits</span>
            <div style={{ display: 'flex', gap: 6 }}>
              {[2, 3, 4].map(v => (
                <button key={v} type="button" onClick={() => { setN(v); setXraw(1) }}
                  style={{
                    padding: '6px 14px', borderRadius: 8, cursor: 'pointer',
                    fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 14,
                    border: `2px solid ${n === v ? 'var(--accent)' : 'var(--border)'}`,
                    background: n === v ? 'rgba(var(--accent-rgb),0.12)' : 'var(--surface-soft)',
                    color: n === v ? 'var(--accent-strong)' : 'var(--text-secondary)',
                  }}>{v}</button>
              ))}
            </div>
          </div>
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span className="section-eyebrow">Input <MathText value="|x⟩" /></span>
              <span className="font-mono" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                <MathText value={`x = ${x} = |${x.toString(2).padStart(n, '0')}⟩`} />
              </span>
            </div>
            <input type="range" min={0} max={N - 1} step={1} value={x}
              onChange={e => setX(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--accent)' }} />
          </div>
        </div>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 6 }}>Output state <MathText value="QFT|x⟩" /> — phase per basis</p>
        <RichMathText as="p" value={`All magnitudes equal 1/√N ≈ ${mag.toFixed(3)}. Arrow direction = phase, color = phase hue.`} style={{ margin: '0 0 16px', fontSize: 13, color: 'var(--text-secondary)' }} />
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(N, 8)}, 1fr)`, gap: 8 }}>
          {outputs.map(cell)}
        </div>
      </div>
    </div>
  )
}
