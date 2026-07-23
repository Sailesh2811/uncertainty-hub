import { useMemo, useState } from 'react'
import { Link2, Play, RotateCcw } from 'lucide-react'
import MathText from '../MathText.jsx'
import ProbabilityChart from '../ProbabilityChart.jsx'

const STEPS = [
  { title: 'Start separately', state: '|00\\rangle', note: 'Both qubits have definite, independent values.' },
  { title: 'Create superposition', state: '(|00\\rangle + |10\\rangle)/\\sqrt{2}', note: 'H makes qubit A uncertain; qubit B is still 0.' },
  { title: 'Link the qubits', state: '(|00\\rangle + |11\\rangle)/\\sqrt{2}', note: 'CNOT stores the information in the relationship between A and B.' },
]

function Qubit({ label, value, linked }) {
  return (
    <div style={{ display: 'grid', placeItems: 'center', gap: 6 }}>
      <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{label}</span>
      <div style={{
        width: 70, height: 70, borderRadius: '50%', display: 'grid', placeItems: 'center',
        background: linked ? 'rgba(var(--accent-rgb),0.14)' : 'var(--surface-soft)',
        border: `2px solid ${linked ? 'var(--accent)' : 'var(--border)'}`,
        color: linked ? 'var(--accent-strong)' : 'var(--text-primary)', fontWeight: 800,
      }}><MathText value={value} /></div>
    </div>
  )
}

export default function EntanglementExplorer() {
  const [step, setStep] = useState(0)
  const [prediction, setPrediction] = useState(null)
  const [counts, setCounts] = useState(null)
  const linked = step === 2

  const probabilities = useMemo(() => linked ? { '00': 0.5, '11': 0.5 } : step === 1 ? { '00': 0.5, '10': 0.5 } : { '00': 1 }, [step, linked])

  function advance() {
    setStep(current => Math.min(current + 1, 2))
    setCounts(null)
  }

  function measure(shots = 100) {
    let zeros = 0
    for (let i = 0; i < shots; i += 1) if (Math.random() < 0.5) zeros += 1
    setCounts({ '00': zeros, '11': shots - zeros })
  }

  function reset() {
    setStep(0)
    setPrediction(null)
    setCounts(null)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 6 }}>Guided Bell-pair lab</p>
        <h3 className="section-title">Build entanglement one gate at a time</h3>
        <p className="section-subtitle">Watch information move from two separate qubits into one shared relationship.</p>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginBottom: 18 }}>
          {STEPS.map((item, index) => (
            <div key={item.title} style={{ flex: 1, textAlign: 'center', opacity: index <= step ? 1 : 0.38 }}>
              <div style={{ width: 28, height: 28, borderRadius: 999, margin: '0 auto 6px', display: 'grid', placeItems: 'center', background: index <= step ? 'var(--accent)' : 'var(--surface-muted)', color: index <= step ? 'var(--text-inverse)' : 'var(--text-muted)', fontWeight: 800 }}>{index + 1}</div>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>{item.title}</span>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 18, minHeight: 100 }}>
          <Qubit label="Qubit A" value={linked ? '?' : step === 1 ? '|+\\rangle' : '|0\\rangle'} linked={linked} />
          <div style={{ color: linked ? 'var(--accent)' : 'var(--border)', transition: 'color .25s' }}><Link2 size={linked ? 40 : 28} /></div>
          <Qubit label="Qubit B" value={linked ? '?' : '|0\\rangle'} linked={linked} />
        </div>

        <div style={{ marginTop: 16, padding: 14, borderRadius: 12, background: 'var(--surface-soft)', textAlign: 'center' }}>
          <MathText value={STEPS[step].state} block />
          <p style={{ margin: '7px 0 0', color: 'var(--text-secondary)', fontSize: 13 }}>{STEPS[step].note}</p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 16 }}>
          {step < 2 && <button type="button" className="btn-primary" onClick={advance}><Play size={14} /> Apply {step === 0 ? 'H to A' : 'CNOT A → B'}</button>}
          <button type="button" className="btn-secondary" onClick={reset}><RotateCcw size={14} /> Reset</button>
        </div>
      </div>

      {linked && (
        <div className="soft-panel p-4 md:p-5">
          <p className="section-eyebrow" style={{ marginBottom: 6 }}>Predict, then test</p>
          <h3 style={{ margin: 0, fontSize: 17 }}>What outcomes can this Bell pair produce?</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '14px 0' }}>
            {['00 or 11', '01 or 10', 'Any pair'].map(choice => (
              <button key={choice} type="button" onClick={() => setPrediction(choice)} style={{ padding: '8px 12px', borderRadius: 10, cursor: 'pointer', border: `1px solid ${prediction === choice ? 'var(--accent)' : 'var(--border)'}`, background: prediction === choice ? 'rgba(var(--accent-rgb),.12)' : 'var(--surface-soft)', color: 'var(--text-primary)' }}>{choice}</button>
            ))}
          </div>
          {prediction && <p style={{ color: prediction === '00 or 11' ? 'var(--success)' : 'var(--danger)', fontWeight: 700, fontSize: 13 }}>{prediction === '00 or 11' ? 'Correct—the individual result is random, but the pair always matches.' : 'Not quite. In this Bell state the two results must match.'}</p>}
          <button type="button" className="btn-primary" onClick={() => measure(100)} disabled={!prediction}>Measure 100 pairs</button>
          {counts && <div style={{ marginTop: 16 }}><ProbabilityChart probabilities={probabilities} counts={counts} shots={100} /><p style={{ margin: '10px 0 0', color: 'var(--text-secondary)', fontSize: 13 }}>Notice what never appears: 01 and 10. Random outcomes can still have perfect correlation.</p></div>}
        </div>
      )}
    </div>
  )
}
