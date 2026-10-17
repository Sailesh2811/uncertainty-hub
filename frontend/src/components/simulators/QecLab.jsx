import { useMemo, useState } from 'react'
import { ShieldCheck, ShieldAlert } from 'lucide-react'
import CircuitRenderer from '../CircuitRenderer'
import MathText from '../MathText.jsx'
import RichMathText from '../RichMathText.jsx'
import { runLocalSimulation } from '../../lib/quantum/lessonCircuit.js'
import { stateLatex } from '../../lib/quantum/stateLatex.js'
import { DATA_QUBITS, encodeOps, errorOps, fullCircuit, runCode } from '../../lib/quantum/bitFlipCode.js'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'

const DEFAULT_THETA = 1.1
const DEFAULT_ERROR = 'bit'
const DEFAULT_QUBIT = 1

// The three-qubit bit-flip code, protecting a state the reader chooses.
//
// The previous lab tracked three classical bits through a lookup table, so the
// logical state could only be 0 or 1 — which quietly removed the entire subject.
// A repetition code on classical bits is not interesting; what is interesting is
// that a *superposition* comes through intact, and that the syndrome says where
// the error was without saying anything about the amplitudes it is guarding.
// Choosing a superposition also exposes the code's blind spot: a phase error
// reads as syndrome 00 and passes straight through.

const PRESETS = [
  { label: '|0⟩', theta: 0 },
  { label: '|1⟩', theta: Math.PI },
  { label: '|+⟩', theta: Math.PI / 2 },
]

const ERROR_TYPES = [
  { id: 'none', label: 'No error', detail: 'The code should report a clean syndrome.' },
  { id: 'bit', label: 'Bit flip (X)', detail: 'What this code is built to catch.' },
  { id: 'phase', label: 'Phase flip (Z)', detail: 'Invisible to parity checks, watch what happens.' },
]

function Chip({ active, onClick, children, mono = true }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      style={{
        padding: '6px 14px', borderRadius: 9, cursor: 'pointer',
        fontFamily: mono ? 'var(--font-mono)' : 'var(--font-sans)',
        fontWeight: 700, fontSize: 13,
        border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
        background: active ? 'rgba(var(--accent-rgb),.12)' : 'var(--surface-soft)',
        color: active ? 'var(--accent-strong)' : 'var(--text-secondary)',
        transition: 'border-color .15s ease, background .15s ease, color .15s ease',
      }}
    >{children}</button>
  )
}

