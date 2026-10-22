import { useMemo, useState } from 'react'
import { Play, RotateCcw, Link2, Unlink } from 'lucide-react'
import MathText from '../MathText.jsx'
import ProbabilityChart from '../ProbabilityChart.jsx'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import { simulate } from '../../lib/quantum/simulator.js'
import { CHSH_ALICE, CHSH_BOB, CHSH_ROUNDS, playChsh } from './chshGame.js'

// The old lab was a three-slide walkthrough: the states were hardcoded strings
// and "measuring" was a coin flip that could only ever print 00 or 11. Nothing
// was simulated, so the one thing the lesson is about — measure A and watch B
// stop being random — could not be shown at all. This runs the real two-qubit
// statevector through lib/quantum/simulator.js.

const PREPARATIONS = [
  {
    id: 'phi_plus',
    label: 'Φ+ (Bell)',
    latex: '(|00\\rangle + |11\\rangle)/\\sqrt{2}',
    entangled: true,
    steps: [
      { gate: null, caption: 'Both qubits start at 0, independent and definite.' },
      { type: 'H', targets: [0], caption: 'H makes qubit A uncertain. B is untouched and still definite.' },
      { type: 'CX', targets: [1], controls: [0], caption: 'CNOT ties them together. Neither qubit now has a state of its own.' },
    ],
  },
  {
    id: 'psi_plus',
    label: 'Ψ+ (anti-correlated)',
    latex: '(|01\\rangle + |10\\rangle)/\\sqrt{2}',
    entangled: true,
    steps: [
      { gate: null, caption: 'Both qubits start at 0.' },
      { type: 'H', targets: [0], caption: 'H makes qubit A uncertain.' },
      { type: 'CX', targets: [1], controls: [0], caption: 'CNOT entangles them into the Φ+ Bell state.' },
      { type: 'X', targets: [1], caption: 'One X flips B, turning perfect agreement into perfect disagreement.' },
    ],
  },
  {
    id: 'product',
    label: 'Separable (H on both)',
    latex: '(|00\\rangle + |01\\rangle + |10\\rangle + |11\\rangle)/2',
    entangled: false,
    steps: [
      { gate: null, caption: 'Both qubits start at 0.' },
      { type: 'H', targets: [0], caption: 'H makes qubit A uncertain.' },
      { type: 'H', targets: [1], caption: 'H makes B uncertain too, but separately. This is NOT entanglement.' },
    ],
  },
]

const BASES = ['Z', 'X']

function buildGates(preparation, upTo) {
  const gates = []
  preparation.steps.slice(0, upTo + 1).forEach((step, index) => {
    if (!step.type) return
    gates.push({
      id: `s${index}`,
      type: step.type,
      targets: step.targets,
      controls: step.controls || [],
      column: index,
    })
  })
  return gates
}

/** Basis-rotation gates: reading in X means an H first. */
function basisGates(basisA, basisB, startColumn) {
  const gates = []
  if (basisA === 'X') gates.push({ id: 'ra', type: 'H', targets: [0], controls: [], column: startColumn })
  if (basisB === 'X') gates.push({ id: 'rb', type: 'H', targets: [1], controls: [], column: startColumn })
  return gates
}

function QubitDisk({ label, blochLength, outcome, linked, measured = true }) {
  // |r| = 1 means the qubit has a pure state of its own. |r| = 0 means it has
  // none — all the information sits in the correlation, which is chapter 5
  // part 05 ("Each half has no state of its own").
  const isMixed = blochLength < 0.02
  return (
    <div style={{ display: 'grid', placeItems: 'center', gap: 6 }}>
      <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{label}</span>
      <div style={{
        width: 76, height: 76, borderRadius: '50%', display: 'grid', placeItems: 'center',
        background: linked ? 'rgba(var(--accent-rgb),0.12)' : 'var(--surface-soft)',
        border: `2px ${isMixed && outcome === null ? 'dashed' : 'solid'} ${linked ? 'var(--accent)' : 'var(--border)'}`,
        color: linked ? 'var(--accent-strong)' : 'var(--text-primary)',
        fontWeight: 800, fontSize: 18,
      }}>
        {outcome !== null ? <MathText value={`|${outcome}\\rangle`} /> : isMixed ? '?' : <MathText value="|\psi\rangle" />}
      </div>
      <span className="font-mono" style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
        |r| = {blochLength.toFixed(2)}
      </span>
      <span style={{ fontSize: 10, color: 'var(--text-muted)', maxWidth: 96, textAlign: 'center', lineHeight: 1.35 }}>
        {outcome !== null ? (measured ? 'measured' : 'certain, not measured') : isMixed ? 'no state of its own' : 'has its own state'}
      </span>
    </div>
  )
}

