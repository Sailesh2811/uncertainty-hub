import { useEffect, useMemo, useRef, useState } from 'react'
import MathText from '../MathText.jsx'
import RichMathText from '../RichMathText.jsx'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'

const COLLAPSE_DELAY_MS = 620
const SQRT1_2 = Math.SQRT1_2

// Real-amplitude states are enough for this lesson: every preset here, and
// every state either basis collapses to, has real amplitudes.
const PREPARATIONS = [
  { id: 'zero',   label: '|0⟩',            latex: '|0\\rangle',                             a0: 1,        a1: 0,        note: 'A definite Z basis state.' },
  { id: 'plus',   label: '|+⟩ (H on |0⟩)', latex: '(|0\\rangle + |1\\rangle)/\\sqrt{2}',    a0: SQRT1_2,  a1: SQRT1_2,  note: 'A definite X basis state.' },
  { id: 'minus',  label: '|−⟩ (H on |1⟩)', latex: '(|0\\rangle - |1\\rangle)/\\sqrt{2}',    a0: SQRT1_2,  a1: -SQRT1_2, note: 'Same Z statistics as |+⟩, opposite phase.' },
  { id: 'biased', label: '75 / 25',        latex: '\\sqrt{0.75}\\,|0\\rangle + \\sqrt{0.25}\\,|1\\rangle', a0: Math.sqrt(0.75), a1: Math.sqrt(0.25), note: 'Superposition does not have to be even.' },
  { id: 'one',    label: '|1⟩',            latex: '|1\\rangle',                             a0: 0,        a1: 1,        note: 'The other definite Z basis state.' },
]

// Hardware only ever measures in Z. Measuring in X means rotating the X axis
// onto Z first (that is what the H before the M is doing) — which is exactly
// the point the lesson's "Measurement in Different Bases" section makes.
const BASES = {
  Z: {
    id: 'Z',
    name: 'Z basis (computational)',
    outcomes: ['0', '1'],
    ketOf: outcome => `|${outcome}\\rangle`,
    rotation: null,
    // Amplitude of each outcome, given amplitudes in the computational basis.
    project: (a0, a1) => [a0, a1],
    // The state the qubit is left in, written in computational amplitudes.
    eigenstate: outcome => (outcome === '0' ? { a0: 1, a1: 0 } : { a0: 0, a1: 1 }),
    blurb: 'The default question: "are you 0 or 1?"',
  },
  X: {
    id: 'X',
    name: 'X basis (+/−)',
    outcomes: ['+', '−'],
    ketOf: outcome => (outcome === '+' ? '|+\\rangle' : '|-\\rangle'),
    rotation: 'H',
    project: (a0, a1) => [(a0 + a1) * SQRT1_2, (a0 - a1) * SQRT1_2],
    eigenstate: outcome => (outcome === '+'
      ? { a0: SQRT1_2, a1: SQRT1_2 }
      : { a0: SQRT1_2, a1: -SQRT1_2 }),
    blurb: 'A rotated question: "are you |+⟩ or |−⟩?"',
  },
}

function probabilitiesIn(basis, a0, a1) {
  const [c0, c1] = basis.project(a0, a1)
  return [c0 * c0, c1 * c1]
}

function ProbabilityBar({ ket, prob, accent, isResult, dimmed }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <div style={{
        width: '100%', position: 'relative', height: 100,
        background: 'var(--surface-soft)',
        borderRadius: 12,
        border: `2px solid ${isResult ? accent : 'var(--border)'}`,
        overflow: 'hidden',
        transition: 'border-color 0.3s',
        opacity: dimmed ? 0.35 : 1,
      }}>
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          height: `${prob * 100}%`,
          background: accent,
          opacity: 0.32,
          transition: 'height 0.5s cubic-bezier(0.34,1.56,0.64,1)',
          borderRadius: '0 0 10px 10px',
        }} />
        <div style={{
          position: 'absolute', top: 8, left: 0, right: 0, textAlign: 'center',
          fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: 16,
          color: isResult ? accent : 'var(--text-secondary)',
          transition: 'color 0.3s',
        }}>
          {(prob * 100).toFixed(0)}%
        </div>
      </div>
      <div style={{
        fontFamily: 'var(--font-mono)', fontSize: 17, fontWeight: 800,
        color: isResult ? accent : 'var(--text-secondary)',
        transition: 'color 0.3s',
      }}>
        <MathText value={ket} />
      </div>
    </div>
  )
}

