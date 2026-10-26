import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import MatGrid from '../chapters/figures/MatGrid.jsx'
import {
  C, GATES, STATES, rotation, matVec, matMul, commutator, commutes, isHermitian, isUnitary,
  eigen, expectation, trace, det2, norm, normalise, fmt, fmtC, fmtKet,
} from '../../lib/toolkit/matricesAndOperators.js'

/*
 * The matrix lab: one 2 × 2 complex matrix A, a second matrix B and a state.
 *
 * Choose A from the presets (I, X, Y, Z, H, S, T, a turn R(θ)) or type its
 * four complex entries. Choose a state from the six named kets or type α and
 * β (the lab normalises them). The lab reports A|ψ⟩, whether A is Hermitian
 * and unitary, its trace, determinant, eigenvalues and eigenvectors,
 * ⟨ψ|A|ψ⟩, and AB, BA and [A, B] for a second matrix B.
 *
 * Every number comes from lib/toolkit/matricesAndOperators.js.
 */

const PRESETS = ['I', 'X', 'Y', 'Z', 'H', 'S', 'T', 'R(θ)', 'Custom']
const STATE_PRESETS = [...Object.keys(STATES), 'Custom']

function pill(on) {
  return {
    padding: '6px 12px',
    minHeight: 36,
    borderRadius: 4,
    border: `1px solid ${on ? 'var(--accent)' : 'var(--border)'}`,
    background: on ? 'var(--accent)' : 'var(--surface-soft)',
    color: on ? 'var(--on-accent)' : 'var(--text-secondary)',
    fontFamily: 'var(--font-mono)',
    fontSize: 13,
    cursor: 'pointer',
  }
}

const Fact = ({ label, children }) => (
  <div>
    <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
    <dd className="font-mono" style={{ margin: 0 }}>{children}</dd>
  </div>
)

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const numInput = {
  width: '4.6rem',
  padding: '4px 6px',
  border: '1px solid var(--border)',
  borderRadius: 4,
  background: 'var(--surface-soft)',
  color: 'var(--text-primary)',
  fontFamily: 'var(--font-mono)',
  fontSize: 13,
}

const toNum = (s) => {
  const v = Number(s)
  return Number.isFinite(v) ? v : 0
}

/** One complex number typed as a real part and an imaginary part. */
function ComplexInput({ label, name, value, onChange }) {
  return (
    <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center', fontSize: 13, whiteSpace: 'nowrap' }}>
      {name && <span className="font-mono" style={{ minWidth: '1.6rem' }}>{name}</span>}
      <input type="number" step="any" value={value[0]} onChange={(e) => onChange([e.target.value, value[1]])}
        aria-label={`${label} real part`} style={numInput} />
      <span aria-hidden="true">+</span>
      <input type="number" step="any" value={value[1]} onChange={(e) => onChange([value[0], e.target.value])}
        aria-label={`${label} imaginary part`} style={numInput} />
      <span aria-hidden="true">i</span>
    </span>
  )
}

const IDENTITY_TEXT = [[['1', '0'], ['0', '0']], [['0', '0'], ['1', '0']]]
const fromText = (cells) => cells.map((r) => r.map(([re, im]) => C(toNum(re), toNum(im))))

/** A matrix picker: presets, a turn R(θ), or four typed entries. */
function useMatrix(initial) {
  const [preset, setPreset] = useState(initial)
  const [theta, setTheta] = useState(30)
  const [cells, setCells] = useState(IDENTITY_TEXT)
  const M = preset === 'Custom' ? fromText(cells) : preset === 'R(θ)' ? rotation(theta) : GATES[preset]
  return { preset, setPreset, theta, setTheta, cells, setCells, M }
}