export default function QecLab({ lesson }) {
  const [theta, setTheta] = useState(DEFAULT_THETA)
  const [errorType, setErrorType] = useState(DEFAULT_ERROR)
  const [errorQubit, setErrorQubit] = useState(DEFAULT_QUBIT)

  const activeQubit = errorType === 'none' ? null : errorQubit

  const encodedLatex = useMemo(() => {
    const amplitudes = runLocalSimulation(encodeOps(theta), { shots: 1, minQubits: 3 })?.result?.amplitudes || {}
    return stateLatex(amplitudes)
  }, [theta])

  const damagedLatex = useMemo(() => {
    const amplitudes = runLocalSimulation(
      [...encodeOps(theta), ...errorOps(activeQubit, errorType)],
      { shots: 1, minQubits: 3 },
    )?.result?.amplitudes || {}
    return stateLatex(amplitudes)
  }, [theta, activeQubit, errorType])

  const result = useMemo(() => runCode(theta, activeQubit, errorType), [theta, activeQubit, errorType])
  const recovered = result.fidelity > 0.9999
  const circuit = fullCircuit(theta, activeQubit, errorType)
  const degrees = Math.round((theta * 180) / Math.PI)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="soft-panel p-4 md:p-5">
        <div className="section-heading" style={{ marginBottom: 10 }}>
          <p className="section-eyebrow">Bit-Flip Code</p>
          <h3 className="section-title">Locate the error without looking at the data</h3>
        </div>
        <RichMathText as="p" style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13.5, lineHeight: 1.7 }}>
          One logical qubit is spread across three physical ones. Two parity checks are copied onto
          ancillas and measured there, the data qubits are never measured, so whatever superposition
          they carry survives the diagnosis.
        </RichMathText>
      </div>

      <GuidedExperiments
        experiments={lesson?.guided_experiments}
        footnote="Try each error on a basis state first, then on a superposition. Only one of those tells you the truth."
      />

      {/* ── Controls ── */}
      <div className="soft-panel p-4 md:p-5">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, marginBottom: 14 }}>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
            Try: pick |+⟩, then switch between Bit flip and Phase flip and compare the fidelity after correction.
          </p>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => { setTheta(DEFAULT_THETA); setErrorType(DEFAULT_ERROR); setErrorQubit(DEFAULT_QUBIT) }}
            disabled={theta === DEFAULT_THETA && errorType === DEFAULT_ERROR && errorQubit === DEFAULT_QUBIT}
          >
            Reset
          </button>
        </div>
        <p className="section-eyebrow" style={{ marginBottom: 8 }}>Logical state to protect</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          {PRESETS.map(preset => (
            <Chip key={preset.label} active={Math.abs(theta - preset.theta) < 0.02} onClick={() => setTheta(preset.theta)}>
              {preset.label}
            </Chip>
          ))}
          <span className="font-mono" style={{ alignSelf: 'center', fontSize: 12, color: 'var(--text-muted)' }}>θ = {degrees}°</span>
        </div>
        <input
          type="range" min={0} max={Math.PI} step={0.01} value={theta}
          onChange={event => setTheta(Number(event.target.value))}
          aria-label="Logical state angle theta"
          aria-valuetext={`theta ${degrees} degrees`}
          style={{ width: '100%', accentColor: 'var(--accent)' }}
        />

        <p className="section-eyebrow" style={{ margin: '16px 0 8px' }}>Error</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {ERROR_TYPES.map(entry => (
            <Chip key={entry.id} mono={false} active={errorType === entry.id} onClick={() => setErrorType(entry.id)}>
              {entry.label}
            </Chip>
          ))}
        </div>
        <p style={{ margin: '8px 0 0', fontSize: 11.5, color: 'var(--text-muted)' }}>
          {ERROR_TYPES.find(entry => entry.id === errorType)?.detail}
        </p>

        {errorType !== 'none' && (
          <>
            <p className="section-eyebrow" style={{ margin: '14px 0 8px' }}>On which qubit</p>
            <div style={{ display: 'flex', gap: 6 }}>
              {DATA_QUBITS.map(q => (
                <Chip key={q} active={errorQubit === q} onClick={() => setErrorQubit(q)}>q{q}</Chip>
              ))}
            </div>
          </>
        )}
      </div>

      {/* ── State before and after the error ── */}
      <div className="lab-grid">
        <div className="soft-panel p-3">
          <span className="value-label">Encoded</span>
          <div className="lab-strip" style={{ marginTop: 6 }}>
            <div style={{ fontSize: 14, minWidth: 'max-content', color: 'var(--text-primary)' }}>
              {encodedLatex ? <MathText raw value={encodedLatex} /> : '·'}
            </div>
          </div>
          <p style={{ margin: '6px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>
            A superposition of <MathText raw value="\ket{000}" /> and <MathText raw value="\ket{111}" />, not three copies of a bit.
          </p>
        </div>
        <div className="soft-panel p-3">
          <span className="value-label">After the error</span>
          <div className="lab-strip" style={{ marginTop: 6 }}>
            <div style={{ fontSize: 14, minWidth: 'max-content', color: 'var(--text-secondary)' }}>
              {damagedLatex ? <MathText raw value={damagedLatex} /> : '·'}
            </div>
          </div>
          <p style={{ margin: '6px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>
            {errorType === 'phase'
              ? 'A sign moved. No population moved with it.'
              : errorType === 'bit'
                ? `Qubit ${errorQubit} disagrees with the other two.`
                : 'Untouched.'}
          </p>
        </div>
      </div>

      {/* ── Syndrome and outcome ── */}
      <div className="lab-grid">
        <div className="soft-panel p-4">
          <p className="section-eyebrow" style={{ marginBottom: 12 }}>Syndrome (measured on ancillas)</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {[['Z_0Z_1', result.s1], ['Z_1Z_2', result.s2]].map(([label, value]) => (
              <div key={label} className="value-card" style={{ textAlign: 'center' }}>
                <span className="value-label"><MathText raw value={label} /></span>
                <p className="font-mono" style={{
                  margin: '4px 0 0', fontSize: 22, fontWeight: 800,
                  color: value ? 'var(--accent-strong)' : 'var(--text-primary)',
                }}>{value}</p>
              </div>
            ))}
          </div>
          <p style={{ margin: '14px 0 0', fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {result.accused === null
              ? 'Syndrome 00, the parity checks see nothing to fix.'
              : `Syndrome ${result.s1}${result.s2} points at q${result.accused}. Apply X there.`}
          </p>
        </div>

        <div className="soft-panel p-4">
          <p className="section-eyebrow" style={{ marginBottom: 12 }}>After correction</p>
          <SettledReadout
            text={`theta ${degrees} degrees, ${ERROR_TYPES.find(entry => entry.id === errorType)?.label}${activeQubit === null ? '' : ` on q${activeQubit}`}: syndrome ${result.s1}${result.s2}, fidelity after correction ${result.fidelity.toFixed(4)}, ${recovered ? 'recovered' : 'damaged'}.`}
          />
          <div style={{
            display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', borderRadius: 12,
            background: recovered ? 'rgba(var(--accent-rgb),0.08)' : 'var(--danger-soft)',
            border: `1px solid ${recovered ? 'rgba(var(--accent-rgb),0.3)' : 'var(--danger-border)'}`,
          }}>
            {recovered
              ? <ShieldCheck size={24} color="var(--accent-strong)" aria-hidden="true" />
              : <ShieldAlert size={24} color="var(--danger)" aria-hidden="true" />}
            <div>
              <p className="font-mono" style={{ margin: 0, fontSize: 18, fontWeight: 800, color: 'var(--text-primary)' }}>
                fidelity {result.fidelity.toFixed(4)}
              </p>
              <p style={{ margin: '4px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
                {recovered
                  ? 'The logical state came through exactly.'
                  : 'The logical state was damaged and the code never noticed.'}
              </p>
            </div>
          </div>
          <p style={{ margin: '12px 0 0', fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.6 }}>
            {errorType === 'phase'
              ? 'Parity checks compare populations, and a Z error moves none. This code is blind to phase, which is why the surface code needs both kinds of check.'
              : 'Any single bit flip is caught and undone. Two at once would out-vote the third and the code would "correct" the wrong qubit.'}
          </p>
        </div>
      </div>

      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 4 }}>The circuit</p>
        <p style={{ margin: '0 0 12px', fontSize: 12, color: 'var(--text-muted)' }}>
          Encode, inject, then four CNOTs copy the two parities onto q3 and q4. Only the ancillas are measured.
        </p>
        <div className="lab-strip">
          <CircuitRenderer operations={circuit} initialState="|00000>" />
        </div>
      </div>
    </div>
  )
}
