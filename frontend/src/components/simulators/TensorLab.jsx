import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  STATES, STATE_ORDER, GATES, GATE_ORDER, LABELS_2, twoQubitState, gateOnQubit, labelQubits, factorDet, factorise,
  normalise, normSquared, fmt, entryText, FACTOR_TOL,
} from '../../lib/toolkit/tensorProducts.js'

/*
 * The tensor product lab, for QTM 01, Mathematical Methods for Quantum
 * Technologies.
 *
 * Three panels share one ordering switch (textbook: q0 written first;
 * Qiskit, as this app's simulator: q0 written last):
 *  - Build: choose a state for q0 and for q1 and read the four labelled
 *    amplitudes of their tensor product.
 *  - Test: enter four amplitudes, read α00 α11 − α01 α10, and when it is
 *    zero read the two factors.
 *  - Gate: choose a one-qubit gate and the qubit it acts on, and read the
 *    4 × 4 matrix (G ⊗ I or I ⊗ G, by the order).
 *
 * Every number comes from lib/toolkit/tensorProducts.js.
 */

const ORDERS = [
  { id: 'textbook', label: 'Textbook (q0 left)' },
  { id: 'qiskit', label: 'Qiskit (q0 right)' },
]

const PRESETS = [
  { id: 'Bell Φ+', values: ['0.7071', '0', '0', '0.7071'] },
  { id: '|+⟩|+⟩', values: ['0.5', '0.5', '0.5', '0.5'] },
  { id: '0.36, 0.48, 0.48, 0.64', values: ['0.36', '0.48', '0.48', '0.64'] },
  { id: '½, ½, ½, −½', values: ['0.5', '0.5', '0.5', '-0.5'] },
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

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10, margin: '12px 0 0', fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const eyebrow = { minWidth: 80 }

function Pills({ label, options, value, onChange, render = (x) => x }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={eyebrow}>{label}</span>
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={value === o} onClick={() => onChange(o)} style={pill(value === o)}>
          {render(o)}
        </button>
      ))}
    </div>
  )
}

const num = (s) => {
  const x = Number(String(s).replace('−', '-'))
  return Number.isFinite(x) ? x : 0
}

