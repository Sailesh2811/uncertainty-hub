import { useState } from 'react'
import { ShieldCheck, Zap } from 'lucide-react'
import MathText from '../MathText.jsx'
import RichMathText from '../RichMathText.jsx'

// Interactive 3-qubit bit-flip code: encode one logical qubit into three
// physical qubits, inject an X error, read the syndrome, and correct it.
const QUBITS = [0, 1, 2]

// One syndrome-check readout cell. Module-scoped (depends only on its props) so
// it isn't recreated on every render.
function SyndromeBit({ label, value }) {
  return (
    <div className="value-card" style={{ textAlign: 'center' }}>
      <span className="value-label"><MathText value={label} /></span>
      <p className="font-mono" style={{
        margin: '4px 0 0', fontSize: 22, fontWeight: 800,
        color: value ? '#DB2777' : 'var(--text-primary)',
      }}>{value}</p>
    </div>
  )
}

export default function QecLab() {
  const [logical, setLogical] = useState(0)
  const [errorQubit, setErrorQubit] = useState(null)

  const encoded = [logical, logical, logical]
  const data = encoded.map((b, i) => (errorQubit === i ? b ^ 1 : b))

  // Stabilizer (parity) checks: Z0Z1 and Z1Z2
  const s1 = data[0] ^ data[1]
  const s2 = data[1] ^ data[2]

  let detected = null
  if (s1 === 1 && s2 === 0) detected = 0
  else if (s1 === 1 && s2 === 1) detected = 1
  else if (s1 === 0 && s2 === 1) detected = 2

  const corrected = data.map((b, i) => (i === detected ? b ^ 1 : b))
  const recovered = corrected[0]
  const success = corrected.every(b => b === logical)

  const QubitDot = ({ index }) => {
    const isError = errorQubit === index
    const isDetected = detected === index
    return (
      <button
        type="button"
        onClick={() => setErrorQubit(errorQubit === index ? null : index)}
        style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
          background: 'none', border: 'none', cursor: 'pointer',
        }}
      >
        <div style={{
          width: 56, height: 56, borderRadius: '50%',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 800,
          background: isError ? 'rgba(239,68,68,0.15)' : 'var(--surface-soft)',
          border: `2.5px solid ${isError ? '#EC4899' : isDetected ? 'var(--accent)' : 'var(--border)'}`,
          color: isError ? '#9D174D' : 'var(--text-primary)',
          transition: 'all 0.18s',
        }}>
          {data[index]}
        </div>
        <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>q{index}</span>
        {isError && <span style={{ fontSize: 10, fontWeight: 700, color: '#9D174D' }}>X error</span>}
      </button>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 6 }}>Interactive Lab</p>
        <h3 className="section-title">3-Qubit Bit-Flip Code</h3>
        <p style={{ margin: '8px 0 0', color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.7 }}>
          One logical qubit is encoded across three physical qubits. Click a qubit to inject a bit-flip (X)
          error, then watch the stabilizer checks locate it and correct it — without ever measuring the data itself.
        </p>
      </div>

      {/* Logical input */}
      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 10 }}>Logical state to protect</p>
        <div style={{ display: 'flex', gap: 10 }}>
          {[0, 1].map(v => (
            <button
              key={v}
              type="button"
              onClick={() => { setLogical(v); setErrorQubit(null) }}
              style={{
                padding: '9px 20px', borderRadius: 12, cursor: 'pointer',
                fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 15,
                border: `2px solid ${logical === v ? 'var(--accent)' : 'var(--border)'}`,
                background: logical === v ? 'rgba(var(--accent-rgb),0.12)' : 'var(--surface-soft)',
                color: logical === v ? 'var(--accent-strong)' : 'var(--text-secondary)',
              }}
            >
              <MathText value={`|${v}⟩_L`} />
            </button>
          ))}
          <RichMathText as="span" value={`→ encoded as |${logical}${logical}${logical}⟩`} style={{ alignSelf: 'center', marginLeft: 8, fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }} />
        </div>
      </div>

      {/* Qubits */}
      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 16 }}>Physical qubits (click to inject error)</p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 40, marginBottom: 10 }}>
          {QUBITS.map(i => <QubitDot key={i} index={i} />)}
        </div>
      </div>

      {/* Syndrome + result */}
      <div className="section-grid" data-columns="2">
        <div className="soft-panel p-4 md:p-5 h-full">
          <p className="section-eyebrow" style={{ marginBottom: 12 }}>Syndrome measurement</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <SyndromeBit label="Z₀Z₁" value={s1} />
            <SyndromeBit label="Z₁Z₂" value={s2} />
          </div>
          <p style={{ margin: '14px 0 0', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {detected === null
              ? 'Syndrome 00 — no error detected.'
              : `Syndrome ${s1}${s2} points to an error on q${detected}.`}
          </p>
        </div>

        <div className="soft-panel p-4 md:p-5 h-full">
          <p className="section-eyebrow" style={{ marginBottom: 12 }}>Correction</p>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px',
            borderRadius: 12,
            background: success ? 'rgba(6, 182, 212,0.08)' : 'rgba(239,68,68,0.08)',
            border: `1px solid ${success ? 'rgba(6, 182, 212,0.3)' : 'rgba(239,68,68,0.3)'}`,
          }}>
            {success ? <ShieldCheck size={24} color="var(--accent-strong)" /> : <Zap size={24} color="#EC4899" />}
            <div>
              <RichMathText as="p" value={`Recovered: |${corrected.join('')}⟩ → |${recovered}⟩_L`} className="font-mono" style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }} />
              <p style={{ margin: '4px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
                {success ? 'Logical state restored correctly.' : 'Uncorrectable (needs ≥2 errors).'}
              </p>
            </div>
          </div>
          <RichMathText as="p" style={{ margin: '14px 0 0', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6, fontStyle: 'italic' }}>
            A single bit-flip is always corrected. Two errors overwhelm the code — distance-3 protects against ⌊(3−1)/2⌋ = 1 error.
          </RichMathText>
        </div>
      </div>
    </div>
  )
}