export default function EntanglementExplorer({ lesson }) {
  const [prepId, setPrepId] = useState('phi_plus')
  const [step, setStep] = useState(0)
  const [basisA, setBasisA] = useState('Z')
  const [basisB, setBasisB] = useState('Z')
  const [collapse, setCollapse] = useState(null)
  const [shotRun, setShotRun] = useState(null)
  const [game, setGame] = useState(null)

  const prep = PREPARATIONS.find(p => p.id === prepId)
  const lastStep = prep.steps.length - 1
  const isComplete = step === lastStep

  const circuitGates = useMemo(() => buildGates(prep, step), [prep, step])

  // The state as prepared, before any basis rotation or readout.
  const prepared = useMemo(
    () => simulate({ numQubits: 2, gates: circuitGates }),
    [circuitGates],
  )

  const blochA = prepared.reducedStates[0]
  const blochB = prepared.reducedStates[1]
  const lengthA = Math.hypot(blochA.x, blochA.y, blochA.z)
  const lengthB = Math.hypot(blochB.x, blochB.y, blochB.z)
  const isEntangled = isComplete && prep.entangled

  // Measurement circuit: prepare, rotate into the chosen bases, read both out.
  const measurementGates = useMemo(() => {
    const rotationColumn = prep.steps.length
    return [
      ...circuitGates,
      ...basisGates(basisA, basisB, rotationColumn),
      { id: 'ma', type: 'MEASURE', targets: [0], controls: [], column: rotationColumn + 1 },
      { id: 'mb', type: 'MEASURE', targets: [1], controls: [], column: rotationColumn + 1 },
    ]
  }, [circuitGates, basisA, basisB, prep])

  function reset() {
    setStep(0)
    setCollapse(null)
    setShotRun(null)
    setGame(null)
  }

  function choosePrep(id) {
    setPrepId(id)
    setStep(0)
    setCollapse(null)
    setShotRun(null)
    setGame(null)
  }

  function advance() {
    setStep(current => Math.min(current + 1, lastStep))
    setCollapse(null)
    setShotRun(null)
    setGame(null)
  }

  /**
   * Measure qubit A only, then report what B's distribution became. This is the
   * lesson's whole claim, run for real: B's probabilities before the click are
   * 50/50, and after it they are certain, without any gate touching B.
   */
  function measureAOnly() {
    const rotationColumn = prep.steps.length
    const gates = [
      ...circuitGates,
      ...basisGates(basisA, basisB, rotationColumn),
      { id: 'ma', type: 'MEASURE', targets: [0], controls: [], column: rotationColumn + 1 },
    ]
    const run = simulate({ numQubits: 2, gates })
    const outcomeA = run.measurements[0].outcome

    // B's marginal after A collapsed: sum the joint probabilities over A's bit.
    let pB1 = 0
    Object.entries(run.probs).forEach(([label, probability]) => {
      // labelOf prints qubit 1 leftmost, qubit 0 rightmost.
      if (label[0] === '1') pB1 += probability
    })

    setCollapse({ outcomeA, pB1, pB0: 1 - pB1 })
    setShotRun(null)
  }

  function runShots(shots = 200) {
    const counts = {}
    for (let i = 0; i < shots; i += 1) {
      const run = simulate({ numQubits: 2, gates: measurementGates })
      const key = run.measurements.map(m => m.outcome).join('')
      counts[key] = (counts[key] || 0) + 1
    }
    const probabilities = Object.fromEntries(
      Object.entries(counts).map(([key, count]) => [key, count / shots]),
    )
    setShotRun({ counts, probabilities, shots })
    setCollapse(null)
  }

  const agreementRate = shotRun
    ? ((shotRun.counts['00'] || 0) + (shotRun.counts['11'] || 0)) / shotRun.shots
    : null

  const outcomeLabel = basis => (basis === 'X' ? '+ / −' : '0 / 1')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 6 }}>Two-qubit lab</p>
        <h3 className="section-title">Build a Bell pair and watch one measurement decide both qubits</h3>
        <p className="section-subtitle">
          Every number below comes from a real two-qubit statevector, not a script.
        </p>
      </div>

      <GuidedExperiments
        experiments={lesson?.guided_experiments}
        footnote="Run the separable preparation as your control whenever a result looks surprising."
      />

      {/* ── Choose preparation ── */}
      <div className="soft-panel p-4">
        <p className="section-eyebrow" style={{ marginBottom: 10 }}>1 · Choose what to prepare</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {PREPARATIONS.map(option => (
            <button
              key={option.id}
              type="button"
              onClick={() => choosePrep(option.id)}
              aria-pressed={prepId === option.id}
              style={{
                padding: '8px 13px', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontSize: 13,
                border: `1px solid ${prepId === option.id ? 'var(--accent)' : 'var(--border)'}`,
                background: prepId === option.id ? 'rgba(var(--accent-rgb),.12)' : 'var(--surface-soft)',
                color: prepId === option.id ? 'var(--accent-strong)' : 'var(--text-primary)',
              }}
            >{option.label}</button>
          ))}
        </div>
        <p style={{ margin: '10px 0 0', fontSize: 12.5, color: 'var(--text-muted)' }}>
          The separable option is the control experiment: both qubits random, but not entangled.
        </p>
        <p style={{ margin: '6px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
          Try: apply every gate, press Measure qubit A only, then pick the separable option and do the same.
        </p>
      </div>

      {/* ── Step through the circuit ── */}
      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 12 }}>2 · Apply the gates</p>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginBottom: 18 }}>
          {prep.steps.map((item, index) => (
            <div key={index} style={{ flex: 1, textAlign: 'center', opacity: index <= step ? 1 : 0.35 }}>
              <div style={{
                width: 28, height: 28, borderRadius: 999, margin: '0 auto 6px', display: 'grid', placeItems: 'center',
                background: index <= step ? 'var(--cta)' : 'var(--surface-muted)',
                color: index <= step ? 'var(--on-accent)' : 'var(--text-muted)',
                fontWeight: 800, fontSize: 12, fontFamily: 'var(--font-mono)',
              }}>{item.type === 'CX' ? 'CNOT' : item.type || '0'}</div>
              <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-secondary)' }}>
                {index === 0 ? 'start' : `step ${index}`}
              </span>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 20, minHeight: 110 }}>
          <QubitDisk label="Qubit A" blochLength={lengthA} outcome={collapse ? collapse.outcomeA : null} linked={isEntangled} />
          <div style={{ color: isEntangled ? 'var(--accent)' : 'var(--border)', transition: 'color .25s' }}>
            {isEntangled ? <Link2 size={38} aria-hidden="true" /> : <Unlink size={26} aria-hidden="true" />}
          </div>
          <QubitDisk
            label="Qubit B"
            blochLength={lengthB}
            outcome={collapse ? (collapse.pB1 > 0.999 ? 1 : collapse.pB0 > 0.999 ? 0 : null) : null}
            linked={isEntangled}
            measured={false}
          />
        </div>

        <div style={{ marginTop: 16, padding: 14, borderRadius: 12, background: 'var(--surface-soft)', textAlign: 'center' }}>
          <ProbabilityChart probabilities={prepared.probs} shots={100} />
          <p style={{ margin: '10px 0 0', color: 'var(--text-secondary)', fontSize: 13 }}>{prep.steps[step].caption}</p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 16 }}>
          {step < lastStep && (
            <button type="button" className="btn-primary" onClick={advance}>
              <Play size={14} aria-hidden="true" /> Apply {prep.steps[step + 1].type === 'CX' ? 'CNOT' : prep.steps[step + 1].type}
            </button>
          )}
          <button type="button" className="btn-secondary" onClick={reset}><RotateCcw size={14} aria-hidden="true" /> Reset</button>
        </div>
        <SettledReadout
          text={`${prep.label}, ${step === 0 ? 'start' : `step ${step} of ${lastStep}`}. ${prep.steps[step].caption}${isComplete ? ` ${prep.entangled ? 'Entangled' : 'Separable'}: each Bloch vector has length ${lengthA.toFixed(2)}.` : ''}`}
          delay={250}
        />

        {isComplete && (
          <p style={{
            margin: '14px 0 0', padding: '10px 14px', borderRadius: 10, fontSize: 13, lineHeight: 1.65,
            background: 'rgba(var(--accent-rgb),0.06)', border: '1px solid rgba(var(--accent-rgb),0.18)',
            color: 'var(--text-secondary)',
          }}>
            <strong style={{ color: 'var(--accent-strong)' }}>
              {prep.entangled ? 'Entangled.' : 'Separable.'}
            </strong>{' '}
            {prep.entangled
              ? `Each qubit's Bloch vector has shrunk to length ${lengthA.toFixed(2)}. It sits at the centre of the sphere, which is why an entangled qubit cannot be drawn as a point on the surface. The state exists, but only for the pair.`
              : `Both Bloch vectors still have length ${lengthA.toFixed(2)}, so each qubit keeps a perfectly good state of its own. Random is not the same thing as entangled.`}
          </p>
        )}
      </div>

      {/* ── Measure ── */}
      {isComplete && (
        <div className="soft-panel p-4 md:p-5">
          <p className="section-eyebrow" style={{ marginBottom: 10 }}>3 · Measure</p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, marginBottom: 16 }}>
            {[
              { label: 'Qubit A basis', value: basisA, set: setBasisA },
              { label: 'Qubit B basis', value: basisB, set: setBasisB },
            ].map(control => (
              <div key={control.label}>
                <p style={{ margin: '0 0 6px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
                  {control.label}
                </p>
                <div style={{ display: 'flex', gap: 6 }}>
                  {BASES.map(basis => (
                    <button
                      key={basis}
                      type="button"
                      onClick={() => { control.set(basis); setCollapse(null); setShotRun(null) }}
                      aria-pressed={control.value === basis}
                      style={{
                        padding: '6px 14px', borderRadius: 8, cursor: 'pointer',
                        fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 13,
                        border: `1px solid ${control.value === basis ? 'var(--accent)' : 'var(--border)'}`,
                        background: control.value === basis ? 'rgba(var(--accent-rgb),.12)' : 'var(--surface-soft)',
                        color: control.value === basis ? 'var(--accent-strong)' : 'var(--text-secondary)',
                      }}
                    >{basis}</button>
                  ))}
                </div>
                <p style={{ margin: '5px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>
                  outcomes {outcomeLabel(control.value)}
                </p>
              </div>
            ))}
          </div>

          {/* The prediction is asked once, by the guided experiments above
             (PredictPrompt); a second, unchecked set of buttons here only
             competed with it. */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button type="button" className="btn-primary" onClick={measureAOnly}>
              <Play size={14} aria-hidden="true" /> Measure qubit A only
            </button>
            <button type="button" className="btn-secondary" onClick={() => runShots(200)}>
              Measure both, 200 pairs
            </button>
          </div>
          <SettledReadout
            text={collapse
              ? `A returned ${collapse.outcomeA}. B is now P(0) ${(collapse.pB0 * 100).toFixed(0)} percent, P(1) ${(collapse.pB1 * 100).toFixed(0)} percent.`
              : shotRun
                ? `${shotRun.shots} pairs measured in bases ${basisA} and ${basisB}: agreement rate ${(agreementRate * 100).toFixed(1)} percent.`
                : ''}
            delay={150}
          />

          {/* Single-qubit collapse result */}
          {collapse && (
            <div style={{
              marginTop: 16, padding: '14px 16px', borderRadius: 12,
              background: 'var(--surface-soft)', border: '1px solid var(--accent)',
            }}>
              <p style={{ margin: '0 0 8px', fontSize: 13, fontWeight: 800, color: 'var(--accent-strong)' }}>
                A returned {collapse.outcomeA}. Nothing was done to B.
              </p>
              <p className="font-mono" style={{ margin: 0, fontSize: 14, color: 'var(--text-primary)' }}>
                B is now P(0) = {(collapse.pB0 * 100).toFixed(0)}% · P(1) = {(collapse.pB1 * 100).toFixed(0)}%
              </p>
              <p style={{ margin: '8px 0 0', fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                {collapse.pB0 > 0.999 || collapse.pB1 > 0.999
                  ? 'B was a 50/50 coin a moment ago and is now certain. No signal travelled: you cannot steer which value A returns, so B’s owner sees nothing but noise until the two of you compare notes.'
                  : prep.entangled
                    ? 'B is still a 50/50 coin in its own basis. A and B were asked different questions, and for this pair those two answers are unrelated. Set both bases the same and try again.'
                    : 'B is still a 50/50 coin. Measuring A told you nothing about B, because this state was never entangled.'}
              </p>
            </div>
          )}

          {/* Joint statistics */}
          {shotRun && (
            <div style={{ marginTop: 16 }}>
              <ProbabilityChart probabilities={shotRun.probabilities} counts={shotRun.counts} shots={shotRun.shots} />
              <p style={{ margin: '12px 0 0', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                <strong style={{ color: 'var(--text-primary)' }}>
                  Agreement rate {(agreementRate * 100).toFixed(1)}%.
                </strong>{' '}
                {prep.id === 'phi_plus' && basisA === basisB
                  ? 'The two results match every single time, in whichever basis you both pick. Individually each qubit is still perfectly random.'
                  : prep.id === 'phi_plus'
                    ? 'With A and B read in different bases the perfect correlation is gone: mismatched questions give roughly 50/50. The correlation depends on the pair and on the questions asked.'
                    : prep.id === 'psi_plus'
                      ? (basisA !== basisB
                        ? 'With A and B read in different bases there is no pattern: roughly 50/50 agreement.'
                        : basisA === 'Z'
                          ? 'The results disagree every time. Perfect disagreement is just as entangled as perfect agreement.'
                          : 'In X the results agree every time. Ψ+ disagrees in Z and agrees in X.')
                      : 'All four outcomes appear at roughly 25%. Two independently random qubits produce no correlation at all. This is the control case.'}
              </p>
            </div>
          )}
        </div>
      )}

      {/* ── The Bell game ── */}
      {isComplete && (
        <div className="soft-panel p-4 md:p-5">
          <p className="section-eyebrow" style={{ marginBottom: 10 }}>4 · Play the Bell game</p>
          <p style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
            Each round, Alice gets a random bit x and Bob a random bit y. Alice measures along 0° if x = 0 and 90° if x = 1.
            Bob measures along 45° if y = 0 and −45° if y = 1. They win when their answers differ exactly when x = y = 1.
            No prepared list of answers wins more than 75% of rounds.
          </p>
          <button type="button" className="btn-primary" onClick={() => setGame(playChsh(circuitGates))}>
            <Play size={14} aria-hidden="true" /> Play {CHSH_ROUNDS} rounds
          </button>
          <SettledReadout
            text={game ? `${game.rounds} rounds played with ${prep.label}: won ${(game.rate * 100).toFixed(1)} percent, against a classical ceiling of 75 percent.` : ''}
            delay={150}
          />
          {game && (
            <div style={{ marginTop: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(140px, 100%), 1fr))', gap: 10 }}>
                {game.cases.map(c => (
                  <div key={`${c.x}${c.y}`} style={{ padding: '10px 12px', borderRadius: 11, background: 'var(--surface-soft)', border: '1px solid var(--border)' }}>
                    <p className="font-mono" style={{ margin: '0 0 4px', fontSize: 12, fontWeight: 800, color: 'var(--text-primary)' }}>
                      x = {c.x}, y = {c.y}
                    </p>
                    <p style={{ margin: 0, fontSize: 11.5, color: 'var(--text-muted)' }}>
                      {CHSH_ALICE[c.x]}° against {CHSH_BOB[c.y]}°, {c.x & c.y ? 'must differ' : 'must agree'}
                    </p>
                    <p className="font-mono" style={{ margin: '6px 0 0', fontSize: 15, fontWeight: 800, color: 'var(--accent-strong)' }}>
                      {c.played ? ((c.won / c.played) * 100).toFixed(0) : 0}% won
                    </p>
                  </div>
                ))}
              </div>
              <p style={{ margin: '12px 0 0', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                <strong style={{ color: 'var(--text-primary)' }}>Won {(game.rate * 100).toFixed(1)}% of rounds.</strong>{' '}
                {game.rate > 0.78
                  ? 'Above 75%, which no prepared list can reach. The ideal is cos²(22.5°), about 85%, in every case. Each run of 400 rounds wobbles by a couple of points.'
                  : prep.entangled
                    ? 'Entangled, but these four settings are the ones that suit Φ+. Ψ+ flips the Z correlation, so the same axes win only about half the rounds. Switch to Φ+ to see the pair beat 75%.'
                    : 'At or below 75%. A separable pair is a prepared list in disguise, so it cannot cross the classical ceiling.'}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
