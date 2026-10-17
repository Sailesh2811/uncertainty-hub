import { useMemo, useState } from 'react'
import MathText from '../MathText.jsx'
import { magnitudeLatex } from '../../lib/quantum/stateLatex.js'
import GuidedExperiments from './GuidedExperiments.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'

// Interference sandwich: |0> --H-- P(phi) --H-- measure.
// Stage 2 is 50/50 for every phi; stage 3 is cos^2(phi/2). That contrast is
// the whole lab, so the UI shows the three stages side by side and nothing else.
//
// Layout note: this lab lives in a rail the reader can drag down to ~330px, so
// every grid here is container-relative (.lab-grid) and the circuit scrolls
// sideways in its own box (.lab-strip) rather than reflowing into nonsense.

const SQRT1_2 = Math.SQRT1_2
const TAU = Math.PI * 2

const PRESETS = [
  { label: 'I', phi: 0 },
  { label: 'T', phi: Math.PI / 4 },
  { label: 'S', phi: Math.PI / 2 },
  { label: 'Z', phi: Math.PI },
]

const cAdd = (a, b) => ({ re: a.re + b.re, im: a.im + b.im })
const cSub = (a, b) => ({ re: a.re - b.re, im: a.im - b.im })
const cScale = (a, k) => ({ re: a.re * k, im: a.im * k })
const cMag = a => Math.hypot(a.re, a.im)

/** Degrees in (-180, 180], the way the phase dial reads. */
function angleDegrees(a) {
  const degrees = Math.round((Math.atan2(a.im, a.re) * 180) / Math.PI)
  return degrees <= -180 ? degrees + 360 : degrees
}

/** Direction of an amplitude in the complex plane. */
function PhaseDial({ amplitude, accent }) {
  const size = 30
  const r = size / 2 - 3
  const angle = Math.atan2(amplitude.im, amplitude.re)
  const faded = cMag(amplitude) < 0.02

  return (
    <svg width={size} height={size} aria-hidden="true" style={{ opacity: faded ? 0.2 : 1, flexShrink: 0 }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth="1.5" />
      <line
        x1={size / 2} y1={size / 2}
        x2={size / 2 + r * Math.cos(-angle)} y2={size / 2 + r * Math.sin(-angle)}
        stroke={accent} strokeWidth="2.5" strokeLinecap="round"
      />
    </svg>
  )
}

function Amplitude({ ket, amplitude, accent }) {
  const magnitude = cMag(amplitude)

  return (
    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      <PhaseDial amplitude={amplitude} accent={accent} />

      <div style={{ position: 'relative', width: '100%', height: 64, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 2, background: 'var(--border)', borderRadius: 1 }} />
        <div style={{
          width: '60%', marginLeft: '20%',
          height: Math.max(magnitude * 62, 2),
          borderRadius: '5px 5px 1px 1px',
          background: accent, opacity: 0.32,
          border: `1.5px solid ${accent}`,
          transition: 'height 0.3s cubic-bezier(0.34,1.3,0.64,1)',
        }} />
      </div>

      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 800, color: 'var(--text-primary)' }}>
        <MathText value={ket} />
      </div>
      {/* Polar, not rectangular: this lab is about a magnitude that stays put
          while an angle turns, and `0.50+0.50i` hides exactly that. */}
      <div style={{ fontSize: 11.5, color: 'var(--text-muted)', textAlign: 'center', whiteSpace: 'nowrap' }}>
        <MathText raw value={magnitude < 0.005 ? '0' : (magnitudeLatex(magnitude) || '1')} />
        {magnitude > 0.02 && <span className="font-mono"> ∠{angleDegrees(amplitude)}°</span>}
      </div>
      <div style={{ fontSize: 11, fontWeight: 700, color: accent }}>
        {(magnitude * magnitude * 100).toFixed(0)}%
      </div>
    </div>
  )
}

