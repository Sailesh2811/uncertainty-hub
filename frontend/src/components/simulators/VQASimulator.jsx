import { useEffect, useRef, useState } from 'react'
import { Activity, BrainCircuit, Gauge, Play, RotateCcw, Settings2, Shuffle, SlidersHorizontal } from 'lucide-react'
import MathText from '../MathText'
import CircuitRenderer from '../CircuitRenderer'
import { generateAnsatz, getExpectedParamCount } from './vqa/ansatzGenerator'
import { computeCost, theoreticalMinimum } from './vqa/costFunction'
import { optimizerStep } from './vqa/optimizer'
import VisualizationPanel from './vqa/VisualizationPanel'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import GuidedExperiments from './GuidedExperiments.jsx'

const DEFAULTS = { numQubits: 2, depth: 2, hamiltonian: 'Z0+Z1', learningRate: 0.2, maxIterations: 30 }

function MetricCard({ label, value, tone = 'default' }) {
  return (
    <div className="vqa-lab-metric" data-tone={tone}>
      <span className="vqa-lab-metric-label">{label}</span>
      <strong className="vqa-lab-metric-value">{value}</strong>
    </div>
  )
}

function LabCard({ icon, eyebrow, title, tone = 'default', action, children }) {
  const IconComponent = icon

  return (
    <section className="vqa-lab-card" data-tone={tone}>
      <div className="vqa-lab-card-header">
        <div className="vqa-lab-card-heading">
          <div className="vqa-lab-card-icon">
            <IconComponent size={18} aria-hidden="true" />
          </div>
          <div>
            {eyebrow && <p className="vqa-lab-card-eyebrow">{eyebrow}</p>}
            <h4 className="vqa-lab-card-title">{title}</h4>
          </div>
        </div>
        {action}
      </div>
      <div className="vqa-lab-card-body">{children}</div>
    </section>
  )
}

function formatCost(value) {
  return Number.isFinite(value) ? value.toFixed(4) : '·'
}

const workflowSteps = [
  { label: 'Prepare', detail: 'Build a parameterized ansatz' },
  { label: 'Measure', detail: 'Estimate the Hamiltonian cost' },
  { label: 'Optimize', detail: 'Update angles classically' },
  { label: 'Repeat', detail: 'Track convergence over time' },
]

