import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react'
import CircuitRenderer from '../CircuitRenderer'
import MathText from '../MathText.jsx'
import RichMathText from '../RichMathText.jsx'
import { groverTimeline, iterationOutline, optimalIterations, successCurve } from '../../lib/quantum/grover.js'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'

// Amplitude amplification with the register size, the marked item and the
// half-step all in the reader's hands.
//
// Two things a reader has to *see*, not be told: the oracle flips a sign and
// moves no probability (so the amplitude chart and the probability chart sit
// one above the other — at the oracle step the top one changes and the bottom
// one does not); and Grover is a rotation, so past ⌊π/4·√N⌋ iterations the
// hit probability falls again (the curve on the right, with the optimum
// marked and the current step on it).

const CHART_H = 150
const ZERO_Y = CHART_H / 2
const MAX_BAR = 64

const stateLabel = (index, n) => index.toString(2).padStart(n, '0')

const pill = (active, extra = {}) => ({
  padding: '6px 12px', borderRadius: 9, cursor: 'pointer',
  fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 13,
  border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
  background: active ? 'rgba(var(--accent-rgb),.12)' : 'var(--surface-soft)',
  color: active ? 'var(--accent-strong)' : 'var(--text-secondary)',
  ...extra,
})

// ── Signed amplitudes over probabilities ─────────────────────

