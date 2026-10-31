import { useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  OBSERVABLES, QUTRIT_STATES, qubitState, outcomes, expectation, spread, robertson, commute, pickOutcome,
  hamiltonian, evolve, seededRng,
} from '../../lib/qm/postulates.js'
import { f, fv } from '../chapters/figures/pdShared.js'

/*
 * The postulates lab: the Postulates in Dirac Notation lesson in one bench.
 *
 * Prepare a qubit (Bloch angles θ and φ) or a three-level state (presets),
 * choose an observable, and read its outcomes, their Born probabilities and
 * the state after each. Measure draws a seeded outcome and collapses the
 * state; measuring again repeats it. A second observable gives the commutator
 * test and Robertson's bound. A Hamiltonian H = (ω/2) M, ω = 2π × 1 MHz,
 * evolves the current state for t microseconds.
 *
 * Every number comes from lib/qm/postulates.js.
 */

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

const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, margin: 0, fontSize: 13 }
const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const cell = { padding: '4px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)' }
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }

/** An outcome as printed: ±1 carry a sign, other values print plainly. */
const outcomeLabel = (v) => (Math.abs(Math.abs(v) - 1) < 1e-9 && v > 0 ? '+1' : f(v, 0))

function Dial({ label, value, min, max, step, onChange, aria, unit = '' }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 110 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={`${value}${unit}`} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 52, textAlign: 'right' }}>{step < 1 ? value.toFixed(2) : value}{unit}</span>
    </label>
  )
}

function Chips({ name, options, value, onChange }) {
  return (
    <div role="group" aria-label={name} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 110 }}>{name}</span>
      {Object.entries(options).map(([k, o]) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} style={pill(value === k)}>{o.label}</button>
      ))}
    </div>
  )
}

const SYSTEMS = { qubit: { label: 'Qubit' }, qutrit: { label: 'Three levels' } }
const FIRST = { qubit: 'Z', qutrit: 'Sz' }