export default function TensorLab({ lesson }) {
  const [order, setOrder] = useState('textbook')
  const [s0, setS0] = useState('|0⟩')
  const [s1, setS1] = useState('|0⟩')
  const [raw, setRaw] = useState(PRESETS[0].values)
  const [gate, setGate] = useState('X')
  const [qubit, setQubit] = useState(0)

  const [left, right] = labelQubits(order)
  const built = twoQubitState(STATES[s0], STATES[s1], order)

  const entered = raw.map(num)
  const zero = entered.every((x) => x === 0)
  const amps = normalise(entered)
  const det = factorDet(amps)
  const split = zero ? null : factorise(amps)
  const len2 = normSquared(entered)

  const M = gateOnQubit(GATES[gate], qubit, order)
  const firstWritten = (order === 'qiskit') === (qubit === 1)
  const formula = firstWritten ? `${gate} ⊗ I` : `I ⊗ ${gate}`

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Predict the numbers before you press a button, then read them." />

      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Pills label="Order" options={ORDERS.map((o) => o.id)} value={order} onChange={setOrder}
          render={(id) => ORDERS.find((o) => o.id === id).label} />
        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
          In this order a label's left character is {left} and its right character is {right}.
        </p>
      </div>

      <section className="soft-panel p-4 md:p-5" aria-label="Build a product state" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h4 className="section-eyebrow" style={{ margin: 0 }}>Build a product state</h4>
        <Pills label="q0" options={STATE_ORDER} value={s0} onChange={setS0} />
        <Pills label="q1" options={STATE_ORDER} value={s1} onChange={setS1} />
        <dl style={facts} aria-label="Product amplitudes">
          {LABELS_2.map((l, i) => <Fact key={l} label={`Amplitude ${l}`}>{fmt(built[i])}</Fact>)}
          <Fact label="Written as">{order === 'qiskit' ? `${s1} ⊗ ${s0}` : `${s0} ⊗ ${s1}`}</Fact>
          <Fact label="Product test">{fmt(factorDet(built))}</Fact>
        </dl>
        <SettledReadout text={`q0 ${s0}, q1 ${s1}: ${built.map((z, i) => `${LABELS_2[i]} ${fmt(z)}`).join(', ')}.`} />
      </section>

      <section className="soft-panel p-4 md:p-5" aria-label="Test four amplitudes" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h4 className="section-eyebrow" style={{ margin: 0 }}>Test four amplitudes</h4>
        <div role="group" aria-label="Presets" style={row}>
          <span className="section-eyebrow" style={eyebrow}>Preset</span>
          {PRESETS.map((p) => (
            <button key={p.id} type="button" onClick={() => setRaw(p.values)} style={pill(p.values.every((v, i) => v === raw[i]))}
              aria-pressed={p.values.every((v, i) => v === raw[i])}>
              {p.id}
            </button>
          ))}
        </div>
        <div style={{ ...row, gap: 12 }}>
          {LABELS_2.map((l, i) => (
            <label key={l} style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}>
              <span className="font-mono">α{l}</span>
              <input type="number" step="0.01" min="-1" max="1" value={raw[i]} aria-label={`Enter amplitude ${l}`}
                onChange={(e) => setRaw((r) => r.map((x, j) => (j === i ? e.target.value : x)))}
                style={{ width: 84, padding: '4px 6px', border: '1px solid var(--border)', borderRadius: 4, background: 'var(--surface-soft)', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }} />
            </label>
          ))}
        </div>
        {!zero && Math.abs(len2 - 1) > 1e-3 && (
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>
            The squares add to {len2.toFixed(3)}, so the lab divides each amplitude by {Math.sqrt(len2).toFixed(3)} first.
          </p>
        )}
        <dl style={facts}>
          <Fact label="α00 α11 − α01 α10">{zero ? '·' : fmt(det)}</Fact>
          <Fact label="Verdict">{zero ? 'Enter a nonzero amplitude' : split ? 'Factors' : 'Does not factor'}</Fact>
          <Fact label="First factor">{split ? `(${fmt(split.first[0])}, ${fmt(split.first[1])})` : '·'}</Fact>
          <Fact label="Second factor">{split ? `(${fmt(split.second[0])}, ${fmt(split.second[1])})` : '·'}</Fact>
        </dl>
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
          The first factor is the qubit written on the left, the second the one on the right. A value within {FACTOR_TOL} of zero counts as zero.
        </p>
        <SettledReadout text={zero ? 'All amplitudes are zero.' : `Test value ${fmt(det)}. ${split ? 'The state factors.' : 'The state does not factor.'}`} />
      </section>

      <section className="soft-panel p-4 md:p-5" aria-label="A gate on one qubit" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h4 className="section-eyebrow" style={{ margin: 0 }}>A gate on one qubit</h4>
        <Pills label="Gate" options={GATE_ORDER} value={gate} onChange={setGate} />
        <Pills label="On qubit" options={[0, 1]} value={qubit} onChange={setQubit} render={(q) => `q${q}`} />
        <dl style={{ ...facts, margin: 0 }}>
          <Fact label="Matrix">{formula}</Fact>
        </dl>
        <div style={{ overflowX: 'auto' }}>
          <table aria-label="Gate matrix" className="font-mono" style={{ borderCollapse: 'separate', borderSpacing: 3, fontSize: 13, margin: '0 auto' }}>
            <thead>
              <tr>
                <th aria-hidden="true" />
                {LABELS_2.map((l) => <th key={l} scope="col" style={{ color: 'var(--text-muted)', fontWeight: 400, padding: '0 6px' }}>|{l}⟩</th>)}
              </tr>
            </thead>
            <tbody>
              {M.map((r, i) => (
                <tr key={LABELS_2[i]}>
                  <th scope="row" style={{ color: 'var(--text-muted)', fontWeight: 400, padding: '0 6px' }}>⟨{LABELS_2[i]}|</th>
                  {r.map((z, j) => (
                    <td key={j} style={{
                      minWidth: 56, height: 34, textAlign: 'center', border: '1px solid var(--border)', borderRadius: 4,
                      background: entryText(z) === '0' ? 'var(--surface-soft)' : 'color-mix(in srgb, var(--accent) 14%, transparent)',
                      color: entryText(z) === '0' ? 'var(--text-muted)' : 'var(--text-primary)',
                    }}>
                      {entryText(z)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <SettledReadout text={`${gate} on q${qubit} in the ${order} order is ${formula}.`} />
      </section>
    </div>
  )
}