export default function VQASimulator({ lesson }) {
  const [numQubits, setNumQubits] = useState(DEFAULTS.numQubits)
  const [depth, setDepth] = useState(DEFAULTS.depth)
  const [ansatzLayerArray, setAnsatzLayerArray] = useState([])
  const expectedParamCount = getExpectedParamCount(numQubits, depth)
  const [params, setParams] = useState(Array(expectedParamCount).fill(0))

  const [hamiltonian, setHamiltonian] = useState(DEFAULTS.hamiltonian)
  const [learningRate, setLearningRate] = useState(DEFAULTS.learningRate)
  const [maxIterations, setMaxIterations] = useState(DEFAULTS.maxIterations)
  const [iteration, setIteration] = useState(0)
  const [isOptimizing, setIsOptimizing] = useState(false)
  const [loopStatus, setLoopStatus] = useState('idle')
  const [costHistory, setCostHistory] = useState([])
  const [errorMessage, setErrorMessage] = useState('')

  const optimizingRef = useRef(false)

  const clearRunState = () => {
    setCostHistory([])
    setIteration(0)
    setLoopStatus('idle')
    setErrorMessage('')
  }

  const randomizeParams = () => {
    clearRunState()
    setParams(Array.from({ length: expectedParamCount }, () => Math.random() * 2 * Math.PI - Math.PI))
  }

  const stopOptimization = () => {
    optimizingRef.current = false
    setIsOptimizing(false)
    setLoopStatus(prev => (prev === 'running' ? 'stopped' : prev))
  }

  useEffect(() => {
    const newCount = getExpectedParamCount(numQubits, depth)
    setCostHistory([])
    setIteration(0)
    setLoopStatus('idle')
    setErrorMessage('')
    setParams(prev => {
      const next = [...prev]
      while (next.length < newCount) next.push(0)
      return next.slice(0, newCount)
    })
  }, [numQubits, depth])

  useEffect(() => {
    if (numQubits < 2 && hamiltonian !== 'Z0') {
      setHamiltonian('Z0')
    }
  }, [hamiltonian, numQubits])

  useEffect(() => {
    const { operations } = generateAnsatz(numQubits, depth, params)
    setAnsatzLayerArray(operations)
  }, [params, numQubits, depth])

  const runHybridLoop = async () => {
    if (isOptimizing) {
      stopOptimization()
      return
    }

    setErrorMessage('')
    setIsOptimizing(true)
    setLoopStatus('running')
    optimizingRef.current = true
    setIteration(0)
    setCostHistory([])

    try {
      const initialCost = await computeCost(params, numQubits, depth, hamiltonian)
      setCostHistory([initialCost])

      let currentParams = [...params]

      for (let i = 1; i <= maxIterations; i += 1) {
        if (!optimizingRef.current) break

        const { newParams, baseCost } = await optimizerStep(
          currentParams,
          numQubits,
          depth,
          hamiltonian,
          learningRate,
        )

        currentParams = newParams
        setParams(currentParams)
        setIteration(i)
        setCostHistory(prev => [...prev, baseCost])
      }

      setLoopStatus(prev => {
        if (prev === 'error') return prev
        return optimizingRef.current ? 'complete' : 'stopped'
      })
    } catch (error) {
      setLoopStatus('error')
      setErrorMessage(error instanceof Error ? error.message : 'Could not complete the hybrid optimization loop.')
    } finally {
      setIsOptimizing(false)
      optimizingRef.current = false
    }
  }

  // Reset to defaults: the architecture, the optimizer settings and the
  // angles all go back to what the lab opened with.
  const resetVQA = () => {
    stopOptimization()
    clearRunState()
    setNumQubits(DEFAULTS.numQubits)
    setDepth(DEFAULTS.depth)
    setHamiltonian(DEFAULTS.hamiltonian)
    setLearningRate(DEFAULTS.learningRate)
    setMaxIterations(DEFAULTS.maxIterations)
    setParams(Array(getExpectedParamCount(DEFAULTS.numQubits, DEFAULTS.depth)).fill(0))
  }

  const atDefaults =
    numQubits === DEFAULTS.numQubits &&
    depth === DEFAULTS.depth &&
    hamiltonian === DEFAULTS.hamiltonian &&
    learningRate === DEFAULTS.learningRate &&
    maxIterations === DEFAULTS.maxIterations &&
    iteration === 0 &&
    params.every(p => p === 0)

  const currentCost = costHistory[costHistory.length - 1]
  const statusTone =
    loopStatus === 'running'
      ? 'warning'
      : loopStatus === 'complete'
        ? 'success'
        : loopStatus === 'error'
          ? 'danger'
          : 'default'

  const statusLabel =
    loopStatus === 'running'
      ? `Iterating ${iteration}/${maxIterations}`
      : loopStatus === 'complete'
        ? 'Optimization complete'
        : loopStatus === 'stopped'
          ? 'Loop paused'
          : loopStatus === 'error'
            ? 'Loop interrupted'
            : 'Ready to start'

  const initialCircuitLabels = Array.from({ length: numQubits }, () => '|0⟩').join(', ')

  return (
    <div className="vqa-lab-shell">
      <div className="section-heading">
        <p className="section-eyebrow">Interactive VQA Research Lab</p>
        <h3 className="section-title">Configure the circuit, run the optimizer, inspect the result</h3>
        <p className="section-subtitle text-sm md:text-base">
          A variational quantum algorithm is a hybrid loop. Use the setup bench to build the experiment, then watch the
          analysis bench update the cost trace, parameter register, and live ansatz circuit.
        </p>
      </div>

      <GuidedExperiments experiments={lesson?.guided_experiments} />

      <div className="vqa-lab-metrics">
        <MetricCard label="Qubits" value={numQubits} tone="quantum" />
        <MetricCard label="Layers" value={depth} tone="quantum" />
        <MetricCard label="Parameters" value={params.length} tone="params" />
        <MetricCard label="Observable" value={hamiltonian} tone="optimizer" />
      </div>

      <div className="vqa-process-rail" aria-label="VQA workflow">
        {workflowSteps.map((step, index) => (
          <div
            key={step.label}
            className={`vqa-process-step${loopStatus !== 'idle' && index <= Math.min(iteration === 0 ? 0 : 3, 3) ? ' is-active' : ''}`}
          >
            <span className="vqa-process-index">{index + 1}</span>
            <span className="vqa-process-copy">
              <strong>{step.label}</strong>
              <span>{step.detail}</span>
            </span>
          </div>
        ))}
      </div>

      {errorMessage && (
        <div className="lesson-callout" data-tone="warning">
          <p className="lesson-callout-title">Optimization issue</p>
          <div className="lesson-callout-body">
            <p>{errorMessage}</p>
          </div>
        </div>
      )}

      <div className="vqa-lab-grid">
        <div className="vqa-lab-stack">
          <LabCard icon={SlidersHorizontal} eyebrow="Step 1 - Quantum Circuit" title="Ansatz Architecture" tone="quantum">
            <div className="space-y-4">
              <div className="vqa-lab-field">
                <label className="vqa-lab-field-label">Qubits (width): {numQubits}</label>
                <input
                  type="range"
                  min="1"
                  max="4"
                  value={numQubits}
                  onChange={event => setNumQubits(Number(event.target.value))}
                  aria-label="Qubits"
                  aria-valuetext={`${numQubits} ${numQubits === 1 ? 'qubit' : 'qubits'}`}
                  className="vqa-lab-range"
                  disabled={isOptimizing}
                />
              </div>

              <div className="vqa-lab-field">
                <label className="vqa-lab-field-label">Layers (depth): {depth}</label>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={depth}
                  onChange={event => setDepth(Number(event.target.value))}
                  aria-label="Layers"
                  aria-valuetext={`${depth} ${depth === 1 ? 'layer' : 'layers'}`}
                  className="vqa-lab-range"
                  disabled={isOptimizing}
                />
              </div>
            </div>
          </LabCard>

          <LabCard icon={Settings2} eyebrow="Step 2 - Classical Feedback" title="Optimizer Configuration" tone="optimizer">
            <div className="space-y-4">
              <div className="vqa-lab-field">
                <label className="vqa-lab-field-label">Observable (Hamiltonian)</label>
                <select
                  value={hamiltonian}
                  onChange={event => {
                    clearRunState()
                    setHamiltonian(event.target.value)
                  }}
                  disabled={isOptimizing}
                  aria-label="Observable (Hamiltonian)"
                  className="vqa-lab-select"
                >
                  <option value="Z0">Local Z0</option>
                  <option value="Z0+Z1" disabled={numQubits < 2}>Z0 + Z1</option>
                  <option value="Ising" disabled={numQubits < 2}>Simple ZZ Ising</option>
                </select>
              </div>

              <div className="vqa-lab-field">
                <label className="vqa-lab-field-label">
                  Learning Rate <MathText value="\alpha" />: {learningRate.toFixed(2)}
                </label>
                <input
                  type="range"
                  min="0.01"
                  max="1"
                  step="0.01"
                  value={learningRate}
                  onChange={event => setLearningRate(Number(event.target.value))}
                  aria-label="Learning rate alpha"
                  aria-valuetext={`alpha ${learningRate.toFixed(2)}`}
                  className="vqa-lab-range"
                  disabled={isOptimizing}
                />
              </div>

              <div className="vqa-lab-field">
                <label className="vqa-lab-field-label">Max Iterations: {maxIterations}</label>
                <input
                  type="range"
                  min="10"
                  max="100"
                  step="10"
                  value={maxIterations}
                  onChange={event => setMaxIterations(Number(event.target.value))}
                  aria-label="Max iterations"
                  aria-valuetext={`${maxIterations} iterations`}
                  className="vqa-lab-range"
                  disabled={isOptimizing}
                />
              </div>
            </div>
          </LabCard>

          <LabCard
            icon={Activity}
            eyebrow="Step 3 - Parameter Register"
            title="Live Ansatz Parameters"
            tone="params"
            action={(
              <button
                onClick={randomizeParams}
                disabled={isOptimizing}
                className="vqa-lab-button"
                type="button"
              >
                <Shuffle size={14} aria-hidden="true" />
                Randomize
              </button>
            )}
          >
            <p className="vqa-lab-card-copy">
              Every entry below corresponds to one tunable circuit angle. The optimizer updates these{' '}
              <MathText value="\theta" /> values after each cost evaluation.
            </p>
            <div className="vqa-param-grid">
              {params.map((parameter, index) => (
                <div key={index} className="vqa-param-chip">
                  <span className="vqa-param-symbol">
                    <MathText value={`\\theta_{${index}}`} />
                  </span>
                  <span className="vqa-param-value">{parameter.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </LabCard>
        </div>

        <div className="vqa-lab-stack">
          <LabCard
            icon={Gauge}
            eyebrow="Step 4 - Execution"
            title="Optimization Control Room"
            tone={statusTone}
            action={(
              <div className="vqa-lab-actions">
                {!isOptimizing && (
                  <button onClick={resetVQA} className="vqa-lab-button" type="button" disabled={atDefaults}>
                    <RotateCcw size={14} aria-hidden="true" />
                    Reset
                  </button>
                )}
                <button
                  onClick={runHybridLoop}
                  className="vqa-lab-button vqa-lab-button-primary"
                  data-running={isOptimizing ? 'true' : 'false'}
                  type="button"
                >
                  {isOptimizing ? <RotateCcw size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
                  {isOptimizing ? 'Stop Loop' : 'Run Optimizer'}
                </button>
              </div>
            )}
          >
            <div className="vqa-lab-status-grid">
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Loop State</span>
                <strong className="vqa-lab-status-value">{statusLabel}</strong>
              </div>
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Current Cost</span>
                <strong className="vqa-lab-status-value font-mono">{formatCost(currentCost)}</strong>
              </div>
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Recorded Points</span>
                <strong className="vqa-lab-status-value">{costHistory.length}</strong>
              </div>
            </div>
            <p className="vqa-lab-card-copy">
              Try: press Run Optimizer on Z0 + Z1 and read the final cost against the theoretical minimum, then raise the
              learning rate and run again.
            </p>
            <SettledReadout
              text={`${statusLabel}. ${costHistory.length > 0 ? `Cost ${formatCost(currentCost)} after ${iteration} ${iteration === 1 ? 'iteration' : 'iterations'}.` : ''}`}
              delay={700}
            />
            <p className="vqa-lab-card-copy">
              The optimizer estimates gradients from repeated circuit evaluations, then updates the parameter vector before
              the next quantum pass.
            </p>
          </LabCard>

          <LabCard icon={Activity} eyebrow="Step 5 - Convergence" title="Cost Landscape Trace">
            <VisualizationPanel
              history={costHistory}
              isOptimizing={isOptimizing}
              theoreticalMin={theoreticalMinimum(hamiltonian, numQubits)}
            />
          </LabCard>

          <LabCard icon={BrainCircuit} eyebrow="Step 6 - Quantum Preview" title="Live Ansatz Circuit">
            <p className="vqa-lab-card-copy">
              This preview updates whenever the architecture or parameter vector changes, so you can inspect the circuit the
              optimizer is currently tuning.
            </p>
            {ansatzLayerArray.length > 0 ? (
              <div className="vqa-lab-circuit-wrap">
                <CircuitRenderer
                  operations={ansatzLayerArray}
                  initialState={initialCircuitLabels}
                  activeStep={null}
                  fitToWidth
                />
              </div>
            ) : (
              <div className="vqa-lab-empty">No circuit configured.</div>
            )}
          </LabCard>
        </div>
      </div>
    </div>
  )
}