export default function PostulatesLab({ lesson }) {
  const [sys, setSys] = useState('qubit')
  const [theta, setTheta] = useState(0)
  const [phi, setPhi] = useState(0)
  const [preset, setPreset] = useState('tilted')
  const [obs, setObs] = useState('Z')
  const [obsB, setObsB] = useState('X')
  const [ham, setHam] = useState('Z')
  const [t, setT] = useState(0)
  const [collapsed, setCollapsed] = useState(null)
  const [last, setLast] = useState(null)
  const [seed, setSeed] = useState(1)

  const list = OBSERVABLES[sys]
  const prepared = useMemo(() => (sys === 'qubit' ? qubitState(theta, phi) : QUTRIT_STATES[preset].psi), [sys, theta, phi, preset])
  const psi = collapsed || prepared
  const A = list[obs].m
  const B = list[obsB].m
  const outs = outcomes(A, psi)
  const mean = expectation(A, psi)
  const dA = spread(A, psi)
  const r = robertson(A, B, psi)
  const later = evolve(hamiltonian(list[ham].m), t, psi)
  const outsT = outcomes(A, later)

  const clear = () => { setCollapsed(null); setLast(null) }
  const change = (setter) => (v) => { setter(v); clear() }
  const chooseSystem = (k) => {
    setSys(k)
    setObs(FIRST[k])
    setObsB(k === 'qubit' ? 'X' : 'Sx')
    setHam(FIRST[k])
    clear()
  }
  const measure = () => {
    const rng = seededRng(seed)
    const i = pickOutcome(outs, rng())
    setSeed((s) => s + 1)
    setCollapsed(outs[i].post)
    setLast(outs[i].value)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the number in the lab." />

      <div className="soft-panel p-4 md:p-5" style={panel}>
        <Chips name="System" options={SYSTEMS} value={sys} onChange={chooseSystem} />
        {sys === 'qubit' ? (
          <>
            <Dial label="θ" value={theta} min={0} max={180} step={5} unit="°" onChange={change(setTheta)} aria="Polar angle theta" />
            <Dial label="φ" value={phi} min={0} max={355} step={5} unit="°" onChange={change(setPhi)} aria="Azimuth phi" />
          </>
        ) : (
          <Chips name="State" options={QUTRIT_STATES} value={preset} onChange={change(setPreset)} />
        )}
        <Chips name="Observable" options={list} value={obs} onChange={setObs} />
        <p className="font-mono" style={{ margin: 0, fontSize: 13 }}>
          {collapsed ? 'State after the last measurement' : 'Prepared state'}: {fv(psi)}
        </p>
      </div>

      <div className="soft-panel p-4 md:p-5" style={panel}>
        <span className="section-eyebrow">Measurement</span>
        <div style={{ overflowX: 'auto' }}>
          <table aria-label="Outcomes" style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
            <thead>
              <tr style={{ color: 'var(--text-muted)' }}>
                <th scope="col" style={{ ...cell, textAlign: 'left' }}>Outcome</th>
                <th scope="col" style={cell}>Probability</th>
                <th scope="col" style={cell}>State after</th>
              </tr>
            </thead>
            <tbody>
              {outs.map((o) => (
                <tr key={o.value} data-outcome={outcomeLabel(o.value)} style={{ borderTop: '1px solid var(--border)' }}>
                  <th scope="row" style={{ ...cell, textAlign: 'left' }}>{outcomeLabel(o.value)}</th>
                  <td style={cell}>{f(o.p)}</td>
                  <td style={cell}>{o.post ? fv(o.post) : '·'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl style={facts}>
          <Fact label="⟨A⟩">{f(mean)}</Fact>
          <Fact label="ΔA">{f(dA)}</Fact>
          <Fact label="Last result">{last == null ? '·' : outcomeLabel(last)}</Fact>
        </dl>
        <div style={row}>
          <button type="button" className="btn-secondary btn-sm" onClick={measure}>Measure</button>
          <button type="button" className="btn-secondary btn-sm" onClick={clear} disabled={!collapsed}>Reset</button>
        </div>
        <SettledReadout text={`${list[obs].label}: ${outs.map((o) => `${outcomeLabel(o.value)} with probability ${f(o.p)}`).join(', ')}.${last == null ? '' : ` Last result ${outcomeLabel(last)}.`}`} />
      </div>

      <div className="soft-panel p-4 md:p-5" style={panel}>
        <span className="section-eyebrow">Two observables</span>
        <Chips name="Second observable" options={list} value={obsB} onChange={setObsB} />
        <dl style={facts}>
          <Fact label="ΔB">{f(r.dB)}</Fact>
          <Fact label="ΔA ΔB">{f(r.product)}</Fact>
          <Fact label="Bound ½|⟨[A, B]⟩|">{f(r.bound)}</Fact>
          <Fact label="Commute?">{commute(A, B) ? 'yes' : 'no'}</Fact>
        </dl>
        <SettledReadout text={`Product of spreads ${f(r.product)}, bound ${f(r.bound)}.`} />
      </div>

      <div className="soft-panel p-4 md:p-5" style={panel}>
        <span className="section-eyebrow">Time evolution, H = (ω/2) × the chosen operator, ω = 2π × 1 MHz</span>
        <Chips name="Hamiltonian" options={list} value={ham} onChange={setHam} />
        <Dial label="t (µs)" value={t} min={0} max={1} step={0.05} onChange={setT} aria="Time t in microseconds" />
        <dl style={facts}>
          {outsT.map((o) => (
            <Fact key={o.value} label={`p(${outcomeLabel(o.value)}) at t`}>{f(o.p)}</Fact>
          ))}
          <Fact label="⟨A⟩ at t">{f(expectation(A, later))}</Fact>
        </dl>
        <SettledReadout text={`At ${t.toFixed(2)} microseconds: ${outsT.map((o) => `${outcomeLabel(o.value)} with probability ${f(o.p)}`).join(', ')}.`} />
      </div>
    </div>
  )
}