function Stage({ step, title, caption, state, accents }) {
  return (
    <div className="soft-panel p-3">
      <p style={{ margin: 0, fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)' }}>
        <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginRight: 6 }}>{step}</span>
        {title}
      </p>
      <p style={{ margin: '2px 0 10px', fontSize: 11, color: 'var(--text-muted)' }}>{caption}</p>
      <div style={{ display: 'flex', gap: 10 }}>
        <Amplitude ket="|0⟩" amplitude={state[0]} accent={accents[0]} />
        <Amplitude ket="|1⟩" amplitude={state[1]} accent={accents[1]} />
      </div>
    </div>
  )
}

export default function SuperpositionExplorer({ lesson }) {
  const [phi, setPhi] = useState(0)

  const ACCENT_0 = 'var(--accent)'
  const ACCENT_1 = 'var(--gate-measure-stroke)'

  const stages = useMemo(() => {
    const afterH = [{ re: SQRT1_2, im: 0 }, { re: SQRT1_2, im: 0 }]

    // P(phi): rotate the |1> amplitude. Magnitudes unchanged.
    const afterPhase = [
      afterH[0],
      {
        re: afterH[1].re * Math.cos(phi),
        im: afterH[1].re * Math.sin(phi),
      },
    ]

    // The second H recombines the paths, turning phase into probability.
    const afterFinalH = [
      cScale(cAdd(afterPhase[0], afterPhase[1]), SQRT1_2),
      cScale(cSub(afterPhase[0], afterPhase[1]), SQRT1_2),
    ]

    return { afterH, afterPhase, afterFinalH }
  }, [phi])

  const p0 = cMag(stages.afterFinalH[0]) ** 2
  const p1 = cMag(stages.afterFinalH[1]) ** 2
  const degrees = Math.round((phi * 180) / Math.PI)

  const verdict =
    p0 > 0.995 ? '|1⟩ paths cancel'
    : p1 > 0.995 ? '|0⟩ paths cancel'
    : Math.abs(p0 - 0.5) < 0.01 ? 'no cancellation'
    : 'partial cancellation'

  const circuit = [
    { glyph: '|0⟩', accent: 'var(--gate-cnot-stroke)' },
    { glyph: 'H', accent: 'var(--gate-h-stroke)' },
    { glyph: `P(${degrees}°)`, accent: 'var(--gate-z-stroke)' },
    { glyph: 'H', accent: 'var(--gate-h-stroke)' },
    { glyph: 'M', accent: 'var(--gate-measure-stroke)' },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Set φ, then read stage 2 against stage 3." />

      {/* ── Circuit + φ ── */}
      <div className="soft-panel p-4">
        {/* The title used to own a panel of its own, three lines tall, above a
            lab that is already three panels deep. It belongs on the circuit. */}
        <div className="section-heading" style={{ marginBottom: 14 }}>
          <p className="section-eyebrow">Interference Lab</p>
          <h3 className="section-title">Phase decides the answer</h3>
          <p className="section-subtitle" style={{ marginTop: 4 }}>Invisible at stage 2. Decisive at stage 3.</p>
        </div>

        {/* Focusable because it scrolls sideways on a phone (WCAG 2.1.1). */}
        <div className="lab-strip" style={{ marginBottom: 16 }} tabIndex={0} role="group" aria-label="The circuit, stage by stage">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 'max-content' }}>
            {circuit.map((box, index) => (
              <span key={index} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {index > 0 && <span style={{ width: 14, height: 2, background: 'var(--diagram-wire)', borderRadius: 999 }} />}
                <span style={{
                  minWidth: 44, height: 40, padding: '0 8px', borderRadius: 10,
                  display: 'grid', placeItems: 'center',
                  background: 'var(--surface-soft)', border: `1.5px solid ${box.accent}`,
                  color: box.accent, fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 800,
                }}>{box.glyph}</span>
              </span>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, marginBottom: 6 }}>
          <label htmlFor="phi" style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
            Phase <MathText value="\varphi" /> on <MathText value="|1\rangle" />
          </label>
          <span className="font-mono" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{degrees}°</span>
        </div>
        <input
          id="phi"
          type="range"
          min={0}
          max={TAU}
          step={0.01}
          value={phi}
          onChange={event => setPhi(Number(event.target.value))}
          aria-valuetext={`phi ${degrees} degrees`}
          style={{ width: '100%', accentColor: 'var(--accent)' }}
        />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
          {PRESETS.map(preset => {
            const active = Math.abs(phi - preset.phi) < 0.02
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => setPhi(preset.phi)}
                aria-pressed={active}
                style={{
                  padding: '6px 14px', borderRadius: 9, cursor: 'pointer',
                  fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 13,
                  border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                  background: active ? 'rgba(var(--accent-rgb),.12)' : 'var(--surface-soft)',
                  color: active ? 'var(--accent-strong)' : 'var(--text-secondary)',
                }}
              >{preset.label}</button>
            )
          })}
        </div>
        <p style={{ margin: '10px 0 0', fontSize: 13, color: 'var(--text-secondary)' }}>
          Try: press Z and watch stage 2 stay 50/50 while stage 3 goes to P(1) = 1. Press I to return to the start.
        </p>
        <SettledReadout
          text={`Phi ${degrees} degrees: after the second H, P(0) ${p0.toFixed(3)}, P(1) ${p1.toFixed(3)}, ${verdict.replace(/\|(\d)⟩/g, 'ket $1')}.`}
        />
      </div>

      {/* ── Stages ── */}
      <div className="lab-grid">
        <Stage step="1" title="After H" caption="Even split." state={stages.afterH} accents={[ACCENT_0, ACCENT_1]} />
        <Stage step="2" title={`After P(${degrees}°)`} caption="Dial turns. Bars don't." state={stages.afterPhase} accents={[ACCENT_0, ACCENT_1]} />
        <Stage step="3" title="After H" caption="Paths recombine." state={stages.afterFinalH} accents={[ACCENT_0, ACCENT_1]} />
      </div>

      {/* ── Readout ── */}
      <div style={{
        padding: '12px 16px', borderRadius: 12,
        background: 'rgba(var(--accent-rgb),0.06)', border: '1px solid rgba(var(--accent-rgb),0.2)',
        display: 'flex', flexWrap: 'wrap', gap: '4px 16px', alignItems: 'baseline',
      }}>
        <span style={{ fontSize: 15, color: 'var(--text-primary)' }}>
          <MathText raw value={`P(0) = \\cos^2\\!\\tfrac{\\varphi}{2} = ${p0.toFixed(3)}`} />
        </span>
        <span style={{ fontSize: 15, color: 'var(--text-primary)' }}>
          <MathText raw value={`P(1) = \\sin^2\\!\\tfrac{\\varphi}{2} = ${p1.toFixed(3)}`} />
        </span>
        <span style={{ fontSize: 12.5, color: 'var(--accent-strong)', fontWeight: 600 }}>{verdict}</span>
      </div>

      {/* ── Qubit vs coin ── */}
      <div className="soft-panel p-4">
        <p className="section-eyebrow" style={{ marginBottom: 10 }}>Same circuit, classical coin</p>
        <div className="lab-grid" data-min="narrow">
          {[
            { title: 'Qubit', values: [p0, p1], accent: ACCENT_0 },
            { title: 'Coin', values: [0.5, 0.5], accent: 'var(--gate-cnot-stroke)' },
          ].map(row => (
            <div key={row.title} style={{ padding: '10px 12px', borderRadius: 11, background: 'var(--surface-soft)', border: '1px solid var(--border)' }}>
              <p style={{ margin: '0 0 8px', fontSize: 12, fontWeight: 800, color: 'var(--text-primary)' }}>{row.title}</p>
              {row.values.map((value, index) => (
                <div key={index} style={{ marginBottom: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
                    <span className="font-mono" style={{ color: 'var(--text-secondary)' }}>
                      <MathText value={`|${index}\\rangle`} />
                    </span>
                    <span className="font-mono" style={{ color: 'var(--text-primary)', fontWeight: 700 }}>
                      {(value * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div style={{ height: 6, borderRadius: 999, background: 'var(--meter-track)', overflow: 'hidden' }}>
                    <div style={{
                      width: `${value * 100}%`, height: '100%', borderRadius: 999,
                      background: row.accent, opacity: 0.75, transition: 'width 0.3s ease',
                    }} />
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
        <p style={{ margin: '10px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
          The coin never leaves 50/50. Probabilities have no sign to cancel with.
        </p>
      </div>
    </div>
  )
}