function AmplitudeChart({ step, target, n }) {
  const N = 2 ** n
  const compact = N > 8
  const gridLines = [1, 0.5, 0, -0.5]
  const maxProb = Math.max(...step.amplitudes.map(a => a * a), 1e-9)

  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
      <div style={{ width: 34, flexShrink: 0, position: 'relative', height: CHART_H }}>
        <span style={{ position: 'absolute', left: 0, top: -18, fontSize: 9.5, fontWeight: 700, letterSpacing: '0.08em', color: 'var(--text-muted)' }}>AMP</span>
        {gridLines.map(v => (
          <span key={v} style={{
            position: 'absolute', right: 2, top: ZERO_Y - v * MAX_BAR - 7,
            fontSize: 9.5, fontFamily: 'var(--font-mono)', fontWeight: 600,
            color: v === 0 ? 'var(--text-secondary)' : 'var(--text-muted)',
          }}>{v.toFixed(1)}</span>
        ))}
      </div>

      <div style={{ flex: 1, minWidth: 0, position: 'relative' }}>
        <div style={{ position: 'absolute', inset: '0 0 auto 0', height: CHART_H, pointerEvents: 'none' }}>
          {gridLines.map(v => (
            <div key={v} style={{
              position: 'absolute', left: 0, right: 0, top: ZERO_Y - v * MAX_BAR,
              height: v === 0 ? 2 : 1,
              background: v === 0 ? 'var(--text-secondary)' : 'var(--border)',
              opacity: v === 0 ? 0.55 : 0.4,
            }} />
          ))}
          <div style={{ position: 'absolute', left: 0, right: 0, top: ZERO_Y - step.mean * MAX_BAR, borderTop: '1.5px dashed rgba(var(--accent-rgb),0.7)' }}>
            <span style={{
              position: 'absolute', left: 0, top: -8, fontSize: 9, fontFamily: 'var(--font-mono)', fontWeight: 700,
              color: 'var(--accent-strong)', background: 'var(--bg-card)', padding: '0 4px', borderRadius: 4,
            }}>mean {step.mean.toFixed(2)}</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: compact ? 2 : 8 }}>
          {step.amplitudes.map((amp, index) => {
            const isTarget = index === target
            const isNegative = amp < -1e-9
            const barH = Math.max(Math.abs(amp) * MAX_BAR, 2)
            const prob = amp * amp
            const accent = isTarget ? 'var(--accent)' : 'var(--text-muted)'
            const fill = isTarget ? 'rgba(var(--accent-rgb),0.45)' : 'var(--surface-muted)'

            return (
              <div key={index} style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                {/* Signed amplitude */}
                <div style={{ position: 'relative', height: CHART_H }}>
                  {isTarget && (
                    <span style={{
                      position: 'absolute', left: '50%', top: -18, transform: 'translateX(-50%)',
                      fontSize: 9, fontWeight: 800, letterSpacing: '0.1em', whiteSpace: 'nowrap',
                      color: 'var(--accent-strong)',
                    }}>{step.oracleActive ? '▼ MARKED · SIGN FLIPPED' : 'MARKED'}</span>
                  )}
                  <div style={{
                    position: 'absolute', left: compact ? '6%' : '14%', right: compact ? '6%' : '14%',
                    top: isNegative ? ZERO_Y : ZERO_Y - barH, height: barH,
                    background: fill,
                    border: `1.5px ${isNegative ? 'dashed' : 'solid'} ${accent}`,
                    borderRadius: isNegative ? '2px 2px 7px 7px' : '7px 7px 2px 2px',
                    transition: 'all 0.4s cubic-bezier(0.34,1.4,0.64,1)',
                    boxShadow: isTarget && step.oracleActive ? '0 0 0 3px rgba(var(--accent-rgb),0.18)' : 'none',
                  }} />
                  {!compact && (
                    <div style={{
                      position: 'absolute', left: 0, right: 0,
                      top: isNegative ? ZERO_Y + barH + 3 : ZERO_Y - barH - 15,
                      textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: 10.5, fontWeight: 700,
                      color: isTarget ? 'var(--accent-strong)' : 'var(--text-muted)',
                    }}>{amp >= 0 ? '+' : '−'}{Math.abs(amp).toFixed(2)}</div>
                  )}
                </div>

                {/* Probability = amplitude², always ≥ 0. The oracle step leaves this row untouched. */}
                <div style={{ position: 'relative', height: 44, marginTop: 10, borderTop: '1px solid var(--border)' }}>
                  <div style={{
                    position: 'absolute', left: compact ? '6%' : '14%', right: compact ? '6%' : '14%', bottom: 0,
                    height: Math.max((prob / maxProb) * 40, 2),
                    background: isTarget ? 'var(--accent)' : 'var(--text-muted)', opacity: isTarget ? 0.85 : 0.35,
                    borderRadius: '3px 3px 0 0', transition: 'height 0.4s ease',
                  }} />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, paddingTop: 6 }}>
                  <span style={{
                    fontFamily: 'var(--font-mono)', fontSize: compact ? 8.5 : 12, fontWeight: 800,
                    color: isTarget ? 'var(--accent-strong)' : 'var(--text-secondary)',
                    writingMode: compact ? 'vertical-rl' : undefined,
                  }}>{compact ? stateLabel(index, n) : <MathText raw value={`\\ket{${stateLabel(index, n)}}`} />}</span>
                  {!compact && (
                    <span style={{ fontSize: 10.5, fontWeight: 700, color: isTarget ? 'var(--accent)' : 'var(--text-muted)' }}>
                      {(prob * 100).toFixed(0)}%
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ── Hit probability against iterations ───────────────────────

function SuccessCurve({ n, iterations, current }) {
  const points = successCurve(n, iterations)
  const best = optimalIterations(n)
  const W = 260, H = 120, L = 34, R = 10, T = 12, B = 26
  const x = k => L + (k / Math.max(iterations, 1)) * (W - L - R)
  const y = p => T + (1 - p) * (H - T - B)
  const path = points.map(pt => `${x(pt.k).toFixed(1)},${y(pt.p).toFixed(1)}`).join(' ')

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', maxWidth: W * 2, height: 'auto', display: 'block', margin: '0 auto', overflow: 'visible' }} role="img" aria-label="Hit probability after each iteration">
      {[0, 0.5, 1].map(p => (
        <g key={p}>
          <line x1={L} x2={W - R} y1={y(p)} y2={y(p)} stroke="var(--border)" strokeWidth="0.8" />
          <text x={L - 6} y={y(p) + 3} textAnchor="end" fontSize="8.5" fontFamily="var(--font-mono)" fill="var(--text-muted)">{Math.round(p * 100)}%</text>
        </g>
      ))}
      <polyline points={path} fill="none" stroke="var(--accent)" strokeWidth="1.8" strokeLinejoin="round" />
      {points.map(pt => {
        const isBest = pt.k === best
        const isNow = pt.k === current
        return (
          <g key={pt.k}>
            <circle cx={x(pt.k)} cy={y(pt.p)} r={isNow ? 4.5 : isBest ? 3.5 : 2}
              fill={isNow ? 'var(--accent-strong)' : isBest ? 'var(--bg-card)' : 'var(--text-muted)'}
              stroke={isBest || isNow ? 'var(--accent-strong)' : 'none'} strokeWidth="1.6" />
            <text x={x(pt.k)} y={H - B + 12} textAnchor="middle" fontSize="8.5" fontFamily="var(--font-mono)"
              fontWeight={isNow || isBest ? 800 : 500} fill={isNow ? 'var(--accent-strong)' : 'var(--text-muted)'}>{pt.k}</text>
            {isBest && (
              <text x={x(pt.k)} y={y(pt.p) - 8} textAnchor="middle" fontSize="8" fontWeight="800" letterSpacing="0.08em" fill="var(--accent-strong)">BEST</text>
            )}
          </g>
        )
      })}
      <text x={(L + W - R) / 2} y={H - 2} textAnchor="middle" fontSize="8.5" fill="var(--text-muted)">iterations completed</text>
    </svg>
  )
}

// ── Which item the oracle marks ───────────────────────────────

function StatePicker({ n, target, onPick }) {
  const N = 2 ** n
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      {Array.from({ length: N }, (_, i) => (
        <button
          key={i}
          type="button"
          aria-pressed={i === target}
          onClick={() => onPick(i)}
          style={pill(i === target, { padding: N > 8 ? '4px 7px' : '6px 10px', fontSize: N > 8 ? 11.5 : 13 })}
          title={`Mark |${stateLabel(i, n)}⟩`}
        >
          <MathText raw value={`\\ket{${stateLabel(i, n)}}`} />
        </button>
      ))}
    </div>
  )
}

// ── Step scrubber with named stages ───────────────────────────

function StepControls({ timeline, step, onStep }) {
  const last = timeline.length - 1
  const current = timeline[step]
  const tone = current.kind === 'oracle' ? 'var(--gate-z-stroke)' : current.kind === 'diffusion' ? 'var(--accent-strong)' : 'var(--text-secondary)'

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <button type="button" className="cs-btn" onClick={() => onStep(0)} disabled={step === 0} title="Back to the start" aria-label="Back to the start"><RotateCcw size={13} aria-hidden="true" /></button>
        <button type="button" className="cs-btn" onClick={() => onStep(Math.max(0, step - 1))} disabled={step === 0} aria-label="Previous half-step"><ChevronLeft size={14} aria-hidden="true" /></button>
        <input
          type="range" min={0} max={last} step={1} value={step}
          onChange={e => onStep(Number(e.target.value))}
          aria-label="Algorithm step"
          aria-valuetext={`Step ${step + 1} of ${last + 1}: ${current.kind === 'superposition' ? 'Hadamard on every qubit' : current.kind === 'oracle' ? `oracle ${current.iteration}` : `diffusion ${current.iteration}`}`}
          style={{ flex: 1, minWidth: 140, accentColor: 'var(--accent)' }}
        />
        <button type="button" className="cs-btn" onClick={() => onStep(Math.min(last, step + 1))} disabled={step === last} aria-label="Next half-step"><ChevronRight size={14} aria-hidden="true" /></button>
      </div>

      {/* Every half-step as a chip, so the reader can see the O·D·O·D rhythm
          and jump to a stage by name rather than by counting slider ticks. */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 10 }}>
        {timeline.map((s, i) => (
          <button
            key={i}
            type="button"
            onClick={() => onStep(i)}
            aria-current={i === step ? 'step' : undefined}
            style={{
              minHeight: 24, minWidth: 28, padding: '3px 8px', borderRadius: 4, cursor: 'pointer', fontSize: 10.5, fontWeight: 700,
              fontFamily: 'var(--font-mono)', letterSpacing: '0.04em',
              border: `1px solid ${i === step ? tone : 'var(--border)'}`,
              background: i === step ? 'color-mix(in srgb, currentColor 10%, transparent)' : 'var(--surface-soft)',
              color: i === step ? tone : 'var(--text-muted)',
            }}
          >
            {s.kind === 'superposition' ? 'H⊗n' : s.kind === 'oracle' ? `O${s.iteration}` : `D${s.iteration}`}
            <span className="sr-only">
              {s.kind === 'superposition' ? ', Hadamard on every qubit' : s.kind === 'oracle' ? `, oracle ${s.iteration}` : `, diffusion ${s.iteration}`}
            </span>
          </button>
        ))}
      </div>

      <p style={{ margin: '10px 0 0', fontSize: 13, color: 'var(--text-primary)', fontWeight: 600 }}>
        <span style={{ color: tone }}>{current.title}</span>
      </p>
      <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>{current.subtitle}</p>
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────

const DEFAULT_N = 2
const DEFAULT_TARGET = 3
const DEFAULT_STEP = 2

export default function GroverExplorer({ lesson }) {
  const [n, setN] = useState(DEFAULT_N)
  const [target, setTarget] = useState(DEFAULT_TARGET)
  const [step, setStep] = useState(DEFAULT_STEP)

  const N = 2 ** n
  const best = optimalIterations(n)
  const maxIterations = best + 2
  const safeTarget = Math.min(target, N - 1)
  const timeline = useMemo(() => groverTimeline(n, safeTarget, maxIterations), [n, safeTarget, maxIterations])
  const safeStep = Math.min(step, timeline.length - 1)
  const current = timeline[safeStep]
  const completed = current.kind === 'oracle' ? current.iteration - 1 : current.iteration
  const hit = current.amplitudes[safeTarget] ** 2

  // The circuit for one pass, split where the algorithm splits: the oracle
  // marks, the diffusion amplifies. Shown as two diagrams rather than one
  // twelve-gate strip, so a reader can point at which half moved the bars.
  const outline = iterationOutline(n)
  const diffusion = outline.slice(n + 1)
  // The oracle for the item actually picked: X on every wire whose digit of
  // the label is 0 turns that item into |11...1⟩, the flip marks it, and the
  // same X gates turn it back. Labels are little-endian like the rest of the
  // app (labelOf in simulator.js, Qiskit): the rightmost digit is q0.
  const targetLabel = stateLabel(safeTarget, n)
  const zeroWires = [...targetLabel]
    .flatMap((bit, i) => (bit === '0' ? [n - 1 - i] : []))
    .sort((a, b) => a - b)
  const wrap = zeroWires.map((q) => ({ gate: 'X', target: q, label: 'X' }))
  const oracle = [...wrap, ...outline.slice(n, n + 1), ...wrap]

  function changeQubits(value) {
    setN(value)
    setTarget(Math.min(target, 2 ** value - 1))
    setStep(2)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="soft-panel p-4 md:p-5">
        <div className="section-heading" style={{ marginBottom: 10 }}>
          <p className="section-eyebrow">Amplitude Amplification</p>
          <h3 className="section-title">A phase flip you cannot see, turned into an answer</h3>
        </div>
        <RichMathText as="p" style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13.5, lineHeight: 1.7 }}>
          The oracle only changes a sign, no probability moves. Reflecting about the mean converts
          that hidden sign into height. Repeat about √N times; repeat too often and it unwinds.
        </RichMathText>
      </div>

      <GuidedExperiments
        experiments={lesson?.guided_experiments}
        footnote="Step through one half-step at a time and watch which stage moves probability."
      />

      {/* ── Controls ── */}
      <div className="soft-panel p-4 md:p-5" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
            Try: pick N=16, then step forward and watch the hit probability peak after {optimalIterations(4)} iterations and fall after that.
          </p>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => { setN(DEFAULT_N); setTarget(DEFAULT_TARGET); setStep(DEFAULT_STEP) }}
            disabled={n === DEFAULT_N && target === DEFAULT_TARGET && step === DEFAULT_STEP}
          >
            Reset
          </button>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'flex-start' }}>
          <div>
            <span className="section-eyebrow" id="grover-search-space" style={{ display: 'block', marginBottom: 8 }}>Search space</span>
            <div role="group" aria-labelledby="grover-search-space" style={{ display: 'flex', gap: 6 }}>
              {[2, 3, 4].map(value => (
                <button key={value} type="button" onClick={() => changeQubits(value)} aria-pressed={n === value} style={pill(n === value)}>
                  N={2 ** value}
                </button>
              ))}
            </div>
          </div>
          <div style={{ flex: 1, minWidth: 220 }}>
            <span className="section-eyebrow" style={{ display: 'block', marginBottom: 8 }}>
              Marked item, the one the oracle recognises
            </span>
            <StatePicker n={n} target={safeTarget} onPick={setTarget} />
          </div>
        </div>

        <div>
          <span className="section-eyebrow" style={{ display: 'block', marginBottom: 8 }}>Timeline</span>
          <StepControls timeline={timeline} step={safeStep} onStep={setStep} />
        </div>
      </div>

      {/* ── Amplitudes over probabilities ── */}
      <div className="soft-panel p-4 md:p-5">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, flexWrap: 'wrap', marginBottom: 26 }}>
          <p className="section-eyebrow" style={{ margin: 0 }}>Signed amplitudes · probabilities beneath</p>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Dashed bar below the axis = negative amplitude. Same height, same probability.
          </span>
        </div>
        <AmplitudeChart step={current} target={safeTarget} n={n} />
        <SettledReadout
          text={`${current.title}. After ${completed} ${completed === 1 ? 'iteration' : 'iterations'}, the marked item ${stateLabel(safeTarget, n)} is at ${(hit * 100).toFixed(1)} percent. Optimal is ${best}.`}
          delay={300}
        />
      </div>

      {/* ── The two facts the old lab could not show ── */}
      <div className="lab-grid">
        <div className="soft-panel p-4">
          <p className="section-eyebrow" style={{ marginBottom: 8 }}>Hit probability vs iterations</p>
          <SuccessCurve n={n} iterations={maxIterations} current={completed} />
          <p style={{ margin: '8px 0 0', fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.6 }}>
            It peaks and then falls. Grover is a rotation; past the optimum you rotate away again.
          </p>
        </div>
        <div className="soft-panel p-4">
          <div className="section-grid" data-columns="2">
            <div className="value-card" style={{ textAlign: 'center' }}>
              <span className="value-label">Optimal iterations</span>
              <p className="font-mono" style={{ margin: '4px 0 0', fontSize: 20, fontWeight: 800, color: 'var(--accent-strong)' }}>{best}</p>
              <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                <MathText raw value={`\\lfloor \\tfrac{\\pi}{4}\\sqrt{${N}} \\rfloor`} />
              </p>
            </div>
            <div className="value-card" style={{ textAlign: 'center' }}>
              <span className="value-label">Classical average</span>
              <p className="font-mono" style={{ margin: '4px 0 0', fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>{N / 2}</p>
              <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>queries</p>
            </div>
          </div>
          <p style={{
            margin: '12px 0 0', padding: '10px 12px', borderRadius: 10,
            background: 'rgba(var(--accent-rgb),0.06)', border: '1px solid rgba(var(--accent-rgb),0.2)',
            fontSize: 12.5, color: 'var(--text-primary)',
          }}>
            After {completed} iteration{completed === 1 ? '' : 's'}, <MathText raw value={`\\ket{${stateLabel(safeTarget, n)}}`} /> is at <strong>{(hit * 100).toFixed(1)}%</strong>.
          </p>
        </div>
      </div>

      {/* ── One iteration, as gates, split into its two halves ── */}
      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 4 }}>One iteration, as gates</p>
        <p style={{ margin: '0 0 12px', fontSize: 12, color: 'var(--text-muted)' }}>
          Prepare with H on every wire once. Then repeat the two halves below {best}×.
        </p>
        <div className="lab-grid">
          <div>
            <p style={{ margin: '0 0 6px', fontSize: 12, fontWeight: 700, color: 'var(--gate-z-stroke)' }}>
              Oracle, flips the sign of <MathText raw value={`\\ket{${targetLabel}}`} />
            </p>
            <div className="lab-strip">
              <CircuitRenderer operations={oracle} initialState={`|${'0'.repeat(n)}>`} />
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>
              {zeroWires.length
                ? `X gates on the wires that read 0 (${zeroWires.map((q) => `q${q}`).join(', ')}) turn the marked item into |${'1'.repeat(n)}⟩ for the flip, then turn it back.`
                : `No X gates: the marked item is already |${'1'.repeat(n)}⟩, the state the flip acts on.`}
            </p>
          </div>
          <div>
            <p style={{ margin: '0 0 6px', fontSize: 12, fontWeight: 700, color: 'var(--accent-strong)' }}>
              Diffusion, reflects every amplitude about the mean
            </p>
            <div className="lab-strip">
              <CircuitRenderer operations={diffusion} initialState={`|${'0'.repeat(n)}>`} />
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 11, color: 'var(--text-muted)' }}>
              H · X · controlled-Z · X · H, the same sandwich for any marked item.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
