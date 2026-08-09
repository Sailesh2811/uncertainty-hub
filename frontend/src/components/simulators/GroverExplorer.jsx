import { useMemo, useState } from 'react'
import CircuitRenderer from '../CircuitRenderer'
import MathText from '../MathText.jsx'
import RichMathText from '../RichMathText.jsx'
import { groverTimeline, iterationOutline, optimalIterations, successCurve } from '../../lib/quantum/grover.js'
import GuidedExperiments from './GuidedExperiments.jsx'

// Amplitude amplification, with the register size and the iteration count in
// the reader's hands.
//
// Locked at N = 4 and one iteration — which is what this lab used to be — the
// algorithm looks deterministic and one-shot, because at that size one
// iteration happens to be exact. Both impressions are wrong. The controls below
// exist so the two facts that matter can actually be seen: the number of
// iterations you need grows like √N, and doing more than that makes the answer
// worse, not better.

const CHART_H = 170
const ZERO_Y = CHART_H / 2
const MAX_BAR = 74

function stateLabel(index, n) {
  return index.toString(2).padStart(n, '0')
}

// ── Signed amplitude chart ────────────────────────────────────

function AmplitudeChart({ step, target, n }) {
  const N = 2 ** n
  const compact = N > 8
  const gridLines = [1, 0.5, 0, -0.5]

  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
      {/* Y axis, kept out of the column flow so every column stays equal width */}
      <div style={{ width: 30, flexShrink: 0, position: 'relative', height: CHART_H }}>
        {gridLines.map(v => (
          <span key={v} style={{
            position: 'absolute', right: 2, top: ZERO_Y - v * MAX_BAR - 7,
            fontSize: 9.5, fontFamily: 'var(--font-mono)', fontWeight: 600,
            color: v === 0 ? 'var(--text-secondary)' : 'var(--text-muted)',
          }}>{v.toFixed(1)}</span>
        ))}
      </div>

      <div style={{ flex: 1, minWidth: 0, position: 'relative' }}>
        {/* Grid + mean, drawn once across the whole plot rather than smuggled
            into the first column with a 1000px negative offset — that hack was
            what pushed a horizontal scrollbar onto the panel. */}
        <div style={{ position: 'absolute', inset: `0 0 auto 0`, height: CHART_H, pointerEvents: 'none' }}>
          {gridLines.map(v => (
            <div key={v} style={{
              position: 'absolute', left: 0, right: 0, top: ZERO_Y - v * MAX_BAR,
              height: v === 0 ? 2 : 1,
              background: v === 0 ? 'var(--text-secondary)' : 'var(--border)',
              opacity: v === 0 ? 0.55 : 0.4,
            }} />
          ))}
          <div style={{
            position: 'absolute', left: 0, right: 0, top: ZERO_Y - step.mean * MAX_BAR,
            borderTop: '1.5px dashed rgba(var(--accent-rgb),0.65)',
          }}>
            <span style={{
              position: 'absolute', left: 0, top: -8,
              fontSize: 9, fontFamily: 'var(--font-mono)', fontWeight: 700,
              color: 'var(--accent-strong)', background: 'var(--bg-card)',
              padding: '0 4px', borderRadius: 4,
            }}>mean</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: compact ? 2 : 8 }}>
          {step.amplitudes.map((amp, index) => {
            const isTarget = index === target
            const isNegative = amp < -1e-9
            const isMarked = step.oracleActive && isTarget
            const barH = Math.max(Math.abs(amp) * MAX_BAR, 2)

            const accent = isTarget ? 'var(--accent)' : 'var(--text-muted)'
            const fill = isTarget
              ? 'rgba(var(--accent-rgb),0.45)'
              : 'var(--surface-muted)'

            return (
              <div key={index} style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                <div style={{ position: 'relative', height: CHART_H }}>
                  <div style={{
                    position: 'absolute', left: compact ? '4%' : '12%', right: compact ? '4%' : '12%',
                    top: isNegative ? ZERO_Y : ZERO_Y - barH,
                    height: barH,
                    background: fill,
                    border: `1.5px ${isNegative ? 'dashed' : 'solid'} ${accent}`,
                    borderRadius: isNegative ? '2px 2px 7px 7px' : '7px 7px 2px 2px',
                    transition: 'all 0.4s cubic-bezier(0.34,1.4,0.64,1)',
                    boxShadow: isMarked ? '0 0 0 3px rgba(var(--accent-rgb),0.18)' : 'none',
                  }} />
                  {!compact && (
                    <div style={{
                      position: 'absolute', left: 0, right: 0,
                      top: isNegative ? ZERO_Y + barH + 3 : ZERO_Y - barH - 17,
                      textAlign: 'center',
                      fontFamily: 'var(--font-mono)', fontSize: 10.5, fontWeight: 700,
                      color: isTarget ? 'var(--accent-strong)' : 'var(--text-muted)',
                    }}>
                      {amp >= 0 ? '+' : '−'}{Math.abs(amp).toFixed(2)}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, paddingTop: 8 }}>
                  <span style={{
                    fontFamily: 'var(--font-mono)', fontSize: compact ? 8.5 : 12, fontWeight: 800,
                    color: isTarget ? 'var(--accent-strong)' : 'var(--text-secondary)',
                    writingMode: compact ? 'vertical-rl' : undefined,
                  }}>
                    {stateLabel(index, n)}
                  </span>
                  {!compact && (
                    <span style={{ fontSize: 10.5, fontWeight: 600, color: isTarget ? 'var(--accent)' : 'var(--text-muted)' }}>
                      {(amp * amp * 100).toFixed(0)}%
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

// ── Success-vs-iterations curve ───────────────────────────────

function SuccessCurve({ n, iterations, current }) {
  const points = successCurve(n, iterations)
  const best = optimalIterations(n)
  const width = 100
  const height = 46

  const path = points
    .map((point, i) => `${((i / Math.max(points.length - 1, 1)) * width).toFixed(2)},${((1 - point.p) * height).toFixed(2)}`)
    .join(' ')

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={{ width: '100%', height: 64, display: 'block', overflow: 'visible' }}>
        <line x1="0" y1={height} x2={width} y2={height} stroke="var(--border)" strokeWidth="0.6" />
        <polyline points={path} fill="none" stroke="var(--accent)" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
        {points.map((point, i) => (
          <circle
            key={point.k}
            cx={(i / Math.max(points.length - 1, 1)) * width}
            cy={(1 - point.p) * height}
            r={point.k === current ? 2.4 : 1.2}
            fill={point.k === current ? 'var(--accent-strong)' : point.k === best ? 'var(--accent)' : 'var(--text-muted)'}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginTop: 4 }}>
        <span>0 iterations</span>
        <span>{iterations}</span>
      </div>
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────

export default function GroverExplorer({ lesson }) {
  const [n, setN] = useState(2)
  const [target, setTarget] = useState(3)
  const [step, setStep] = useState(2)

  const N = 2 ** n
  const best = optimalIterations(n)
  const maxIterations = best + 2
  const timeline = useMemo(() => groverTimeline(n, Math.min(target, N - 1), maxIterations), [n, target, N, maxIterations])
  const current = timeline[Math.min(step, timeline.length - 1)]
  const completedIterations = current.kind === 'diffusion' ? current.iteration : current.iteration - (current.kind === 'oracle' ? 1 : 0)
  const hit = current.amplitudes[Math.min(target, N - 1)] ** 2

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
          The oracle only changes a sign — no probability moves. Reflecting about the mean converts
          that hidden sign into height. Repeat about √N times; repeat too often and it unwinds.
        </RichMathText>
      </div>

      <GuidedExperiments
        experiments={lesson?.guided_experiments}
        footnote="Scrub the timeline one half-step at a time and watch which stage moves probability."
      />

      {/* ── Controls ── */}
      <div className="soft-panel p-4 md:p-5">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18 }}>
          <div>
            <span className="section-eyebrow" style={{ display: 'block', marginBottom: 8 }}>Search space</span>
            <div style={{ display: 'flex', gap: 6 }}>
              {[2, 3, 4].map(value => (
                <button
                  key={value}
                  type="button"
                  onClick={() => changeQubits(value)}
                  aria-pressed={n === value}
                  style={{
                    padding: '6px 12px', borderRadius: 9, cursor: 'pointer',
                    fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 13,
                    border: `1px solid ${n === value ? 'var(--accent)' : 'var(--border)'}`,
                    background: n === value ? 'rgba(var(--accent-rgb),.12)' : 'var(--surface-soft)',
                    color: n === value ? 'var(--accent-strong)' : 'var(--text-secondary)',
                  }}
                >N={2 ** value}</button>
              ))}
            </div>
          </div>
          <div style={{ flex: 1, minWidth: 180 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, gap: 8 }}>
              <span className="section-eyebrow">Marked item</span>
              <span className="font-mono" style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                <MathText raw value={`\\ket{${stateLabel(Math.min(target, N - 1), n)}}`} />
              </span>
            </div>
            <input
              type="range" min={0} max={N - 1} step={1} value={Math.min(target, N - 1)}
              onChange={event => setTarget(Number(event.target.value))}
              style={{ width: '100%', accentColor: 'var(--accent)' }}
            />
          </div>
        </div>

        <div style={{ marginTop: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, gap: 8, flexWrap: 'wrap' }}>
            <span className="section-eyebrow">Timeline</span>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{current.title}</span>
          </div>
          <input
            type="range" min={0} max={timeline.length - 1} step={1} value={Math.min(step, timeline.length - 1)}
            onChange={event => setStep(Number(event.target.value))}
            style={{ width: '100%', accentColor: 'var(--accent)' }}
          />
          <p style={{ margin: '8px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>{current.subtitle}</p>
        </div>
      </div>

      {/* ── Amplitudes ── */}
      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 14 }}>Signed amplitudes</p>
        <AmplitudeChart step={current} target={Math.min(target, N - 1)} n={n} />
      </div>

      {/* ── The two facts the old lab could not show ── */}
      <div className="lab-grid">
        <div className="soft-panel p-4">
          <p className="section-eyebrow" style={{ marginBottom: 8 }}>Hit probability vs iterations</p>
          <SuccessCurve n={n} iterations={maxIterations} current={completedIterations} />
          <p style={{ margin: '8px 0 0', fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.6 }}>
            It peaks and then falls. Grover is a rotation, and past the optimum you rotate away again.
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
            Marked item is at <strong>{(hit * 100).toFixed(1)}%</strong> right now.
          </p>
        </div>
      </div>

      {/* ── One iteration, as gates ── */}
      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 4 }}>One iteration, as gates</p>
        <p style={{ margin: '0 0 12px', fontSize: 12, color: 'var(--text-muted)' }}>
          Oracle, then the diffusion sandwich: H, X, a controlled phase, X, H. Repeat {best}×.
        </p>
        <div className="lab-strip">
          <CircuitRenderer operations={iterationOutline(n)} initialState={`|${'0'.repeat(n)}>`} />
        </div>
      </div>
    </div>
  )
}