function HistoryDot({ value, accent }) {
  return (
    <div style={{
      width: 22, height: 22, borderRadius: '50%',
      background: 'var(--surface-soft)',
      border: `2px solid ${accent}`,
      display: 'grid', placeItems: 'center',
      fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 800,
      color: accent,
      flexShrink: 0,
    }}>
      {value}
    </div>
  )
}

function CircuitBox({ glyph, caption, accent }) {
  return (
    <span style={{
      width: 48, height: 44, borderRadius: 10,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1,
      background: 'var(--surface-soft)',
      border: `1.5px solid ${accent}`,
      color: accent,
      fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 900,
    }}>
      {glyph}
      <span style={{ fontSize: 8, opacity: 0.75, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
        {caption}
      </span>
    </span>
  )
}

export default function MeasurementExplorer({ lesson }) {
  const [prepId, setPrepId] = useState('plus')
  const [basisId, setBasisId] = useState('Z')
  const [history, setHistory] = useState([])
  const [collapsed, setCollapsed] = useState(null)
  const [animating, setAnimating] = useState(false)
  const timerRef = useRef(null)

  const prep = PREPARATIONS.find(p => p.id === prepId)
  const basis = BASES[basisId]

  const [pFirst, pSecond] = useMemo(
    () => probabilitiesIn(basis, prep.a0, prep.a1),
    [basis, prep],
  )

  const [firstOutcome, secondOutcome] = basis.outcomes
  const ACCENT_FIRST = 'var(--accent)'
  const ACCENT_SECOND = 'var(--gate-measure-stroke)'

  useEffect(() => () => clearTimeout(timerRef.current), [])

  function sample() {
    return Math.random() < pFirst ? firstOutcome : secondOutcome
  }

  function measure(batch = 1) {
    if (animating) return
    if (batch > 1) {
      const results = Array.from({ length: batch }, sample)
      setHistory(h => [...h, ...results].slice(-2000))
      setCollapsed(results[results.length - 1])
      return
    }
    setAnimating(true)
    setCollapsed(null)
    timerRef.current = setTimeout(() => {
      const result = sample()
      setCollapsed(result)
      setHistory(h => [...h, result].slice(-2000))
      setAnimating(false)
    }, COLLAPSE_DELAY_MS)
  }

  function reset() {
    clearTimeout(timerRef.current)
    setHistory([])
    setCollapsed(null)
    setAnimating(false)
  }

  function choosePrep(id) {
    setPrepId(id)
    reset()
  }

  function chooseBasis(id) {
    setBasisId(id)
    reset()
  }

  const countFirst = history.filter(r => r === firstOutcome).length
  const countSecond = history.length - countFirst
  const total = history.length
  const freqFirst = total > 0 ? countFirst / total : pFirst

  const probFirstAfter = collapsed !== null ? (collapsed === firstOutcome ? 1 : 0) : pFirst
  const probSecondAfter = collapsed !== null ? (collapsed === secondOutcome ? 1 : 0) : pSecond

  // What a *second* measurement would do to the collapsed state — the whole
  // content of the lesson's "Multiple Measurements" section, which the old lab
  // asserted in prose and never demonstrated.
  const afterState = collapsed !== null ? basis.eigenstate(collapsed) : null
  const repeatSame = afterState ? probabilitiesIn(basis, afterState.a0, afterState.a1) : null
  const otherBasis = BASES[basisId === 'Z' ? 'X' : 'Z']
  const repeatOther = afterState ? probabilitiesIn(otherBasis, afterState.a0, afterState.a1) : null

  const isDeterministic = pFirst > 0.999 || pFirst < 0.001

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <style>{`
        @keyframes shakeCollapse {
          0%  { transform: scale(1); }
          20% { transform: scale(1.06) rotate(-1.5deg); }
          40% { transform: scale(0.96) rotate(1.5deg);  }
          60% { transform: scale(1.03) rotate(-0.5deg); }
          80% { transform: scale(0.99); }
          100%{ transform: scale(1);   }
        }
        @keyframes pulseIn {
          0%   { opacity: 0; transform: scale(0.7); }
          60%  { transform: scale(1.1); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes fadeSlideIn { from { opacity:0; transform: translateY(6px); } to { opacity:1; transform: translateY(0); } }
        .collapse-anim { animation: shakeCollapse 0.6s ease; }
        .result-anim   { animation: pulseIn 0.35s ease 0.35s both; }
      `}</style>

      {/* ── Header ── */}
      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 6 }}>Collapse Demonstrator</p>
        <h3 className="section-title">Quantum Measurement</h3>
        <RichMathText as="p" style={{ margin: '8px 0 0', color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.7 }}>
          A measurement is a <strong style={{ color: 'var(--text-primary)' }}>state and a basis together</strong>.
          Prepare a qubit, choose which question to ask it, and watch the same state look random in one basis
          and completely certain in another.
        </RichMathText>
      </div>

      <GuidedExperiments
        experiments={lesson?.guided_experiments}
        footnote="Each experiment is a state and a basis. Set both, predict the split, then measure."
      />

      {/* ── 1. Prepare ── */}
      <div className="soft-panel p-4">
        <p className="section-eyebrow" style={{ marginBottom: 10 }}>1 · Prepare a state</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {PREPARATIONS.map(option => (
            <button
              key={option.id}
              type="button"
              onClick={() => choosePrep(option.id)}
              aria-pressed={prepId === option.id}
              style={{
                padding: '8px 12px', borderRadius: 10, cursor: 'pointer',
                border: `1px solid ${prepId === option.id ? 'var(--accent)' : 'var(--border)'}`,
                background: prepId === option.id ? 'rgba(var(--accent-rgb),.12)' : 'var(--surface-soft)',
                color: prepId === option.id ? 'var(--accent-strong)' : 'var(--text-primary)',
                fontWeight: 700, fontSize: 13,
              }}
            >{option.label}</button>
          ))}
        </div>
        <p style={{ margin: '10px 0 0', fontSize: 12.5, color: 'var(--text-muted)' }}>{prep.note}</p>
        <p style={{ margin: '6px 0 0', fontSize: 12.5, color: 'var(--text-secondary)' }}>
          Try: prepare |+⟩, run 100 shots in the Z basis, then switch to the X basis and run 100 again.
        </p>
      </div>

      {/* ── 2. Choose basis ── */}
      <div className="soft-panel p-4">
        <p className="section-eyebrow" style={{ marginBottom: 10 }}>2 · Choose a measurement basis</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {Object.values(BASES).map(option => (
            <button
              key={option.id}
              type="button"
              onClick={() => chooseBasis(option.id)}
              aria-pressed={basisId === option.id}
              style={{
                // Share the row rather than sitting at content width: at their
                // natural size two of these are just wider than half the rail,
                // so they wrapped and left a column of dead space beside them.
                flex: '1 1 200px', minWidth: 0,
                padding: '10px 14px', borderRadius: 10, cursor: 'pointer', textAlign: 'left',
                border: `1px solid ${basisId === option.id ? 'var(--accent)' : 'var(--border)'}`,
                background: basisId === option.id ? 'rgba(var(--accent-rgb),.12)' : 'var(--surface-soft)',
                color: 'var(--text-primary)', fontWeight: 700, fontSize: 13,
              }}
            >
              {option.name}
              <span style={{ display: 'block', marginTop: 3, fontWeight: 500, fontSize: 12, color: 'var(--text-muted)' }}>
                {option.blurb}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Circuit + prepared distribution ── */}
      <div style={{
        padding: '14px 18px', borderRadius: 14,
        background: 'var(--surface-soft)', border: '1px solid var(--border)',
        display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'center',
      }}>
        <div>
          <p style={{ margin: '0 0 5px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>
            What the hardware runs
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CircuitBox glyph="ψ" caption="prep" accent="var(--gate-cnot-stroke)" />
            <span style={{ color: 'var(--border)', fontSize: 18 }}>──</span>
            {basis.rotation && (
              <>
                <CircuitBox glyph={basis.rotation} caption="rotate" accent="var(--gate-h-stroke)" />
                <span style={{ color: 'var(--border)', fontSize: 18 }}>──</span>
              </>
            )}
            <CircuitBox glyph="M" caption="measure" accent="var(--gate-measure-stroke)" />
          </div>
          <p style={{ margin: '8px 0 0', fontSize: 12, color: 'var(--text-muted)', maxWidth: 320, lineHeight: 1.55 }}>
            {basis.rotation
              ? 'Hardware can only read out in Z, so an X basis measurement is an H that rotates the X axis onto Z, then a normal readout.'
              : 'The computational basis needs no rotation. This is the readout the hardware performs natively.'}
          </p>
        </div>
        <div>
          <p style={{ margin: '0 0 5px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>
            Prepared state
          </p>
          <MathText value={`|\\psi\\rangle = ${prep.latex}`} block className="font-mono" />
          <p style={{ margin: '8px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
            In the {basis.name}:{' '}
            <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
              P({firstOutcome}) = {(pFirst * 100).toFixed(0)}%, P({secondOutcome}) = {(pSecond * 100).toFixed(0)}%
            </strong>
          </p>
          {isDeterministic && (
            <p style={{ margin: '6px 0 0', fontSize: 12.5, color: 'var(--accent-strong)', fontWeight: 600 }}>
              No randomness at all in this basis. The state is already one of its answers.
            </p>
          )}
        </div>
      </div>

      {/* ── Before / After ── */}
      <div className="measurement-before-after" style={{ display: 'grid', gap: 12, alignItems: 'center' }}>
        <div className="soft-panel p-4">
          <p style={{ margin: '0 0 14px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>
            Before measurement
          </p>
          <div style={{ display: 'flex', gap: 12 }}>
            <ProbabilityBar ket={basis.ketOf(firstOutcome)} prob={pFirst} accent={ACCENT_FIRST} isResult={false} dimmed={false} />
            <ProbabilityBar ket={basis.ketOf(secondOutcome)} prob={pSecond} accent={ACCENT_SECOND} isResult={false} dimmed={false} />
          </div>
          <p style={{ margin: '10px 0 0', fontSize: 12, color: 'var(--text-muted)', textAlign: 'center' }}>
            {isDeterministic ? 'One outcome carries all the weight' : 'Both outcomes carry amplitude'}
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
          <div style={{ width: 2, height: 32, background: 'var(--border)', borderRadius: 1 }} />
        </div>

        <div className={`soft-panel p-4 ${animating ? 'collapse-anim' : ''}`}>
          <p style={{ margin: '0 0 14px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>
            After measurement
          </p>
          <div style={{ display: 'flex', gap: 12 }}>
            <ProbabilityBar ket={basis.ketOf(firstOutcome)} prob={probFirstAfter} accent={ACCENT_FIRST} isResult={collapsed === firstOutcome} dimmed={collapsed === secondOutcome} />
            <ProbabilityBar ket={basis.ketOf(secondOutcome)} prob={probSecondAfter} accent={ACCENT_SECOND} isResult={collapsed === secondOutcome} dimmed={collapsed === firstOutcome} />
          </div>
          {collapsed !== null ? (
            <p className="result-anim" style={{ margin: '10px 0 0', fontSize: 13, fontWeight: 700, textAlign: 'center', color: collapsed === firstOutcome ? ACCENT_FIRST : ACCENT_SECOND }}>
              Collapsed to <MathText value={basis.ketOf(collapsed)} />
            </p>
          ) : (
            <p style={{ margin: '10px 0 0', fontSize: 12, color: 'var(--text-muted)', textAlign: 'center' }}>
              {animating ? 'Collapsing…' : 'Press Measure ↓'}
            </p>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', alignItems: 'center' }}>
        <button
          type="button"
          onClick={() => measure(1)}
          disabled={animating}
          style={{
            padding: '12px 32px', borderRadius: 14, fontWeight: 800, fontSize: 15,
            background: animating ? 'var(--surface-muted)' : 'var(--cta)',
            border: '1px solid var(--cta)',
            color: animating ? 'var(--text-muted)' : 'var(--on-accent)',
            cursor: animating ? 'not-allowed' : 'pointer',
            transition: 'all 0.15s', letterSpacing: '0.02em',
          }}
        >
          {animating ? 'Measuring…' : `Measure in ${basis.id}`}
        </button>
        {total > 0 && (
          <button
            type="button"
            onClick={reset}
            style={{
              padding: '12px 20px', borderRadius: 14, fontWeight: 700, fontSize: 14,
              background: 'var(--surface-soft)', border: '1px solid var(--border)',
              color: 'var(--text-secondary)', cursor: 'pointer', transition: 'all 0.15s',
            }}
          >
            Reset
          </button>
        )}
      </div>
      <SettledReadout
        text={collapsed !== null
          ? `Measured in ${basis.id}: collapsed to ${collapsed === '−' ? 'minus' : collapsed === '+' ? 'plus' : collapsed}. ${total} ${total === 1 ? 'shot' : 'shots'} so far, ${countFirst} gave ${firstOutcome} and ${countSecond} gave ${secondOutcome}.`
          : ''}
        delay={150}
      />

      {/* ── Measure again ── */}
      {collapsed !== null && repeatSame && repeatOther && (
        <div className="soft-panel p-4 md:p-5" style={{ animation: 'fadeSlideIn 0.3s ease' }}>
          <p className="section-eyebrow" style={{ marginBottom: 6 }}>Now measure the collapsed qubit again</p>
          <h3 style={{ margin: '0 0 12px', fontSize: 17, fontWeight: 700, color: 'var(--text-primary)' }}>
            Repeatable in this basis, random in the other
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))', gap: 12 }}>
            <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--surface-soft)', border: '1px solid var(--accent)' }}>
              <p style={{ margin: '0 0 6px', fontSize: 12, fontWeight: 800, color: 'var(--accent-strong)' }}>
                Again in {basis.id}
              </p>
              <p className="font-mono" style={{ margin: 0, fontSize: 14, color: 'var(--text-primary)' }}>
                P({basis.outcomes[0]}) = {(repeatSame[0] * 100).toFixed(0)}% · P({basis.outcomes[1]}) = {(repeatSame[1] * 100).toFixed(0)}%
              </p>
              <p style={{ margin: '6px 0 0', fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                Certain, you get <MathText value={basis.ketOf(collapsed)} /> again. The first measurement already
                fixed the answer to this question.
              </p>
            </div>
            <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--surface-soft)', border: '1px solid var(--border)' }}>
              <p style={{ margin: '0 0 6px', fontSize: 12, fontWeight: 800, color: 'var(--text-muted)' }}>
                Instead in {otherBasis.id}
              </p>
              <p className="font-mono" style={{ margin: 0, fontSize: 14, color: 'var(--text-primary)' }}>
                P({otherBasis.outcomes[0]}) = {(repeatOther[0] * 100).toFixed(0)}% · P({otherBasis.outcomes[1]}) = {(repeatOther[1] * 100).toFixed(0)}%
              </p>
              <p style={{ margin: '6px 0 0', fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                A coin flip. Asking the other question destroys the answer you just obtained, which is why
                &ldquo;measurement is repeatable&rdquo; only holds inside one basis.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Repeat the experiment ── */}
      <div className="soft-panel p-4" style={{ textAlign: 'center' }}>
        <p className="section-eyebrow" style={{ marginBottom: 10 }}>3 · Repeat the experiment</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
          {[10, 100, 1000].map(batch => (
            <button key={batch} type="button" className="btn-secondary" onClick={() => measure(batch)} disabled={animating}>
              Run {batch} shots
            </button>
          ))}
        </div>
      </div>

      {/* ── History and statistics ── */}
      {total > 0 && (
        <div className="soft-panel p-4 md:p-5" style={{ animation: 'fadeSlideIn 0.3s ease' }}>
          <p style={{ margin: '0 0 12px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>
            Measurement history ({total} shots in the {basis.id} basis)
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
            {[...history].slice(-30).reverse().map((value, index) => (
              <HistoryDot
                key={index}
                value={value}
                accent={value === firstOutcome ? ACCENT_FIRST : ACCENT_SECOND}
              />
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
            {[
              { ket: basis.ketOf(firstOutcome), count: countFirst, accent: ACCENT_FIRST },
              { ket: basis.ketOf(secondOutcome), count: countSecond, accent: ACCENT_SECOND },
            ].map(stat => (
              <div key={stat.ket} style={{
                padding: '12px 14px', borderRadius: 12, textAlign: 'center',
                background: 'var(--surface-soft)', border: `1px solid ${stat.accent}`,
              }}>
                <p style={{ margin: '0 0 5px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: stat.accent }}>
                  <MathText value={stat.ket} /> outcomes
                </p>
                <p style={{ margin: 0, fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 800, color: stat.accent }}>
                  {stat.count}
                </p>
                <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-secondary)' }}>
                  {((stat.count / total) * 100).toFixed(1)}%
                </p>
              </div>
            ))}

            <div style={{
              padding: '12px 14px', borderRadius: 12, textAlign: 'center',
              background: 'var(--surface-soft)', border: '1px solid var(--border)',
            }}>
              <p style={{ margin: '0 0 5px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
                Converging to
              </p>
              {/* Read off the prepared state and the chosen basis. This tile used
                  to print a hardcoded 50 / 50, so preparing 75/25 produced a lab
                  that called the learner's correct result wrong. */}
              <p style={{ margin: 0, fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 800, color: 'var(--text-primary)' }}>
                {(pFirst * 100).toFixed(0)} / {(pSecond * 100).toFixed(0)}
              </p>
              <p style={{ margin: '4px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>
                theoretical, {basis.id} basis
              </p>
            </div>

            {/* The expectation value from part 06 of the chapter: each first
                outcome counts +1, each second outcome −1, averaged. */}
            <div style={{
              padding: '12px 14px', borderRadius: 12, textAlign: 'center',
              background: 'var(--surface-soft)', border: '1px solid var(--border)',
            }}>
              <p style={{ margin: '0 0 5px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
                Average ⟨{basis.id}⟩
              </p>
              <p style={{ margin: 0, fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 800, color: 'var(--text-primary)' }}>
                {((countFirst - countSecond) / total).toFixed(2)}
              </p>
              <p style={{ margin: '4px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>
                {firstOutcome} counts +1, {secondOutcome} counts −1. Theory {(pFirst - pSecond).toFixed(2)}
              </p>
            </div>
          </div>

          {total >= 10 && (
            <div style={{
              marginTop: 14, padding: '10px 14px', borderRadius: 10,
              background: 'rgba(var(--accent-rgb),0.06)', border: '1px solid rgba(var(--accent-rgb),0.15)',
            }}>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                <strong style={{ color: 'var(--accent-strong)' }}>
                  {isDeterministic ? 'No randomness to average out:' : 'Law of large numbers:'}
                </strong>{' '}
                {isDeterministic
                  ? `Every one of the ${total} shots returned the same outcome, because this state is one of the answers of the ${basis.id} basis. Switch basis above and the same qubit turns into a coin flip.`
                  : `After ${total} shots the split is ${(freqFirst * 100).toFixed(1)}% / ${((1 - freqFirst) * 100).toFixed(1)}%, against a theoretical ${(pFirst * 100).toFixed(0)}% / ${(pSecond * 100).toFixed(0)}%.${
                      Math.abs(freqFirst - pFirst) < 0.05 && total >= 20
                        ? ' Already within five points of theory.'
                        : ' Keep measuring. The gap shrinks as the shot count grows.'
                    }`}
              </p>
            </div>
          )}
        </div>
      )}

      {/* ── Key concept ── */}
      <div style={{ padding: '16px 18px', borderRadius: 14, background: 'var(--surface-soft)', border: '1px solid var(--border)' }}>
        <p style={{ margin: '0 0 10px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>
          The core idea
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(200px, 100%), 1fr))', gap: 12 }}>
          {[
            { icon: '🌊', title: 'Before', body: 'The qubit holds amplitude on both outcomes of whichever basis you are about to use.' },
            { icon: '→', title: 'During', body: 'Measurement asks one question. The basis you pick is that question.' },
            { icon: '◉',  title: 'After',  body: 'The state collapses onto a basis state of that basis, and loses its answer to every other question.' },
          ].map(({ icon, title, body }) => (
            <div key={title} style={{ display: 'flex', gap: 10 }}>
              <span style={{ fontSize: 18, flexShrink: 0, marginTop: 2 }}>{icon}</span>
              <div>
                <p style={{ margin: '0 0 4px', fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{title}</p>
                <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.65 }}>{body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
