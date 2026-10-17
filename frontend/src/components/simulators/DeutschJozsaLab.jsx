import { useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import CircuitRenderer from '../CircuitRenderer'
import MathText from '../MathText.jsx'
import ProbabilityChart from '../ProbabilityChart'
import { runLocalSimulation } from '../../lib/quantum/lessonCircuit.js'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'

// Deutsch–Jozsa, with the oracle as the control.
//
// The lab used to hardwire one balanced oracle, f(x) = x, which makes the
// algorithm impossible to demonstrate: the entire claim is that a single query
// separates constant from balanced, and you cannot see a separation with only
// one side of it on screen. Here the oracle is chosen, the verdict is read off
// the measured register, and the classical query count is shown next to the
// quantum one.
//
// Register: inputs are q0…q(n-1), the phase-kickback target is qn.

const SHOTS = 512
const DEFAULT_ORACLE = 'balanced_first'
const DEFAULT_N = 2

const ORACLES = [
  {
    id: 'constant_0',
    label: 'Constant 0',
    kind: 'constant',
    formula: 'f(x) = 0',
    detail: 'The oracle does nothing at all.',
    build: () => [],
  },
  {
    id: 'constant_1',
    label: 'Constant 1',
    kind: 'constant',
    formula: 'f(x) = 1',
    detail: 'Flips the target for every input, which is a global phase.',
    build: n => [{ gate: 'X', target: n }],
  },
  {
    id: 'balanced_first',
    label: 'Balanced, first bit',
    kind: 'balanced',
    formula: 'f(x) = x_0',
    detail: 'Half the inputs give 0, half give 1.',
    build: n => [{ gate: 'CNOT', control: 0, target: n }],
  },
  {
    id: 'balanced_parity',
    label: 'Balanced, parity',
    kind: 'balanced',
    formula: 'f(x) = x_0 \\oplus x_1 \\oplus \\dots',
    detail: 'Every input bit feeds the target.',
    build: n => Array.from({ length: n }, (_, q) => ({ gate: 'CNOT', control: q, target: n })),
  },
]

/** Prepare the kickback target in |−⟩, spread the inputs, query once, interfere. */
function buildCircuit(oracle, n) {
  const inputs = Array.from({ length: n }, (_, q) => q)
  return [
    { gate: 'X', target: n },
    ...inputs.map(q => ({ gate: 'H', target: q })),
    { gate: 'H', target: n },
    ...oracle.build(n),
    ...inputs.map(q => ({ gate: 'H', target: q })),
    ...inputs.map(q => ({ gate: 'MEASURE', target: q })),
  ]
}

function Verdict({ verdict, expected }) {
  const agrees = verdict === expected

  return (
    <p style={{
      margin: '12px 0 0', padding: '10px 14px', borderRadius: 10,
      background: agrees ? 'rgba(var(--accent-rgb),0.06)' : 'var(--danger-soft)',
      border: `1px solid ${agrees ? 'rgba(var(--accent-rgb),0.2)' : 'var(--danger-border)'}`,
      fontSize: 12.5, color: agrees ? 'var(--text-primary)' : 'var(--danger)',
    }}>
      {agrees
        ? `All-zeros means constant, anything else means balanced. The register says ${verdict}, after exactly one query.`
        : `Expected ${expected}, read ${verdict}.`}
    </p>
  )
}

export default function DeutschJozsaLab({ lesson }) {
  const [oracleId, setOracleId] = useState(DEFAULT_ORACLE)
  const [n, setN] = useState(DEFAULT_N)
  const [runSeed, setRunSeed] = useState(0)

  const oracle = ORACLES.find(entry => entry.id === oracleId) || ORACLES[0]
  const circuit = useMemo(() => buildCircuit(oracle, n), [oracle, n])

  const outcome = useMemo(() => {
    void runSeed
    return runLocalSimulation(circuit, { shots: SHOTS })?.result || { counts: {}, probabilities: {} }
  }, [circuit, runSeed])

  const counts = outcome.counts || {}
  const read = Object.entries(counts).sort(([, a], [, b]) => b - a)[0]?.[0] || ''
  const verdict = read && /^0+$/.test(read) ? 'constant' : 'balanced'

  // The classical worst case: you must check one more than half the inputs
  // before a constant function is ruled out.
  const classicalQueries = 2 ** (n - 1) + 1

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="soft-panel p-4">
        <div className="section-heading" style={{ marginBottom: 14 }}>
          <p className="section-eyebrow">Deutsch-Jozsa</p>
          <h3 className="section-title">One query decides it</h3>
          <p className="section-subtitle" style={{ marginTop: 4 }}>
            Choose an oracle without telling the algorithm which kind it is.
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}>
          <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)' }}>
            Try: pick Constant 1, then Balanced, parity, and read the register below after each one query.
          </p>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => { setOracleId(DEFAULT_ORACLE); setN(DEFAULT_N) }}
            disabled={oracleId === DEFAULT_ORACLE && n === DEFAULT_N}
          >
            Reset
          </button>
        </div>

        <p className="section-eyebrow" style={{ marginBottom: 8 }}>Oracle</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 168px), 1fr))', gap: 8 }}>
          {ORACLES.map(entry => {
            const active = entry.id === oracleId
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => setOracleId(entry.id)}
                aria-pressed={active}
                style={{
                  padding: '9px 12px', borderRadius: 10, cursor: 'pointer', textAlign: 'left',
                  border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                  background: active ? 'rgba(var(--accent-rgb),.12)' : 'var(--surface-soft)',
                  color: active ? 'var(--accent-strong)' : 'var(--text-secondary)',
                  transition: 'border-color .15s ease, background .15s ease, color .15s ease',
                }}
              >
                <span style={{ display: 'block', fontSize: 12.5, fontWeight: 700 }}>{entry.label}</span>
                <span style={{ display: 'block', marginTop: 3, fontSize: 13, color: 'var(--text-primary)' }}>
                  <MathText raw value={entry.formula} />
                </span>
              </button>
            )
          })}
        </div>
        <p style={{ margin: '10px 0 0', fontSize: 11.5, color: 'var(--text-muted)' }}>{oracle.detail}</p>

        <p className="section-eyebrow" id="dj-input-qubits" style={{ margin: '14px 0 8px' }}>Input qubits</p>
        <div role="group" aria-labelledby="dj-input-qubits" style={{ display: 'flex', gap: 6 }}>
          {[1, 2, 3].map(value => {
            const active = value === n
            return (
              <button
                key={value}
                type="button"
                onClick={() => setN(value)}
                aria-pressed={active}
                style={{
                  padding: '6px 14px', borderRadius: 9, cursor: 'pointer',
                  fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 13,
                  border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                  background: active ? 'rgba(var(--accent-rgb),.12)' : 'var(--surface-soft)',
                  color: active ? 'var(--accent-strong)' : 'var(--text-secondary)',
                }}
              >{value}</button>
            )
          })}
        </div>
      </div>

      <GuidedExperiments
        experiments={lesson?.guided_experiments}
        footnote="Predict the register before you look: all zeros, or something else?"
      />

      <div className="lab-grid" data-min="narrow">
        <div className="value-card">
          <span className="value-label">Classical worst case</span>
          <p style={{ margin: 0, fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
            {classicalQueries}
          </p>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            queries, <MathText raw value={`2^{${n - 1}} + 1`} />
          </p>
        </div>
        <div className="value-card">
          <span className="value-label">Quantum</span>
          <p style={{ margin: 0, fontSize: 20, fontWeight: 700, color: 'var(--accent-strong)', fontFamily: 'var(--font-mono)' }}>
            1
          </p>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>query, every time</p>
        </div>
        <div className="value-card">
          <span className="value-label">Verdict</span>
          <p style={{ margin: 0, fontSize: 20, fontWeight: 700, color: 'var(--text-primary)' }}>
            {verdict}
          </p>
          <p className="text-sm mt-1 font-mono" style={{ color: 'var(--text-secondary)' }}>
            read {read || '·'}
          </p>
        </div>
      </div>

      <div className="soft-panel p-4">
        <p className="section-eyebrow" style={{ marginBottom: 10 }}>Circuit, one oracle call, between two layers of H</p>
        <div className="lab-strip">
          <CircuitRenderer operations={circuit} initialState={`|${'0'.repeat(n + 1)}>`} />
        </div>
      </div>

      <div className="soft-panel p-4">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
          <p className="section-eyebrow" style={{ margin: 0 }}>Input register after one query</p>
          <button
            type="button"
            onClick={() => setRunSeed(seed => seed + 1)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '6px 12px', borderRadius: 9, cursor: 'pointer', fontSize: 12, fontWeight: 600,
              border: '1px solid var(--border)', background: 'var(--surface-soft)', color: 'var(--text-secondary)',
            }}
          >
            <RefreshCw size={12} aria-hidden="true" />
            Re-sample {SHOTS} shots
          </button>
        </div>
        <SettledReadout
          text={`${oracle.label} oracle, ${n} input ${n === 1 ? 'qubit' : 'qubits'}: the register reads ${read || 'nothing'}, so the verdict is ${verdict}, after one query. Classically, up to ${classicalQueries} queries.`}
          delay={250}
        />

        <ProbabilityChart probabilities={outcome.probabilities || {}} counts={counts} shots={SHOTS} />
        <Verdict verdict={verdict} expected={oracle.kind} />
      </div>
    </div>
  )
}
