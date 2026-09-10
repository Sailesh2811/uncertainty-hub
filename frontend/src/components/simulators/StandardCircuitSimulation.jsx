import { useMemo, useState } from 'react'
import axios from 'axios'
import { Loader2, Play, RotateCcw } from 'lucide-react'
import BlochSphere from '../BlochSphere'
import CircuitComposer from '../CircuitComposer'
import CircuitRenderer from '../CircuitRenderer'
import MathText from '../MathText'
import RichMathText from '../RichMathText.jsx'
import ProbabilityChart from '../ProbabilityChart'
import { resolveSingleQubitBlochState } from '../../lib/blochSphere.js'
import { isQuantumFormulaLike, normalizeQuantumText } from '../../lib/quantumText.js'
import { canSimulateLocally, runLocalSimulation } from '../../lib/quantum/lessonCircuit.js'
import { amplitudeLatex, stateEquationLatex } from '../../lib/quantum/stateLatex.js'
import GuidedExperiments from './GuidedExperiments.jsx'

const actionButtonBase = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 6,
  fontSize: 14,
  borderRadius: 12,
  padding: '10px 14px',
  transition: 'all 0.18s ease',
}

function primaryButtonStyle(disabled) {
  return {
    ...actionButtonBase,
    background: disabled ? 'rgba(var(--accent-rgb), 0.72)' : 'var(--accent)',
    border: '1px solid var(--accent)',
    color: 'var(--text-inverse)',
    cursor: disabled ? 'not-allowed' : 'pointer',
  }
}

function secondaryButtonStyle() {
  return {
    ...actionButtonBase,
    background: 'var(--surface-soft)',
    border: '1px solid var(--border)',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
  }
}

function isFormulaLike(value) {
  return isQuantumFormulaLike(normalizeQuantumText(value))
}

function StatePill({ value }) {
  const normalizedValue = normalizeQuantumText(value)

  return (
    <span
      className="font-mono text-base px-4 py-2 rounded-full"
      style={{
        background: 'var(--surface-soft)',
        border: '1px solid var(--border)',
        color: 'var(--text-primary)',
      }}
    >
      {isFormulaLike(normalizedValue)
        ? <MathText value={normalizedValue} fallbackClassName="font-mono" />
        : normalizedValue}
    </span>
  )
}

function amplitudeProbability(amplitude) {
  const real = Number(amplitude?.real || 0)
  const imag = Number(amplitude?.imag || 0)
  return real * real + imag * imag
}

// Three decimals, not six: 0.707107 tells a beginner nothing 0.707 does not,
// and the extra digits wrap in a narrow rail.
function formatAmplitude(amplitude) {
  const real = Number(amplitude?.real || 0)
  const imag = Number(amplitude?.imag || 0)

  if (Math.abs(imag) < 1e-8) return real.toFixed(3)
  if (Math.abs(real) < 1e-8) return `${imag.toFixed(3)}i`

  return `${real.toFixed(3)} ${imag >= 0 ? '+' : '−'} ${Math.abs(imag).toFixed(3)}i`
}

function deriveProbabilities(amplitudes) {
  return Object.fromEntries(
    Object.entries(amplitudes).map(([state, amplitude]) => [
      state,
      amplitudeProbability(amplitude),
    ]),
  )
}

function AmplitudeGrid({ amplitudes }) {
  const entries = Object.entries(amplitudes).sort(
    ([stateA], [stateB]) => stateA.localeCompare(stateB),
  )

  if (entries.length === 0) return null

  return (
    <div className="section-grid" data-columns="2">
      {entries.map(([state, amplitude]) => (
        <div key={state} className="value-card">
          <span className="value-label"><MathText value={`|${state}\\rangle`} /></span>
          {/* Exact value first, decimal underneath: 1/sqrt(2) is the form the
              lesson teaches, 0.707 is the form that makes it checkable. */}
          <p style={{ margin: 0, fontSize: 17, fontWeight: 600, color: 'var(--text-primary)' }}>
            <MathText raw value={amplitudeLatex(amplitude)} />
          </p>
          <p className="text-sm mt-1 font-mono" style={{ color: 'var(--text-secondary)' }}>
            {formatAmplitude(amplitude)} · {(amplitudeProbability(amplitude) * 100).toFixed(1)}%
          </p>
        </div>
      ))}
    </div>
  )
}

