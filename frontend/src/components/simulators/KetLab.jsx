import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  C, KET0, KET1, PLUS, MINUS, PLUS_I, BASES, angleBasis, coordinates, inner, norm, normalise, fromAngles,
  cabs2, fmt, fmtC,
} from '../../lib/toolkit/vectorsAndKets.js'

/*
 * The ket lab: one qubit state, a basis, and the numbers the Vectors and
 * Kets chapter computes by hand.
 *
 * Set the state by its amplitudes α = a + bi, β = c + di (any length, with a
 * Normalise button) or by its angles θ and φ (always length 1). Choose the
 * basis: Z, X, or the plane's axes turned by t. The lab shows the
 * coordinates ⟨b_k|ψ⟩, the length, the squared overlaps |⟨b_k|ψ⟩|² (the
 * outcome probabilities once the length is 1), and the inner product with a
 * second state χ (not φ, which is the phase angle in the angle mode).
 *
 * Every number comes from lib/toolkit/vectorsAndKets.js.
 */

const OTHERS = [
  { id: 'zero', label: '|0⟩', v: KET0 },
  { id: 'one', label: '|1⟩', v: KET1 },
  { id: 'plus', label: '|+⟩', v: PLUS },
  { id: 'minus', label: '|−⟩', v: MINUS },
  { id: 'plusi', label: '|+i⟩', v: PLUS_I },
]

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

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }

function Dial({ label, value, min, max, step, onChange, unit = '', digits = 2 }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 110 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label} aria-valuetext={`${fmt(value, digits)}${unit}`} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 52, textAlign: 'right' }}>{fmt(value, digits)}{unit}</span>
    </label>
  )
}

// The eyebrow is set in capitals, which would turn χ into X (the basis name),
// so a trailing symbol keeps its own case.
function Choice({ label, symbol, options, value, onChange }) {
  return (
    <div role="group" aria-label={symbol ? `${label} ${symbol}` : label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 80 }}>
        {label}{symbol && <> <span style={{ textTransform: 'none' }}>{symbol}</span></>}
      </span>
      {options.map(([id, text]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} style={pill(value === id)}>
          {text}
        </button>
      ))}
    </div>
  )
}

export default function KetLab({ lesson }) {
  const [mode, setMode] = useState('amp')
  const [amp, setAmp] = useState({ ar: 1, ai: 0, br: 0, bi: 0 })
  const [theta, setTheta] = useState(0)
  const [phi, setPhi] = useState(0)
  const [basisId, setBasisId] = useState('Z')
  const [t, setT] = useState(30)
  const [otherId, setOtherId] = useState('plus')

  const psi = mode === 'amp' ? [C(amp.ar, amp.ai), C(amp.br, amp.bi)] : fromAngles(theta, phi)
  const basis = basisId === 'custom' ? angleBasis(t) : BASES[basisId]
  const names = basis.labels.map((l) => l.slice(1, -1))
  const coords = coordinates(psi, basis.vectors)
  const probs = coords.map(cabs2)
  const len = norm(psi)
  const unit = Math.abs(len - 1) < 5e-4
  const other = OTHERS.find((o) => o.id === otherId)
  const overlap = inner(other.v, psi)

  const doNormalise = () => {
    const [a, b] = normalise(psi)
    setAmp({ ar: a.re, ai: a.im, br: b.re, bi: b.im })
  }
  const setA = (k) => (x) => setAmp((prev) => ({ ...prev, [k]: x }))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Predict the number before you move a control, then read it." />

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Choice label="Set by" value={mode} onChange={setMode} options={[['amp', 'Amplitudes'], ['angle', 'Angles']]} />
        {mode === 'amp' ? (
          <>
            <Dial label="α real part" value={amp.ar} min={-1} max={1} step={0.05} onChange={setA('ar')} />
            <Dial label="α imaginary part" value={amp.ai} min={-1} max={1} step={0.05} onChange={setA('ai')} />
            <Dial label="β real part" value={amp.br} min={-1} max={1} step={0.05} onChange={setA('br')} />
            <Dial label="β imaginary part" value={amp.bi} min={-1} max={1} step={0.05} onChange={setA('bi')} />
            <button type="button" className="btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }} onClick={doNormalise} disabled={len < 1e-12}>
              Normalise
            </button>
          </>
        ) : (
          <>
            <Dial label="θ" value={theta} min={0} max={180} step={5} onChange={setTheta} unit="°" digits={0} />
            <Dial label="φ" value={phi} min={0} max={360} step={5} onChange={setPhi} unit="°" digits={0} />
            <p className="font-mono" style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
              ψ = cos(θ/2)|0⟩ + e<sup>iφ</sup> sin(θ/2)|1⟩, always of length 1.
            </p>
          </>
        )}
        <Choice label="Basis" value={basisId} onChange={setBasisId} options={[['Z', 'Z: |0⟩, |1⟩'], ['X', 'X: |+⟩, |−⟩'], ['custom', 'Turned by t']]} />
        {basisId === 'custom' && (
          <Dial label="Basis turn t" value={t} min={-90} max={90} step={5} onChange={setT} unit="°" digits={0} />
        )}
        <Choice label="Other state" symbol="χ" value={otherId} onChange={setOtherId} options={OTHERS.map((o) => [o.id, o.label])} />
      </div>

      <div className="soft-panel p-4 md:p-5">
        <dl style={facts}>
          <Fact label="α">{fmtC(psi[0])}</Fact>
          <Fact label="β">{fmtC(psi[1])}</Fact>
          <Fact label="Length">{fmt(len)}</Fact>
          <Fact label="State?">{unit ? 'Yes, length 1' : len < 1e-12 ? 'No, zero vector' : 'No, normalise it'}</Fact>
          {names.map((n, k) => <Fact key={`c${n}`} label={`⟨${n}|ψ⟩`}>{fmtC(coords[k])}</Fact>)}
          {names.map((n, k) => <Fact key={`p${n}`} label={`P(${n})`}>{fmt(probs[k])}</Fact>)}
          <Fact label="Sum of P">{fmt(probs[0] + probs[1])}</Fact>
          <Fact label="⟨χ|ψ⟩">{fmtC(overlap)}</Fact>
          <Fact label="|⟨χ|ψ⟩|²">{fmt(cabs2(overlap))}</Fact>
        </dl>
        {!unit && len > 1e-12 && (
          <p style={{ margin: '12px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
            The squared overlaps add to {fmt(probs[0] + probs[1])}, not 1. They are probabilities only for a vector of length 1.
          </p>
        )}
        <SettledReadout text={`State α ${fmtC(psi[0])}, β ${fmtC(psi[1])}, length ${fmt(len)}. In basis ${basis.labels.join(' and ')}, probabilities ${fmt(probs[0])} and ${fmt(probs[1])}.`} />
      </div>
    </div>
  )
}
