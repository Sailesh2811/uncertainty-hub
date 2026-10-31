import { useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import {
  LAB_DEVICE, circuitCounts, circuitFidelity, expectedFaults, maxDepth, verdict, mitigationOverhead,
  BELOW_2024, distanceFromAnchor, projectEps, patchQubits,
} from '../../lib/ft/roadmap.js'
import { num, sci, whole } from '../chapters/figures/nlShared.js'
import { sig3 } from '../chapters/figures/grShared.js'

/*
 * The NISQ budget lab: Error Correction and the Road Ahead on two benches.
 *
 * Circuit: width, depth and two-qubit error of a brickwork circuit on a
 * chip with one-qubit error 0.05% and readout error 1%. Reads the gate
 * counts, the expected number of faults, the circuit fidelity, a verdict,
 * the shot overhead of error mitigation (about 1/F²) and the largest depth
 * that keeps F above 0.5 and above 0.01.
 *
 * Fault tolerance: a suppression factor Λ and a target logical error per
 * cycle, projected from the measured 2024 point (distance 7, 0.143%). Reads
 * the distance, the physical qubits per logical qubit (about 2d²), the
 * projected error and the qubits for 100 logical qubits.
 *
 * Every number comes from lib/ft/roadmap.js.
 */

const MODES = [['circuit', 'Circuit'], ['ft', 'Fault tolerance']]
const WIDTHS = [[10, '10'], [20, '20'], [50, '50'], [100, '100']]
const E2 = [[0.001, '0.1%'], [0.002, '0.2%'], [0.005, '0.5%'], [0.01, '1%']]
const LAMBDAS = [[2.14, '2.14'], [3, '3'], [4, '4'], [6, '6']]
const TARGETS = [[1e-6, '10⁻⁶'], [1e-9, '10⁻⁹'], [1e-12, '10⁻¹²']]

const count = (v) => (v < 1000 ? sig3(v) : whole(v))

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

const row = { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }
const panel = { display: 'flex', flexDirection: 'column', gap: 12 }
const facts = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, margin: 0, fontSize: 13 }

function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} style={row}>
      <span className="section-eyebrow" style={{ minWidth: 96 }}>{label}</span>
      {options.map(([k, l]) => (
        <button key={String(k)} type="button" aria-pressed={value === k} onClick={() => onChange(k)} style={pill(value === k)}>{l}</button>
      ))}
    </div>
  )
}

function Fact({ id, label, children }) {
  return (
    <div>
      <dt style={{ color: 'var(--text-muted)' }}>{label}</dt>
      <dd className="font-mono" style={{ margin: 0, overflowWrap: 'anywhere' }} data-fact={id}>{children}</dd>
    </div>
  )
}

function Slider({ label, value, min, max, step, onChange, show }) {
  return (
    <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
      <span style={{ minWidth: 96 }}>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label} aria-valuetext={show(value)} style={{ flex: 1, minWidth: 0, accentColor: 'var(--accent)' }} />
      <span className="font-mono" style={{ minWidth: 60, textAlign: 'right' }}>{show(value)}</span>
    </label>
  )
}

function CircuitBench() {
  const [width, setWidth] = useState(20)
  const [depth, setDepth] = useState(20)
  const [e2, setE2] = useState(0.005)
  const errs = { ...LAB_DEVICE, e2 }
  const c = circuitCounts(width, depth)
  const F = circuitFidelity(c, errs)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Width" options={WIDTHS} value={width} onChange={setWidth} />
      <Slider label="Depth" value={depth} min={5} max={100} step={5} onChange={setDepth} show={(v) => `${v} layers`} />
      <Choice label="Two-qubit error" options={E2} value={e2} onChange={setE2} />
      <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>One-qubit error 0.05% and readout error 1%, fixed.</p>
      <dl style={facts}>
        <Fact id="n1" label="One-qubit gates">{whole(c.one)}</Fact>
        <Fact id="n2" label="Two-qubit gates">{whole(c.two)}</Fact>
        <Fact id="faults" label="Expected faults λ">{num(expectedFaults(c, errs), 2)}</Fact>
        <Fact id="F" label="Circuit fidelity F">{sig3(F)}</Fact>
        <Fact id="verdict" label="Verdict">{verdict(F)}</Fact>
        <Fact id="shots" label="Mitigation shots, times">{count(mitigationOverhead(F))}</Fact>
        <Fact id="d50" label="Largest depth, F ≥ 0.5">{maxDepth(width, errs, 0.5)}</Fact>
        <Fact id="d01" label="Largest depth, F ≥ 0.01">{maxDepth(width, errs, 0.01)}</Fact>
      </dl>
      <SettledReadout text={`Width ${width}, depth ${depth}: fidelity ${sig3(F)}, ${verdict(F).toLowerCase()}.`} />
    </div>
  )
}

function FtBench() {
  const [lambda, setLambda] = useState(2.14)
  const [target, setTarget] = useState(1e-6)
  const anchor = { ...BELOW_2024, lambda }
  const d = distanceFromAnchor(target, anchor)
  return (
    <div className="soft-panel p-4 md:p-5" style={panel}>
      <Choice label="Λ" options={LAMBDAS} value={lambda} onChange={setLambda} />
      <Choice label="Target per cycle" options={TARGETS} value={target} onChange={setTarget} />
      <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>Projected from the 2024 measurement: distance 7, 0.143% per cycle.</p>
      <dl style={facts}>
        <Fact id="d" label="Code distance">{d}</Fact>
        <Fact id="perLogical" label="Physical qubits per logical">{whole(patchQubits(d))}</Fact>
        <Fact id="eps" label="Projected error per cycle">{sci(projectEps(d, anchor), 2)}</Fact>
        <Fact id="hundred" label="Qubits for 100 logical">{whole(100 * patchQubits(d))}</Fact>
      </dl>
      <SettledReadout text={`Lambda ${num(lambda, lambda === 2.14 ? 2 : 0)}: distance ${d}, ${whole(patchQubits(d))} physical qubits per logical qubit.`} />
    </div>
  )
}

export default function NisqBudgetLab({ lesson }) {
  const [mode, setMode] = useState('circuit')
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Make your prediction, then read the numbers in the lab." />
      <Choice label="Bench" options={MODES} value={mode} onChange={setMode} />
      {mode === 'circuit' && <CircuitBench />}
      {mode === 'ft' && <FtBench />}
    </div>
  )
}
