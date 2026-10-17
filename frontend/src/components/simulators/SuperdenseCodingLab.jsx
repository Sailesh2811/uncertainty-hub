import { useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import CircuitRenderer from '../CircuitRenderer'
import MathText from '../MathText.jsx'
import ProbabilityChart from '../ProbabilityChart'
import { runLocalSimulation } from '../../lib/quantum/lessonCircuit.js'
import { stateLatex } from '../../lib/quantum/stateLatex.js'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'

// Superdense coding, with the message as the control the reader actually turns.
//
// The lab used to be a fixed circuit that sent "11" and nothing else, so three
// of the four encodings the lesson teaches were unreachable. The protocol only
// makes its point across all four: the shared pair never changes, Alice's one
// local gate is the entire difference, and Bob reads two bits back every time.
//
// Encoding table and Bob's decode both follow the lesson's own math block:
// 00 → I, 01 → X, 10 → Z, 11 → XZ, decoded by CNOT(0→1) then H(0).

const SHOTS = 512

const MESSAGES = [
  { bits: '00', gates: [], gateLabel: 'I', bell: '\\Phi^{+}' },
  { bits: '01', gates: [{ gate: 'X', target: 0 }], gateLabel: 'X', bell: '\\Psi^{+}' },
  { bits: '10', gates: [{ gate: 'Z', target: 0 }], gateLabel: 'Z', bell: '\\Phi^{-}' },
  { bits: '11', gates: [{ gate: 'Z', target: 0 }, { gate: 'X', target: 0 }], gateLabel: 'XZ', bell: '\\Psi^{-}' },
]

const SHARE = [
  { gate: 'H', target: 0 },
  { gate: 'CNOT', control: 0, target: 1 },
]

const DECODE = [
  { gate: 'CNOT', control: 0, target: 1 },
  { gate: 'H', target: 0 },
]

const MEASURE = [
  { gate: 'MEASURE', target: 0 },
  { gate: 'MEASURE', target: 1 },
]

function stageState(operations) {
  const run = runLocalSimulation(operations, { shots: 1 })
  return stateLatex(run?.result?.amplitudes || {})
}

function Stage({ index, title, who, latex, note, accent }) {
  return (
    <div className="soft-panel p-3">
      <p style={{ margin: 0, display: 'flex', alignItems: 'baseline', gap: 6, flexWrap: 'wrap' }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)' }}>{index}</span>
        <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)' }}>{title}</span>
        <span style={{ fontSize: 11, fontWeight: 700, color: accent, letterSpacing: '0.04em' }}>{who}</span>
      </p>
      <div className="lab-strip" style={{ marginTop: 8 }}>
        <div style={{ fontSize: 15, color: 'var(--text-primary)', minWidth: 'max-content' }}>
          {latex ? <MathText raw value={latex} /> : <span style={{ color: 'var(--text-muted)' }}>, </span>}
        </div>
      </div>
      <p style={{ margin: '6px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>{note}</p>
    </div>
  )
}

export default function SuperdenseCodingLab({ lesson }) {
  const [bits, setBits] = useState('11')
  const [runSeed, setRunSeed] = useState(0)

  const message = MESSAGES.find(entry => entry.bits === bits) || MESSAGES[0]

  const stages = useMemo(() => ({
    shared: stageState(SHARE),
    encoded: stageState([...SHARE, ...message.gates]),
  }), [message])

  const outcome = useMemo(() => {
    void runSeed
    const run = runLocalSimulation([...SHARE, ...message.gates, ...DECODE, ...MEASURE], { shots: SHOTS })
    return run?.result || { counts: {}, probabilities: {} }
  }, [message, runSeed])

  const counts = outcome.counts || {}
  const readBits = Object.entries(counts).sort(([, a], [, b]) => b - a)[0]?.[0] || ''
  const correct = readBits === bits

  const circuit = [...SHARE, ...message.gates, ...DECODE, ...MEASURE]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Above the lab, so the message picker sits directly over the states
          it changes. */}
      <GuidedExperiments
        experiments={lesson?.guided_experiments}
        footnote="Watch the shared pair: it is identical for every message until Alice acts."
      />

      <div className="soft-panel p-4">
        <div className="section-heading" style={{ marginBottom: 14 }}>
          <p className="section-eyebrow">Superdense Coding</p>
          <h3 className="section-title">One qubit travels, two bits arrive</h3>
          <p className="section-subtitle" style={{ marginTop: 4 }}>
            Pick Alice&rsquo;s message. Only her single gate changes.
          </p>
        </div>

        <p className="section-eyebrow" style={{ marginBottom: 8 }}>Alice&rsquo;s message</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {MESSAGES.map(entry => {
            const active = entry.bits === bits
            return (
              <button
                key={entry.bits}
                type="button"
                onClick={() => setBits(entry.bits)}
                aria-pressed={active}
                style={{
                  padding: '8px 14px', borderRadius: 10, cursor: 'pointer',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
                  border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                  background: active ? 'rgba(var(--accent-rgb),.12)' : 'var(--surface-soft)',
                  color: active ? 'var(--accent-strong)' : 'var(--text-secondary)',
                  transition: 'border-color .15s ease, background .15s ease, color .15s ease',
                }}
              >
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: 15 }}>{entry.bits}</span>
                <span style={{ fontSize: 10.5, opacity: 0.85 }}>apply {entry.gateLabel}</span>
              </button>
            )
          })}
        </div>
        <p style={{ margin: '10px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
          Try: send each of the four messages and check that stage 1 never changes while Bob always reads the bits Alice chose.
        </p>
      </div>

      <div className="lab-grid">
        <Stage
          index="1"
          title="Shared pair"
          who="BEFORE ANY MESSAGE"
          latex={stages.shared}
          note="Prepared in advance. Alice holds q0, Bob holds q1."
          accent="var(--text-muted)"
        />
        <Stage
          index="2"
          title={`Alice applies ${message.gateLabel}`}
          who="LOCAL, q0 ONLY"
          latex={stages.encoded}
          note="One local gate moves the pair onto a different Bell state."
          accent="var(--accent-strong)"
        />
      </div>

      <div className="soft-panel p-4">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '4px 10px' }}>
          <span className="section-eyebrow" style={{ margin: 0 }}>Bell state</span>
          <span style={{ fontSize: 16, color: 'var(--text-primary)' }}>
            <MathText raw value={`\\ket{${message.bell}}`} />
          </span>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            The four messages map onto the four orthogonal Bell states, which is why Bob can always tell them apart.
          </span>
        </div>
      </div>

      <div className="soft-panel p-4">
        <p className="section-eyebrow" style={{ marginBottom: 10 }}>Full circuit, share, encode, decode</p>
        <div className="lab-strip">
          <CircuitRenderer operations={circuit} initialState="|00>" />
        </div>
      </div>

      <div className="soft-panel p-4">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
          <p className="section-eyebrow" style={{ margin: 0 }}>Bob&rsquo;s readout</p>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => setRunSeed(seed => seed + 1)}
          >
            <RefreshCw size={12} aria-hidden="true" />
            Re-sample {SHOTS} shots
          </button>
        </div>

        <ProbabilityChart probabilities={outcome.probabilities || {}} counts={counts} shots={SHOTS} />

        <p style={{
          margin: '12px 0 0', padding: '10px 14px', borderRadius: 10,
          background: 'rgba(var(--accent-rgb),0.06)', border: '1px solid rgba(var(--accent-rgb),0.2)',
          fontSize: 12.5, color: 'var(--text-primary)',
        }}>
          {correct
            ? `Bob read ${readBits} on every shot, exactly the two bits Alice chose, from one travelling qubit.`
            : `Bob read ${readBits || '·'}, which does not match ${bits}.`}
        </p>
        <SettledReadout
          text={`Message ${bits}, Alice applies ${message.gateLabel}. Sample ${runSeed + 1}: Bob read ${readBits || 'nothing'}${correct ? ` on all ${SHOTS} shots, a match` : `, which does not match ${bits}`}.`}
        />
      </div>
    </div>
  )
}