export default function StandardCircuitSimulation({ simulation, theory, lesson }) {
  const [remoteResult, setRemoteResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [remoteRan, setRemoteRan] = useState(false)
  const [activeStep, setActiveStep] = useState(null)
  const [isAnimating, setIsAnimating] = useState(false)
  // Bumping this re-samples the local measurement shots, so "Run again" draws a
  // fresh set of outcomes instead of memoizing the first one forever.
  const [runSeed, setRunSeed] = useState(0)

  const isCustomizable = simulation?.customizable
  const availableGates = simulation?.available_gates || []
  const maxGates = simulation?.max_gates || 2
  const [customOperations, setCustomOperations] = useState(
    () => (simulation?.operations || []).filter(Boolean).slice(0, maxGates),
  )
  const [prevSimulation, setPrevSimulation] = useState(simulation)

  if (simulation !== prevSimulation) {
    setPrevSimulation(simulation)
    if (isCustomizable) {
      setCustomOperations((simulation?.operations || []).filter(Boolean).slice(0, maxGates))
    }
  }

  // Memoized because it feeds the simulation below: `simulation?.operations || []`
  // hands back a fresh array whenever a lesson has no operations, and a measured
  // circuit costs `shots` full simulations to evaluate — re-running that on every
  // render would be thousands of statevector passes per keystroke.
  const ops = useMemo(
    () => (isCustomizable ? customOperations : (simulation?.operations || [])),
    [isCustomizable, customOperations, simulation],
  )
  const hasOps = ops.length > 0
  const shots = simulation?.shots || 1000

  // Most lessons describe circuits the browser can run outright. Those get a
  // live state that updates the moment a gate is placed — no server, no round
  // trip, no "is the backend running?" dead end. Lessons whose operations name
  // whole subroutines (CONTROLLED-U, QFT†, SHIFT_RIGHT) have no local matrix,
  // so they still post to the backend simulator.
  const isLocal = useMemo(() => hasOps && canSimulateLocally(ops), [ops, hasOps])

  const localResult = useMemo(() => {
    if (!isLocal) return null
    void runSeed
    return runLocalSimulation(ops, { shots })
  }, [isLocal, ops, shots, runSeed])

  const result = isLocal ? localResult : remoteResult
  const ran = isLocal ? Boolean(localResult) && !isAnimating : remoteRan
  const canRun = hasOps && !loading && !isAnimating

  function reset() {
    setRemoteResult(null)
    setRemoteRan(false)
    setError(null)
    setActiveStep(null)
    setIsAnimating(false)
  }

  // Walk the highlight along the circuit, then hand back control.
  function playSteps(onDone) {
    setIsAnimating(true)
    let currentStep = 0
    setActiveStep(0)

    const timer = setInterval(() => {
      currentStep += 1
      if (currentStep >= ops.length) {
        clearInterval(timer)
        setActiveStep(null)
        setIsAnimating(false)
        onDone?.()
        return
      }
      setActiveStep(currentStep)
    }, 520)
  }

  async function runSim() {
    if (!hasOps) return

    if (isLocal) {
      setError(null)
      setRunSeed(seed => seed + 1)
      playSteps()
      return
    }

    setLoading(true)
    setRemoteRan(false)
    setRemoteResult(null)
    setError(null)
    setActiveStep(null)
    setIsAnimating(false)

    try {
      const response = await axios.post('/api/simulate/custom', { operations: ops, shots })
      setLoading(false)
      playSteps(() => {
        setRemoteResult(response.data)
        setRemoteRan(true)
      })
    } catch (requestError) {
      setError(requestError?.response?.data?.detail || 'Simulation failed. Is the backend running?')
      setLoading(false)
    }
  }

  const simulatorResult = result?.result
  const measuredProbabilities = simulatorResult?.probabilities || {}
  const counts = simulatorResult?.counts || {}
  const amplitudes = simulatorResult?.amplitudes || {}
  const preMeasurementAmplitudes = simulatorResult?.pre_measurement_state?.amplitudes || {}
  const hasMeasureGate = ops.some(op => String(op.gate).toUpperCase() === 'MEASURE')
  const hasMeasurementData = hasMeasureGate && Object.keys(counts).length > 0
  const hasAmplitudeData = Object.keys(amplitudes).length > 0
  const hasPreMeasurementState = Object.keys(preMeasurementAmplitudes).length > 0
  const probabilities = hasMeasurementData ? measuredProbabilities : deriveProbabilities(amplitudes)
  const resultTitle = hasMeasurementData ? 'Measurement probabilities' : 'State probabilities'

  // The headline equation. Locally-simulable circuits have amplitudes the
  // moment a gate lands, so this tracks the composer without a run; circuits
  // that need the server fall back to the lesson's written expectation.
  const liveStateLatex = stateEquationLatex(
    hasPreMeasurementState ? preMeasurementAmplitudes : amplitudes,
  )
  const liveStateLabel = !liveStateLatex
    ? (hasOps ? 'Expected result' : 'Initial state')
    : hasMeasureGate
      ? 'State before measurement'
      : 'Output state'

  const blochState = resolveSingleQubitBlochState({
    amplitudes: hasPreMeasurementState ? preMeasurementAmplitudes : (hasAmplitudeData ? amplitudes : {}),
    fallbackState: simulation?.initial_state || simulation?.expected_result,
  })
  const showBlochSphere =
    Boolean(blochState) &&
    (
      Boolean(theory?.bloch_sphere) ||
      Boolean(theory?.bloch_sphere_connection) ||
      !hasOps ||
      hasAmplitudeData ||
      hasPreMeasurementState
    )
  const blochSourceLabel = hasPreMeasurementState
    ? 'State before collapse'
    : hasAmplitudeData
      ? 'Simulated single-qubit state'
      : 'Initial single-qubit state'
  // The headline equation above already prints the live state, and it prints
  // the *computed* one — repeating the lesson's written `expected_result` here
  // put a stale second equation on screen the moment a gate was added.
  const blochStateLabel = liveStateLatex
    ? null
    : simulation?.initial_state || simulation?.expected_result
  const blochNote = hasPreMeasurementState && hasMeasurementData
    ? 'The state just before collapse.'
    : hasMeasureGate && !ran
      ? 'Run to collapse this state.'
      : hasOps
        ? isLocal ? 'Live — updates as you place gates.' : 'Updates after a run.'
        : 'Starting state.'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="section-heading">
          <p className="section-eyebrow">
            {hasMeasureGate ? 'Quantum Measurement' : isCustomizable ? 'Interactive Composer' : 'Run This Circuit'}
          </p>
          <h3 className="section-title">
            {hasMeasureGate ? 'Collapse simulator' : isCustomizable ? 'Build and test your own circuit' : 'Simulator controls'}
          </h3>
          <p className="section-subtitle">
            {isCustomizable
              ? isLocal
                ? 'State updates as you place gates.'
                : 'Place gates, then run.'
              : hasMeasureGate
                ? ran ? 'Collapsed. Outcomes below.' : 'Run to collapse the state.'
                : hasOps ? 'Run to see the resulting state.' : 'Starting state, no gates applied.'}
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {remoteRan && (
            <button
              type="button"
              onClick={reset}
              className="w-full sm:w-auto"
              style={secondaryButtonStyle()}
            >
              <RotateCcw size={14} />
              Reset
            </button>
          )}
          {(hasOps || isCustomizable) && (
            <button
              type="button"
              onClick={runSim}
              disabled={!canRun}
              className="w-full sm:w-auto"
              style={primaryButtonStyle(!canRun)}
            >
              {loading || isAnimating ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
              {!hasOps
                ? 'Build circuit first'
                : loading
                  ? 'Fetching...'
                  : isAnimating
                    ? 'Simulating...'
                    : isLocal && hasMeasureGate
                      ? `Re-sample ${shots} shots`
                      : isLocal
                        ? 'Replay step by step'
                        : ran
                          ? 'Run again'
                          : 'Run simulation'}
            </button>
          )}
        </div>
      </div>

      <GuidedExperiments
        experiments={lesson?.guided_experiments}
        footnote="Build each circuit in the composer below. The state updates as you place gates."
      />

      {/* One line of live mathematics instead of three cards of prose. It reads
          as the equation the lesson just taught — start state, gates applied,
          resulting superposition — and it updates as gates are placed. */}
      <div className="soft-panel p-4">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '4px 10px', marginBottom: liveStateLatex ? 10 : 0 }}>
          <span className="section-eyebrow" style={{ margin: 0 }}>{liveStateLabel}</span>
          <span className="font-mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
            {hasOps ? ops.map(op => op.gate).join(' · ') : 'no gates'}
          </span>
        </div>

        <div className="lab-strip">
          <div style={{ fontSize: 18, color: 'var(--text-primary)', minWidth: 'max-content', paddingBottom: 2 }}>
            {liveStateLatex
              ? <MathText raw value={liveStateLatex} />
              : <StatePill value={simulation?.expected_result || simulation?.initial_state || '|0>'} />}
          </div>
        </div>

        {hasMeasureGate && (
          <p style={{ margin: '10px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
            Gates before M prepare this state. M samples one outcome from it.
          </p>
        )}
      </div>

      {/* The composer brings its own panels. Wrapping it in another one nested a
          card inside a card and printed a second, redundant heading. */}
      {isCustomizable && (
        <>
          <CircuitComposer
            availableGates={availableGates}
            operations={customOperations}
            initialState={simulation?.initial_state || '|0>'}
            maxGates={maxGates}
            activeStep={activeStep}
            onChange={setCustomOperations}
            onResetResult={reset}
          />

          {simulation?.try_this?.length > 0 && (
            <div className="value-card">
              <span className="value-label">Try</span>
              <ul style={{ margin: '6px 0 0', paddingLeft: 18, color: 'var(--text-secondary)', lineHeight: 1.65, fontSize: 13 }}>
                {simulation.try_this.map((tip, index) => (
                  <RichMathText as="li" key={index} value={tip} />
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      {!isCustomizable && hasOps && (
        <div className="soft-panel p-4">
          <p className="section-eyebrow" style={{ marginBottom: 10 }}>Circuit</p>
          <div className="lab-strip">
            <CircuitRenderer
              operations={ops}
              initialState={simulation?.initial_state || '|0>'}
              activeStep={activeStep}
            />
          </div>
        </div>
      )}

      {showBlochSphere && (
        <div className="soft-panel p-4">
          <p className="section-eyebrow" style={{ marginBottom: 12 }}>Bloch Sphere</p>
          <BlochSphere
            state={blochState}
            sourceLabel={blochSourceLabel}
            stateLabel={blochStateLabel}
            note={blochNote}
          />
        </div>
      )}

      {error && (
        <div
          className="flex items-start gap-2 p-3 rounded-2xl text-sm"
          style={{
            background: 'var(--danger-soft)',
            border: '1px solid var(--danger-border)',
            color: 'var(--danger)',
          }}
        >
          {error}
        </div>
      )}

      {ran && result?.message && !simulatorResult && (
        <div className="soft-panel p-4 md:p-5">
          <p className="text-sm" style={{ color: 'var(--text-secondary)', margin: 0 }}>
            {result.message}
          </p>
        </div>
      )}

      {ran && Object.keys(probabilities).length > 0 && (
        <div className="soft-panel p-4">
          <p className="section-eyebrow" style={{ marginBottom: 12 }}>{resultTitle}</p>
          <ProbabilityChart probabilities={probabilities} counts={counts} shots={shots} />
        </div>
      )}

      {ran && hasAmplitudeData && (
        <div className="soft-panel p-4">
          <p className="section-eyebrow" style={{ marginBottom: 12 }}>
            {hasMeasurementData ? 'Amplitudes after collapse' : 'Amplitudes'}
          </p>
          <AmplitudeGrid amplitudes={amplitudes} />
        </div>
      )}

      {ran && !hasAmplitudeData && !hasMeasurementData && simulatorResult && (
        <div className="soft-panel p-4 md:p-5">
          <header className="mb-5">
            <p className="section-eyebrow" style={{ marginBottom: 8 }}>Raw result</p>
            <h3 className="text-xl md:text-2xl font-bold" style={{ color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
              Backend output
            </h3>
          </header>
          <pre
            className="font-mono text-sm"
            style={{ color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', wordBreak: 'break-word', margin: 0 }}
          >
            {typeof simulatorResult === 'object'
              ? JSON.stringify(simulatorResult, null, 2)
              : String(simulatorResult)}
          </pre>
        </div>
      )}
    </div>
  )
}
