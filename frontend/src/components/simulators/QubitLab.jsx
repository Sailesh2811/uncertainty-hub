import { useMemo, useState } from 'react'
import { RotateCcw, Play } from 'lucide-react'
import BlochSphere from '../BlochSphere'
import ProbabilityChart from '../ProbabilityChart'
import MathText from '../MathText'
import RichMathText from '../RichMathText.jsx'
import PredictPrompt from './PredictPrompt.jsx'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'

// Preset single-qubit states expressed in Bloch angles (theta, phi).
// |psi> = cos(theta/2)|0> + e^{i phi} sin(theta/2)|1>
const PRESETS = [
  { id: 'zero', label: '|0⟩', theta: 0, phi: 0 },
  { id: 'one', label: '|1⟩', theta: Math.PI, phi: 0 },
  { id: 'plus', label: '|+⟩', theta: Math.PI / 2, phi: 0 },
  { id: 'minus', label: '|−⟩', theta: Math.PI / 2, phi: Math.PI },
  { id: 'plus_i', label: '|+i⟩', theta: Math.PI / 2, phi: Math.PI / 2 },
  { id: 'minus_i', label: '|−i⟩', theta: Math.PI / 2, phi: (3 * Math.PI) / 2 },
]

const DEFAULT_SHOTS = [1, 10, 100, 1000]
const EPS = 1e-9

function approxEqual(a, b, tol = 0.02) {
  return Math.abs(a - b) < tol
}

// Format a real amplitude or e^{i phi} factor compactly.
function fmt(value) {
  if (Math.abs(value) < EPS) return '0'
  return value.toFixed(3)
}

function formatComplex(real, imag) {
  if (Math.abs(imag) < EPS) return fmt(real)
  if (Math.abs(real) < EPS) return `${fmt(imag)}i`
  return `${fmt(real)} ${imag >= 0 ? '+' : '−'} ${fmt(Math.abs(imag))}i`
}