function MatrixPicker({ name, m }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div role="group" aria-label={`Matrix ${name}`} style={row}>
        <span className="section-eyebrow" style={{ minWidth: 80 }}>Matrix {name}</span>
        {PRESETS.map((p) => (
          <button key={p} type="button" aria-pressed={m.preset === p} onClick={() => m.setPreset(p)} style={pill(m.preset === p)}>{p}</button>
        ))}
      </div>
      {m.preset === 'R(θ)' && (
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
          <span style={{ minWidth: 110 }}>Turn θ</span>
          <input type="range" min={0} max={360} step={5} value={m.theta} onChange={(e) => m.setTheta(Number(e.target.value))}
            aria-label={`${name} turn angle`} aria-valuetext={`${m.theta} degrees`} style={{ flex: 1, accentColor: 'var(--accent)' }} />
          <span className="font-mono">{m.theta}°</span>
        </label>
      )}
      {m.preset === 'Custom' && (
        <div style={{ display: 'grid', gap: 6 }}>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Rows (a, b) and (c, d), each entry a real part plus an imaginary part.</span>
          {[0, 1].map((i) => (
            <div key={i} style={row}>
              {[0, 1].map((j) => (
                <ComplexInput key={j} name={`${'abcd'[2 * i + j]} =`} label={`${name} row ${i + 1} column ${j + 1}`} value={m.cells[i][j]}
                  onChange={(v) => m.setCells((prev) => prev.map((r, a) => r.map((c, b) => (a === i && b === j ? v : c))))} />
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function MatrixLab({ lesson }) {
  const a = useMatrix('X')
  const b = useMatrix('Z')
  const [statePreset, setStatePreset] = useState('|+⟩')
  const [amps, setAmps] = useState([['0.6', '0'], ['0.8', '0']])

  const A = a.M
  const B = b.M
  const typed = [C(toNum(amps[0][0]), toNum(amps[0][1])), C(toNum(amps[1][0]), toNum(amps[1][1]))]
  const psi = statePreset === 'Custom' ? (norm(typed) > 0 ? normalise(typed) : STATES['|0⟩']) : STATES[statePreset]
  const out = matVec(A, psi)
  const herm = isHermitian(A)
  const unit = isUnitary(A)
  const { pairs, defective } = eigen(A)
  const ev = expectation(A, psi)
  const AB = matMul(A, B)
  const BA = matMul(B, A)
  const comm = commutes(A, B)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Predict the number before you set the matrix, then read it." />

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <MatrixPicker name="A" m={a} />
        <div role="group" aria-label="State" style={row}>
          <span className="section-eyebrow" style={{ minWidth: 80 }}>State <span style={{ textTransform: 'none' }}>ψ</span></span>
          {STATE_PRESETS.map((s) => (
            <button key={s} type="button" aria-pressed={statePreset === s} onClick={() => setStatePreset(s)} style={pill(statePreset === s)}>{s}</button>
          ))}
        </div>
        {statePreset === 'Custom' && (
          <div style={row}>
            <ComplexInput name="α =" label="alpha" value={amps[0]} onChange={(v) => setAmps((p) => [v, p[1]])} />
            <ComplexInput name="β =" label="beta" value={amps[1]} onChange={(v) => setAmps((p) => [p[0], v])} />
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>normalised to {fmtKet(psi)}</span>
          </div>
        )}
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="fig-dm-outer" style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
          <MatGrid matrix={A} title="A" />
          <MatGrid matrix={psi.map((z) => [z])} title="ψ" compact />
          <MatGrid matrix={out.map((z) => [z])} title="Aψ" compact />
        </div>
        <dl style={facts}>
          <Fact label="A|ψ⟩">{fmtKet(out)}</Fact>
          <Fact label="Length of A|ψ⟩">{fmt(norm(out))}</Fact>
          <Fact label="⟨ψ|A|ψ⟩">{fmtC(ev)}</Fact>
          <Fact label="Hermitian">{herm ? 'Yes' : 'No'}</Fact>
          <Fact label="Unitary">{unit ? 'Yes' : 'No'}</Fact>
          <Fact label="Trace">{fmtC(trace(A))}</Fact>
          <Fact label="Determinant">{fmtC(det2(A))}</Fact>
          <Fact label="Eigenvalue 1">{fmtC(pairs[0].value)}</Fact>
          <Fact label="Eigenvector 1">{fmtKet(pairs[0].vector)}</Fact>
          <Fact label="Eigenvalue 2">{fmtC(pairs[1].value)}</Fact>
          <Fact label="Eigenvector 2">{defective ? 'same direction: only one' : fmtKet(pairs[1].vector)}</Fact>
        </dl>
        <SettledReadout text={`A|ψ⟩ is ${fmtKet(out)}. ⟨ψ|A|ψ⟩ is ${fmtC(ev)}. ${herm ? 'Hermitian' : 'Not Hermitian'}, ${unit ? 'unitary' : 'not unitary'}. Eigenvalues ${fmtC(pairs[0].value)} and ${fmtC(pairs[1].value)}.`} />
      </div>

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <MatrixPicker name="B" m={b} />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, justifyContent: 'center' }}>
          <MatGrid matrix={AB} title="AB" compact />
          <MatGrid matrix={BA} title="BA" compact />
          <MatGrid matrix={commutator(A, B)} title="[A, B] = AB − BA" compact />
        </div>
        <dl style={facts}>
          <Fact label="AB = BA?">{comm ? 'Yes' : 'No'}</Fact>
          <Fact label="AB top right">{fmtC(AB[0][1])}</Fact>
          <Fact label="BA top right">{fmtC(BA[0][1])}</Fact>
        </dl>
        <SettledReadout text={`AB and BA ${comm ? 'are equal' : 'differ'}. Top right of AB is ${fmtC(AB[0][1])}, of BA ${fmtC(BA[0][1])}.`} />
      </div>
    </div>
  )
}