// A bigger card for a probability amplitude, with a magnitude bar.
function AmpCard({ symbol, basis, value, prob, accent }) {
  return (
    <div style={{
      padding: '14px 16px', borderRadius: 14,
      background: 'var(--surface-soft)', border: '1px solid var(--border)',
      borderTop: `3px solid ${accent}`,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
        <MathText value={symbol} style={{ fontSize: 18, fontWeight: 800, color: accent }} />
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>amplitude for <MathText value={basis} /></span>
      </div>
      <p className="font-mono" style={{ margin: '8px 0 0', fontSize: 19, fontWeight: 700, color: 'var(--text-primary)' }}>{value}</p>
      <div style={{ marginTop: 10, height: 8, borderRadius: 999, background: 'var(--meter-track)', overflow: 'hidden' }}>
        <div style={{ width: `${Math.min(prob * 100, 100)}%`, height: '100%', background: accent, borderRadius: 999, transition: 'width 0.3s' }} />
      </div>
      <p style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--text-secondary)' }}>P = {(prob * 100).toFixed(1)}%</p>
    </div>
  )
}

// A compact stat tile for a single scalar (Bloch coordinate or angle).
function StatTile({ label, value, accent }) {
  return (
    <div style={{
      padding: '10px 12px', borderRadius: 12, textAlign: 'center',
      background: 'var(--surface-soft)', border: '1px solid var(--border)',
    }}>
      <span style={{
        display: 'inline-block', fontSize: 11, fontWeight: 800, letterSpacing: '0.04em',
        color: accent, fontFamily: 'var(--font-mono)',
      }}><MathText value={label} /></span>
      <p className="font-mono" style={{ margin: '4px 0 0', fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>{value}</p>
    </div>
  )
}

export default function QubitLab({ simulation, lesson }) {
  const controls = simulation?.controls || {}
  const shotOptions = Array.isArray(controls.measurement_shots) && controls.measurement_shots.length > 0
    ? controls.measurement_shots
    : DEFAULT_SHOTS

  const [theta, setTheta] = useState(0)
  const [phi, setPhi] = useState(0)
  const [shots, setShots] = useState(shotOptions[Math.min(2, shotOptions.length - 1)])
  const [measurement, setMeasurement] = useState(null)
  const [missionIndex, setMissionIndex] = useState(0)
  const missions = lesson?.guided_experiments || []

  // Amplitudes from Bloch angles.
  const alphaReal = Math.cos(theta / 2)
  const betaMag = Math.sin(theta / 2)
  const betaReal = betaMag * Math.cos(phi)
  const betaImag = betaMag * Math.sin(phi)

  const p0 = alphaReal * alphaReal
  const p1 = betaMag * betaMag

  // Bloch-sphere coordinates from the amplitudes (alpha is real here).
  const blochX = 2 * alphaReal * betaReal
  const blochY = 2 * alphaReal * betaImag
  const blochZ = p0 - p1

  const blochState = useMemo(() => ({
    alpha: { real: alphaReal, imag: 0 },
    beta: { real: betaReal, imag: betaImag },
  }), [alphaReal, betaReal, betaImag])

  const activePreset = PRESETS.find(p => approxEqual(p.theta, theta) && (p1 < 0.001 || approxEqual(p.phi, phi)))

  function applyPreset(preset) {
    setTheta(preset.theta)
    setPhi(preset.phi)
    setMeasurement(null)
  }

  function reset() {
    setTheta(0)
    setPhi(0)
    setMeasurement(null)
  }

  function runMeasurement() {
    let ones = 0
    for (let i = 0; i < shots; i += 1) {
      if (Math.random() < p1) ones += 1
    }
    setMeasurement({ shots, counts: { '0': shots - ones, '1': ones } })
  }

  function loadMission(index) {
    setMissionIndex(index)
    const mission = missions[index]
    // Missions start from |0⟩ so the reader makes the move the steps ask for,
    // rather than finding the answer already loaded. exp_4 is the exception:
    // its steps say "keep θ at 90°", so it opens on the equator at φ = 0.
    if (mission?.id === 'exp_4') applyPreset(PRESETS[2])
    else applyPreset(PRESETS[0])
  }

  const empiricalProbs = measurement
    ? { '0': measurement.counts['0'] / measurement.shots, '1': measurement.counts['1'] / measurement.shots }
    : { '0': p0, '1': p1 }

  const isSuperposed = p0 > 0.001 && p1 > 0.001

  // Live LaTeX of the state with current numeric amplitudes.
  const stateLatex = `|\\psi\\rangle = ${fmt(alphaReal)}\\,|0\\rangle ${betaReal >= 0 || Math.abs(betaImag) > EPS ? '+' : '-'} ${
    Math.abs(betaImag) < EPS ? fmt(Math.abs(betaReal)) : `(${formatComplex(betaReal, betaImag)})`
  }\\,|1\\rangle`

  return (
    <div className="qlab">
      {/* ── Intro ──
          Lesson.jsx already renders the section's eyebrow and title above this
          component, so repeating "Interactive Lab / Qubit Exploration Lab" here
          printed both twice, one card nested inside another. Only the part that
          is not duplicated survives: what this lab actually does. */}
      <RichMathText as="p" style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.7 }}>
        Steer a qubit with θ and φ, or pick a named state, and watch the Bloch vector, amplitudes,
        and probabilities update live. Then measure to see randomness converge to theory.
      </RichMathText>

      {missions.length > 0 && (
        // The same panel as GuidedExperiments.jsx, kept here because choosing
        // a mission also loads its θ/φ preset. It shares that panel's classes
        // (guided.css, imported through PredictPrompt) so the two cannot drift.
        <section className="guided" aria-label="Guided experiments">
          <h3 className="guided-title">Guided experiments</h3>
          <ol className="guided-list" aria-label="Choose an experiment">
            {missions.map((mission, index) => {
              const on = missionIndex === index
              return (
                <li key={mission.id || mission.title}>
                  <button
                    type="button"
                    className="guided-pick"
                    onClick={() => loadMission(index)}
                    aria-current={on ? 'step' : undefined}
                  >
                    <span className="guided-pick-num" aria-hidden="true">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    {mission.title}
                  </button>
                </li>
              )
            })}
          </ol>
          {missions[missionIndex]?.goal && (
            <RichMathText as="p" className="guided-goal" value={missions[missionIndex].goal} />
          )}
          <PredictPrompt key={missions[missionIndex]?.id || missionIndex} predict={missions[missionIndex]?.predict} />
          {missions[missionIndex]?.steps?.length > 0 && (
            <ol className="guided-steps" aria-label="Steps">
              {missions[missionIndex].steps.map(step => <RichMathText as="li" key={step} value={step} />)}
            </ol>
          )}
          <p className="guided-foot">
            Change the state below, predict the outcome, then measure to check.
          </p>
        </section>
      )}

      {/* ── Controls on the left, readouts on the right ──
          This used to be one column of full-width panels, which meant the
          Bloch sphere and the slider that moves it were never on screen
          together: you dragged θ, then scrolled to see what it did. An
          instrument has to show the control and its effect at once, and on a
          wide page there was room for both all along. */}
      <div className="qlab-grid">
      <div className="qlab-col">

      {/* ── Preset states ── */}
      <div className="qlab-presets">
        {PRESETS.map(preset => {
          const isActive = activePreset?.id === preset.id
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              aria-pressed={isActive}
              // KaTeX output carries no name axe or every reader can see, so
              // the preset is named in words as well.
              aria-label={`Preset ${preset.label}`}
              style={{
                padding: '9px 16px', borderRadius: 4, cursor: 'pointer',
                fontWeight: 700, fontSize: 14, fontFamily: 'var(--font-mono)',
                border: `2px solid ${isActive ? 'var(--accent)' : 'var(--border)'}`,
                background: isActive ? 'rgba(var(--accent-rgb),0.12)' : 'var(--surface-soft)',
                color: isActive ? 'var(--accent-strong)' : 'var(--text-secondary)',
                transition: 'all 0.15s',
              }}
            >
              <MathText value={preset.label} />
            </button>
          )
        })}
      </div>

      {/* ── Live state equation ── */}
      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 10 }}>Current State</p>
        <MathText value={stateLatex} block fallbackClassName="font-mono" />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
          <span style={{
            padding: '5px 12px', borderRadius: 999, fontSize: 11, fontWeight: 700,
            letterSpacing: '0.08em', textTransform: 'uppercase',
            background: isSuperposed ? 'rgba(var(--accent-rgb),0.15)' : 'var(--surface-muted)',
            color: isSuperposed ? 'var(--accent-strong)' : 'var(--text-muted)',
            border: `1px solid ${isSuperposed ? 'rgba(var(--accent-rgb),0.3)' : 'var(--border)'}`,
          }}>
            {isSuperposed ? '⚛ Superposed' : '◉ Definite'}
          </span>
        </div>
      </div>

      {/* ── Angle sliders ── */}
      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 14 }}>State Controls</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <label htmlFor="qubit-theta" style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                <MathText value="\theta" /> (polar angle)
              </label>
              <span className="font-mono" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                {(theta * 180 / Math.PI).toFixed(0)}°
              </span>
            </div>
            <input
              id="qubit-theta"
              type="range"
              min={0}
              max={Math.PI}
              step={0.01}
              value={theta}
              onChange={e => { setTheta(Number(e.target.value)); setMeasurement(null) }}
              // The label's θ is KaTeX, which Chrome leaves out of the name.
              aria-label="θ theta (polar angle)"
              aria-valuetext={`theta ${(theta * 180 / Math.PI).toFixed(0)} degrees`}
              style={{ width: '100%', accentColor: 'var(--accent)' }}
            />
            <RichMathText as="p" style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
              Tilts the state from |0⟩ (north pole) toward |1⟩ (south pole).
            </RichMathText>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <label htmlFor="qubit-phi" style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                <MathText value="\phi" /> (phase angle)
              </label>
              <span className="font-mono" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                {(phi * 180 / Math.PI).toFixed(0)}°
              </span>
            </div>
            <input
              id="qubit-phi"
              type="range"
              min={0}
              max={2 * Math.PI}
              step={0.01}
              value={phi}
              onChange={e => { setPhi(Number(e.target.value)); setMeasurement(null) }}
              aria-label="φ phi (phase angle)"
              aria-valuetext={`phi ${(phi * 180 / Math.PI).toFixed(0)} degrees`}
              style={{ width: '100%', accentColor: 'var(--accent)' }}
            />
            <p style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
              Rotates the state around the equator. Changes phase, not measurement probability.
            </p>
          </div>

          <RichMathText as="p" style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
            Try: set θ to 90°, then turn φ. P(0) and P(1) stay at 50% while the vector circles the equator.
          </RichMathText>

          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={reset}
            aria-label="Reset to |0⟩"
            style={{ alignSelf: 'flex-start' }}
          >
            <RotateCcw size={14} aria-hidden="true" /> Reset to <MathText value="|0⟩" />
          </button>
          <SettledReadout
            text={`theta ${(theta * 180 / Math.PI).toFixed(0)} degrees, phi ${(phi * 180 / Math.PI).toFixed(0)} degrees: P(0) ${(p0 * 100).toFixed(1)} percent, P(1) ${(p1 * 100).toFixed(1)} percent. Bloch vector x ${fmt(blochX)}, y ${fmt(blochY)}, z ${fmt(blochZ)}.`}
          />
        </div>
      </div>

      {/* ── Measurement ── */}
      <div className="soft-panel p-4 md:p-5">
          <p className="section-eyebrow" style={{ marginBottom: 6 }}>Measurement</p>
          <h3 style={{ margin: '0 0 14px', fontSize: 17, fontWeight: 700, color: 'var(--text-primary)' }}>
            {measurement ? `Outcomes over ${measurement.shots} shots` : 'Theoretical probabilities'}
          </h3>
          <ProbabilityChart
            probabilities={empiricalProbs}
            counts={measurement ? measurement.counts : {}}
            shots={measurement ? measurement.shots : shots}
          />

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: 16 }}>
            <div role="group" aria-label="Shots per run" style={{ display: 'inline-flex', gap: 6 }}>
              {shotOptions.map(option => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setShots(option)}
                  aria-pressed={shots === option}
                  style={{
                    minHeight: 32, padding: '6px 12px', borderRadius: 4, cursor: 'pointer',
                    fontSize: 13, fontWeight: 600, fontFamily: 'var(--font-mono)',
                    border: `1px solid ${shots === option ? 'var(--bill-night)' : 'var(--border-strong)'}`,
                    background: shots === option ? 'var(--bill-night)' : 'var(--bg-card)',
                    color: shots === option ? 'var(--sheet)' : 'var(--text-secondary)',
                  }}
                >
                  {option}
                </button>
              ))}
            </div>
            <button type="button" className="btn-primary btn-sm" onClick={runMeasurement}>
              <Play size={14} aria-hidden="true" /> Measure {shots} times
            </button>
          </div>
          {/* Announced: the counts are otherwise only a chart. */}
          <p role="status" style={{ margin: measurement ? '12px 0 0' : 0, fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>
            {measurement && (
              <>
                {measurement.counts['0']} zeros and {measurement.counts['1']} ones in {measurement.shots} shots.
                Results approach the theoretical {(p0 * 100).toFixed(0)}% / {(p1 * 100).toFixed(0)}% split
                as shots increase.
              </>
            )}
          </p>
        </div>

      </div>

      <div className="qlab-col">

      {/* ── Bloch sphere + live state values ── */}
      <div className="soft-panel p-4 md:p-5">
        <p className="section-eyebrow" style={{ marginBottom: 6 }}>Bloch Sphere</p>
        <h3 style={{ margin: '0 0 14px', fontSize: 17, fontWeight: 700, color: 'var(--text-primary)' }}>
          Geometric state view
        </h3>
        {/* auto-fit, not lg:grid-cols-2. That Tailwind breakpoint keys off the
            *viewport* (1024px), but this lab sits in the lesson's right rail,
            which is under 500px on a 1512px screen — so a wide window forced the
            sphere and the readouts into two columns inside a narrow container
            and everything inside overflowed. auto-fit measures the space that
            actually exists and drops to one column when it is tight. */}
        <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))' }}>
          <BlochSphere
            state={blochState}
            sourceLabel={activePreset ? activePreset.label : 'Custom state'}
            stateLabel={activePreset ? activePreset.label : '|ψ⟩'}
            showDetails={false}
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Amplitudes */}
            {/* A hard two columns squeezed each card to 203px when it needed
                218, so both overflowed their own box. */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
              <AmpCard symbol="α" basis="|0⟩" value={formatComplex(alphaReal, 0)} prob={p0} accent="var(--accent-strong)" />
              <AmpCard symbol="β" basis="|1⟩" value={formatComplex(betaReal, betaImag)} prob={p1} accent="var(--viz-2)" />
            </div>

            {/* Bloch coordinates */}
            <div>
              <span className="section-eyebrow" style={{ display: 'block', marginBottom: 8 }}>Bloch vector</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                <StatTile label="X" value={fmt(blochX)} accent="var(--viz-2)" />
                <StatTile label="Y" value={fmt(blochY)} accent="var(--success)" />
                <StatTile label="Z" value={fmt(blochZ)} accent="var(--viz-1)" />
              </div>
            </div>

            {/* Angles */}
            <div>
              <span className="section-eyebrow" style={{ display: 'block', marginBottom: 8 }}>Angles</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                <StatTile label="θ" value={`${(theta * 180 / Math.PI).toFixed(0)}°`} accent="var(--accent)" />
                <StatTile label="φ" value={`${(phi * 180 / Math.PI).toFixed(0)}°`} accent="var(--accent)" />
              </div>
            </div>

            <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6, fontStyle: 'italic' }}>
              {isSuperposed
                ? 'In superposition: the vector points away from the poles.'
                : 'A definite basis state: the vector rests on a pole.'}
            </p>
          </div>
        </div>
      </div>


      </div>
      </div>
    </div>
  )
}
