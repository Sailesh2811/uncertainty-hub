import { useEffect, useState } from 'react'
import { Activity, BrainCircuit, Database, Play, RotateCcw, Settings2 } from 'lucide-react'
import MathText from '../MathText'

const DEFAULT_ENCODINGS = [
  {
    id: 'angle_encoding',
    title: 'Angle Encoding',
    description: 'Embed classical values into rotation angles so the circuit stays shallow and trainable on NISQ hardware.',
    equation: {
      title: 'Angle Encoding Rotation',
      latex: 'R_Y(x)',
    },
    advantages: [{ title: 'Hardware Efficient', description: 'Uses shallow rotations.' }],
    limitations: [{ title: 'Limited Capacity', description: 'Deeper circuits are needed for richer structures.' }],
  },
  {
    id: 'amplitude_encoding',
    title: 'Amplitude Encoding',
    description: 'Compress high-dimensional vectors into state amplitudes, trading shallow execution for harder state preparation.',
    equation: {
      title: 'Amplitude Encoding',
      latex: '\\lvert\\psi(x)\\rangle = \\sum_i x_i \\lvert i \\rangle',
    },
    advantages: [{ title: 'High-Dimensional Compression', description: 'Represents large vectors compactly.' }],
    limitations: [{ title: 'State Preparation Complexity', description: 'Arbitrary preparation is difficult on current hardware.' }],
  },
  {
    id: 'basis_encoding',
    title: 'Basis Encoding',
    description: 'Map binary information directly into computational basis states with a very interpretable representation.',
    advantages: [{ title: 'Simple Implementation', description: 'Easy to map and inspect.' }],
    limitations: [{ title: 'Restricted Flexibility', description: 'Less expressive for continuous features.' }],
  },
]

const DEFAULT_MODELS = [
  {
    id: 'variational_quantum_classifier',
    title: 'Variational Quantum Classifier',
    short_name: 'VQC',
    description: 'A hybrid model that encodes data, applies trainable quantum layers, then measures predictions.',
    architecture: [{ title: 'Encoding Layer' }, { title: 'Parameterized Layers' }, { title: 'Measurement Layer' }],
    advantages: [{ title: 'Hybrid Trainability', description: 'Pairs quantum features with classical optimization.' }],
  },
  {
    id: 'quantum_kernel_methods',
    title: 'Quantum Kernel Methods',
    short_name: 'Kernel',
    description: 'Compute similarities through inner products between quantum feature states instead of explicit vectors.',
    applications: [{ title: 'Classification' }, { title: 'Anomaly Detection' }],
    strengths: [{ title: 'Rich Feature Spaces', description: 'Can probe expressive embeddings.' }],
  },
  {
    id: 'quantum_neural_networks',
    title: 'Quantum Neural Networks',
    short_name: 'QNN',
    description: 'Trainable circuit architectures inspired by classical neural networks and differentiable learning.',
    components: [{ title: 'Parameterized Layers' }, { title: 'Entanglement Layers' }, { title: 'Measurements' }],
    research_focus: [{ title: 'Trainability', description: 'Studies stability and optimization at scale.' }],
  },
]

const DEFAULT_OPTIMIZERS = [
  { id: 'adam_optimizer', name: 'Adam Optimizer', description: 'Adaptive optimizer commonly used in hybrid QML training.' },
  { id: 'quantum_natural_gradient', name: 'Quantum Natural Gradient', description: 'Geometry-aware updates in quantum parameter space.' },
  { id: 'spsa', name: 'SPSA', description: 'Shot-efficient stochastic optimization for noisy objectives.' },
]

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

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
            <IconComponent size={18} />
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

function QMLTraceChart({ lossHistory, accuracyHistory, running }) {
  const width = 420
  const height = 220
  const padding = 24
  const rangeX = Math.max(lossHistory.length - 1, 1)
  const getX = index => padding + (index / rangeX) * (width - 2 * padding)
  const getY = value => height - padding - clamp(value, 0, 1.05) / 1.05 * (height - 2 * padding)

  const lossPath = lossHistory.map((value, index) => `${index === 0 ? 'M' : 'L'} ${getX(index)} ${getY(value)}`).join(' ')
  const accuracyPath = accuracyHistory.map((value, index) => `${index === 0 ? 'M' : 'L'} ${getX(index)} ${getY(value)}`).join(' ')

  return (
    <div className="qml-trace-shell">
      <div className="qml-trace-header">
        <span className="qml-trace-label">Training Curves</span>
        <div className="qml-trace-legend">
          <span className="qml-trace-legend-item">
            <span className="qml-trace-dot" data-tone="loss" />
            Loss
          </span>
          <span className="qml-trace-legend-item">
            <span className="qml-trace-dot" data-tone="accuracy" />
            Accuracy
          </span>
        </div>
      </div>

      <div className="qml-trace-frame">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label="QML training chart">
          <line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke="var(--rule)" strokeWidth="1" />
          <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="var(--rule)" strokeWidth="1" />
          <line x1={padding} y1={getY(0.5)} x2={width - padding} y2={getY(0.5)} stroke="rgba(56, 189, 248, 0.08)" strokeDasharray="4 5" />

          <path d={lossPath} fill="none" stroke="rgba(248, 113, 113, 0.95)" strokeWidth="2.7" strokeLinecap="round" />
          <path d={accuracyPath} fill="none" stroke="rgba(56, 189, 248, 0.95)" strokeWidth="2.7" strokeLinecap="round" />

          {lossHistory.map((value, index) => (
            <circle key={`loss-${index}`} cx={getX(index)} cy={getY(value)} r="2" fill="rgba(248, 113, 113, 0.95)" />
          ))}
          {accuracyHistory.map((value, index) => (
            <circle key={`acc-${index}`} cx={getX(index)} cy={getY(value)} r="2" fill="rgba(56, 189, 248, 0.95)" />
          ))}

          <circle
            cx={getX(lossHistory.length - 1)}
            cy={getY(accuracyHistory[accuracyHistory.length - 1])}
            r="4.5"
            fill="rgba(56, 189, 248, 0.16)"
            className={running ? 'animate-ping' : ''}
          />
        </svg>
      </div>
    </div>
  )
}

export default function QMLSimulator({ lesson }) {
  const lessonEncodingMethods = lesson?.components?.find(component => component.id === 'data_encoding')?.methods
  const encodingMethods = lessonEncodingMethods?.length ? lessonEncodingMethods : DEFAULT_ENCODINGS
  const lessonModelFamilies = lesson?.components?.filter(component =>
    ['variational_quantum_classifier', 'quantum_kernel_methods', 'quantum_neural_networks', 'quantum_boltzmann_machine'].includes(component.id),
  )
  const modelFamilies = lessonModelFamilies?.length ? lessonModelFamilies : DEFAULT_MODELS
  const optimizerPool = [
    ...(lesson?.optimization_methods?.gradient_based || []),
    ...(lesson?.optimization_methods?.gradient_free || []),
  ]
  const optimizers = optimizerPool.length > 0 ? optimizerPool : DEFAULT_OPTIMIZERS
  const workflowSteps = lesson?.workflow?.steps || []

  const [encodingId, setEncodingId] = useState(encodingMethods[0]?.id || 'angle_encoding')
  const [modelId, setModelId] = useState(modelFamilies[0]?.id || 'variational_quantum_classifier')
  const [optimizerId, setOptimizerId] = useState(optimizers[0]?.id || 'adam_optimizer')
  const [numQubits, setNumQubits] = useState(4)
  const [learningRate, setLearningRate] = useState(0.16)
  const [maxEpochs, setMaxEpochs] = useState(24)
  const [running, setRunning] = useState(false)
  const [epoch, setEpoch] = useState(0)
  const [loss, setLoss] = useState(0.98)
  const [accuracy, setAccuracy] = useState(0.42)
  const [lossHistory, setLossHistory] = useState([0.98])
  const [accuracyHistory, setAccuracyHistory] = useState([0.42])

  const selectedEncoding = encodingMethods.find(method => method.id === encodingId) || encodingMethods[0]
  const selectedModel = modelFamilies.find(model => model.id === modelId) || modelFamilies[0]
  const selectedOptimizer = optimizers.find(optimizer => optimizer.id === optimizerId) || optimizers[0]

  const encodingFactorMap = {
    basis_encoding: 0.72,
    angle_encoding: 0.9,
    amplitude_encoding: 0.84,
  }
  const modelFactorMap = {
    variational_quantum_classifier: 0.9,
    quantum_kernel_methods: 0.86,
    quantum_neural_networks: 0.93,
    quantum_boltzmann_machine: 0.8,
  }
  const optimizerFactorMap = {
    gradient_descent: 0.72,
    adam_optimizer: 0.95,
    quantum_natural_gradient: 0.9,
    cobyla: 0.76,
    nelder_mead: 0.7,
    spsa: 0.84,
  }

  function getTrainingProfile(overrides = {}) {
    const nextEncodingId = overrides.encodingId ?? encodingId
    const nextModelId = overrides.modelId ?? modelId
    const nextOptimizerId = overrides.optimizerId ?? optimizerId
    const nextQubits = overrides.numQubits ?? numQubits

    const encodingFactor = encodingFactorMap[nextEncodingId] ?? 0.82
    const modelFactor = modelFactorMap[nextModelId] ?? 0.86
    const optimizerFactor = optimizerFactorMap[nextOptimizerId] ?? 0.8
    const qubitFactor = clamp((nextQubits - 2) / 4, 0, 1)

    const baseAccuracy = clamp(0.36 + encodingFactor * 0.05 + modelFactor * 0.04, 0.38, 0.52)
    const baseLoss = clamp(1.04 - optimizerFactor * 0.11 - encodingFactor * 0.04, 0.82, 1.02)
    const targetAccuracy = clamp(0.66 + encodingFactor * 0.1 + modelFactor * 0.12 + optimizerFactor * 0.06 - qubitFactor * 0.03, 0.74, 0.97)
    const targetLoss = clamp(0.08 + (1 - optimizerFactor) * 0.18 + (1 - modelFactor) * 0.1 + qubitFactor * 0.06, 0.06, 0.28)
    const trainability = Math.round((encodingFactor * 0.32 + modelFactor * 0.4 + optimizerFactor * 0.28) * 100)
    const featureScore = Math.round((encodingFactor * 0.5 + modelFactor * 0.26 + (1 - qubitFactor * 0.25) * 0.24) * 100)

    return {
      encodingFactor,
      modelFactor,
      optimizerFactor,
      baseAccuracy,
      baseLoss,
      targetAccuracy,
      targetLoss,
      trainability,
      featureScore,
    }
  }

  const trainingProfile = getTrainingProfile()
  const isComplete = epoch >= maxEpochs
  const epochRatio = maxEpochs > 0 ? epoch / maxEpochs : 0
  const kernelAlignment = Math.round((0.42 + trainingProfile.encodingFactor * 0.18 + accuracy * 0.24) * 100)
  const hilbertDimension = 2 ** numQubits
  const workflowActiveIndex = workflowSteps.length > 0
    ? Math.min(workflowSteps.length - 1, epoch === 0 ? 0 : Math.floor(epochRatio * workflowSteps.length))
    : -1

  function resetTraining(overrides = {}) {
    const nextProfile = getTrainingProfile(overrides)
    const nextLoss = Number(nextProfile.baseLoss.toFixed(3))
    const nextAccuracy = Number(nextProfile.baseAccuracy.toFixed(3))

    setRunning(false)
    setEpoch(0)
    setLoss(nextLoss)
    setAccuracy(nextAccuracy)
    setLossHistory([nextLoss])
    setAccuracyHistory([nextAccuracy])
  }

  function handlePrimaryAction() {
    if (running) {
      setRunning(false)
      return
    }

    if (isComplete) {
      resetTraining()
    }

    setRunning(true)
  }

  useEffect(() => {
    if (!running || epoch >= maxEpochs) return undefined

    const timer = setTimeout(() => {
      const nextEpoch = Math.min(epoch + 1, maxEpochs)
      const progress = clamp(nextEpoch / maxEpochs, 0, 1)
      const learningRateFactor = clamp(learningRate / 0.18, 0.45, 1.5)
      const nextLoss = clamp(
        loss - (loss - trainingProfile.targetLoss) * (0.14 + trainingProfile.optimizerFactor * 0.06 + learningRateFactor * 0.05),
        trainingProfile.targetLoss,
        1.2,
      )
      const nextAccuracy = clamp(
        accuracy + (trainingProfile.targetAccuracy - accuracy) * (0.1 + trainingProfile.modelFactor * 0.06 + learningRateFactor * 0.04),
        0,
        trainingProfile.targetAccuracy,
      )

      setEpoch(nextEpoch)
      setLoss(Number(nextLoss.toFixed(3)))
      setAccuracy(Number(nextAccuracy.toFixed(3)))
      setLossHistory(previous => [...previous, Number(nextLoss.toFixed(3))])
      setAccuracyHistory(previous => [...previous, Number(nextAccuracy.toFixed(3))])

      if (progress >= 1) {
        setRunning(false)
      }
    }, 320)

    return () => clearTimeout(timer)
  }, [accuracy, epoch, learningRate, loss, maxEpochs, running, trainingProfile])

  const modelStructure = selectedModel?.architecture || selectedModel?.components || selectedModel?.applications || []
  const modelInsights = selectedModel?.research_focus || selectedModel?.strengths || selectedModel?.advantages || []
  const encodingAdvantages = selectedEncoding?.advantages || []
  const encodingLimitations = selectedEncoding?.limitations || []
  const decisionBoundaryAngle = -18 + epochRatio * 32 + (trainingProfile.encodingFactor - 0.8) * 28
  const decisionBoundaryShift = 50 + (accuracy - 0.5) * 30

  const kernelSeedMap = {
    basis_encoding: [
      [1, 0.28, 0.82, 0.32],
      [0.28, 1, 0.34, 0.8],
      [0.82, 0.34, 1, 0.38],
      [0.32, 0.8, 0.38, 1],
    ],
    amplitude_encoding: [
      [1, 0.46, 0.74, 0.42],
      [0.46, 1, 0.5, 0.72],
      [0.74, 0.5, 1, 0.54],
      [0.42, 0.72, 0.54, 1],
    ],
    angle_encoding: [
      [1, 0.38, 0.88, 0.26],
      [0.38, 1, 0.3, 0.86],
      [0.88, 0.3, 1, 0.36],
      [0.26, 0.86, 0.36, 1],
    ],
  }
  const kernelMatrix = (kernelSeedMap[encodingId] || kernelSeedMap.angle_encoding).map((row, rowIndex) =>
    row.map((value, colIndex) => {
      if (rowIndex === colIndex) return 1
      const convergenceBoost = epochRatio * 0.14
      const classBoost = rowIndex % 2 === colIndex % 2 ? convergenceBoost : -convergenceBoost * 0.45
      return clamp(value + classBoost, 0.12, 0.98)
    }),
  )

  return (
    <div className="vqa-lab-shell">
      <div className="section-heading">
        <p className="section-eyebrow">Quantum Learning Workspace</p>
        <h3 className="section-title">Explore encodings, model families, and hybrid training behavior</h3>
        <p className="section-subtitle text-sm md:text-base">
          This lab mirrors the cleaner VQA layout, but focuses on the QML pipeline: classical data encoding, quantum model
          selection, optimizer behavior, and the way training reshapes the learned feature space.
        </p>
      </div>

      <div className="vqa-lab-metrics">
        <MetricCard label="Encoding" value={selectedEncoding?.title || 'Angle Encoding'} tone="quantum" />
        <MetricCard label="Model Family" value={selectedModel?.short_name || selectedModel?.title || 'VQC'} tone="params" />
        <MetricCard label="Optimizer" value={selectedOptimizer?.name || 'Adam'} tone="optimizer" />
        <MetricCard label="Hilbert Space" value={`${hilbertDimension} states`} tone="quantum" />
      </div>

      <div className="vqa-lab-grid">
        <div className="vqa-lab-stack">
          <LabCard icon={Database} eyebrow="Data Encoding" title="Choose How Classical Data Enters the Circuit" tone="quantum">
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">Encoding Strategy</label>
              <select
                value={encodingId}
                className="vqa-lab-select"
                onChange={event => {
                  const nextId = event.target.value
                  setEncodingId(nextId)
                  resetTraining({ encodingId: nextId })
                }}
              >
                {encodingMethods.map(method => (
                  <option key={method.id} value={method.id}>{method.title}</option>
                ))}
              </select>
            </div>

            <p className="vqa-lab-card-copy">{selectedEncoding?.description}</p>

            {selectedEncoding?.equation?.latex && (
              <div className="lesson-formula-card">
                <span className="lesson-formula-label">{selectedEncoding.equation.title || 'Encoding Equation'}</span>
                <MathText value={selectedEncoding.equation.latex} block />
              </div>
            )}

            <div className="qml-split-grid">
              <div className="qml-split-card">
                <span className="qml-split-label">Strengths</span>
                <div className="qml-chip-list">
                  {encodingAdvantages.slice(0, 3).map(item => (
                    <div key={item.id || item.title} className="qml-chip">
                      <strong>{item.title}</strong>
                      <span>{item.description}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="qml-split-card">
                <span className="qml-split-label">Tradeoffs</span>
                <div className="qml-chip-list">
                  {encodingLimitations.slice(0, 3).map(item => (
                    <div key={item.id || item.title} className="qml-chip" data-tone="warning">
                      <strong>{item.title}</strong>
                      <span>{item.description}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </LabCard>

          <LabCard icon={BrainCircuit} eyebrow="Model Family" title="Compare QML Architectures" tone="params">
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">Learning Model</label>
              <select
                value={modelId}
                className="vqa-lab-select"
                onChange={event => {
                  const nextId = event.target.value
                  setModelId(nextId)
                  resetTraining({ modelId: nextId })
                }}
              >
                {modelFamilies.map(model => (
                  <option key={model.id} value={model.id}>{model.title}</option>
                ))}
              </select>
            </div>

            <p className="vqa-lab-card-copy">{selectedModel?.description}</p>

            <div className="qml-chip-list">
              {modelStructure.slice(0, 5).map(item => (
                <div key={item.id || item.title} className="qml-chip" data-tone="accent">
                  <strong>{item.title}</strong>
                </div>
              ))}
            </div>

            <div className="qml-micro-metrics">
              <div className="qml-micro-metric">
                <span className="qml-split-label">Trainability</span>
                <strong>{trainingProfile.trainability}%</strong>
              </div>
              <div className="qml-micro-metric">
                <span className="qml-split-label">Feature Richness</span>
                <strong>{trainingProfile.featureScore}%</strong>
              </div>
            </div>

            {modelInsights.length > 0 && (
              <div className="qml-chip-list">
                {modelInsights.slice(0, 3).map(item => (
                  <div key={item.id || item.title} className="qml-chip">
                    <strong>{item.title}</strong>
                    {item.description && <span>{item.description}</span>}
                  </div>
                ))}
              </div>
            )}
          </LabCard>

          <LabCard icon={Settings2} eyebrow="Optimizer Setup" title="Tune the Hybrid Training Loop" tone="optimizer">
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">Optimizer</label>
              <select
                value={optimizerId}
                className="vqa-lab-select"
                onChange={event => {
                  const nextId = event.target.value
                  setOptimizerId(nextId)
                  resetTraining({ optimizerId: nextId })
                }}
              >
                {optimizers.map(optimizer => (
                  <option key={optimizer.id} value={optimizer.id}>{optimizer.name}</option>
                ))}
              </select>
            </div>

            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">
                Learning Rate <MathText value="\\eta" />: {learningRate.toFixed(2)}
              </label>
              <input
                type="range"
                min="0.02"
                max="0.4"
                step="0.01"
                value={learningRate}
                className="vqa-lab-range"
                onChange={event => {
                  setLearningRate(Number(event.target.value))
                  resetTraining()
                }}
              />
            </div>

            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">Qubits: {numQubits}</label>
              <input
                type="range"
                min="2"
                max="6"
                step="1"
                value={numQubits}
                className="vqa-lab-range"
                onChange={event => {
                  const nextQubits = Number(event.target.value)
                  setNumQubits(nextQubits)
                  resetTraining({ numQubits: nextQubits })
                }}
              />
            </div>

            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">Training Epochs: {maxEpochs}</label>
              <input
                type="range"
                min="12"
                max="40"
                step="4"
                value={maxEpochs}
                className="vqa-lab-range"
                onChange={event => {
                  const nextEpochs = Number(event.target.value)
                  setMaxEpochs(nextEpochs)
                  resetTraining()
                }}
              />
            </div>

            <p className="vqa-lab-card-copy">
              {selectedOptimizer?.description || 'Choose an optimizer that balances noisy gradients, convergence speed, and shot efficiency.'}
            </p>
          </LabCard>
        </div>

        <div className="vqa-lab-stack">
          <LabCard
            icon={Play}
            eyebrow="Training Control"
            title="Monitor the Hybrid Learning Run"
            tone={running ? 'warning' : isComplete ? 'success' : 'default'}
            action={(
              <div className="vqa-lab-actions">
                <button className="vqa-lab-button" type="button" onClick={() => resetTraining()}>
                  <RotateCcw size={14} />
                  Reset
                </button>
                <button
                  className="vqa-lab-button vqa-lab-button-primary"
                  data-running={running ? 'true' : 'false'}
                  type="button"
                  onClick={handlePrimaryAction}
                >
                  {running ? <RotateCcw size={14} /> : <Play size={14} />}
                  {running ? 'Pause Training' : isComplete ? 'Retrain Model' : 'Start Training'}
                </button>
              </div>
            )}
          >
            <div className="vqa-lab-status-grid">
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Epoch</span>
                <strong className="vqa-lab-status-value">{epoch}/{maxEpochs}</strong>
              </div>
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Loss</span>
                <strong className="vqa-lab-status-value font-mono">{loss.toFixed(3)}</strong>
              </div>
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Accuracy</span>
                <strong className="vqa-lab-status-value font-mono">{(accuracy * 100).toFixed(1)}%</strong>
              </div>
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Kernel Alignment</span>
                <strong className="vqa-lab-status-value">{kernelAlignment}%</strong>
              </div>
            </div>

            <p className="vqa-lab-card-copy">
              The classical optimizer updates <MathText value="\\theta" /> after each measurement round, while the encoded
              quantum state determines how separable the learned feature space becomes.
            </p>
          </LabCard>

          <LabCard icon={Activity} eyebrow="Feature Space View" title="Watch the Representation Evolve">
            <div className="qml-surface-grid">
              <div className="qml-boundary-card">
                <span className="qml-split-label">Decision Boundary</span>
                <div
                  className="qml-boundary-stage"
                  style={{
                    background: `radial-gradient(circle at 28% 28%, rgba(56, 189, 248, ${0.18 + accuracy * 0.18}) 0%, rgba(56, 189, 248, 0.02) 42%), radial-gradient(circle at 72% 72%, rgba(248, 113, 113, ${0.16 + epochRatio * 0.18}) 0%, rgba(248, 113, 113, 0.03) 44%), linear-gradient(160deg, rgba(8, 16, 28, 0.98), rgba(12, 22, 40, 0.94))`,
                  }}
                >
                  <div
                    className="qml-boundary-divider"
                    style={{
                      left: `${decisionBoundaryShift}%`,
                      transform: `translateX(-50%) rotate(${decisionBoundaryAngle}deg)`,
                    }}
                  />

                  {[
                    { left: '20%', top: '28%', tone: 'blue' },
                    { left: '28%', top: '40%', tone: 'blue' },
                    { left: '38%', top: '22%', tone: 'blue' },
                    { left: '68%', top: '66%', tone: 'red' },
                    { left: '78%', top: '56%', tone: 'red' },
                    { left: '62%', top: '80%', tone: 'red' },
                  ].map((point, index) => (
                    <span
                      key={`${point.tone}-${index}`}
                      className="qml-boundary-point"
                      data-tone={point.tone}
                      style={{ left: point.left, top: point.top }}
                    />
                  ))}
                </div>
              </div>

              <div className="qml-boundary-card">
                <span className="qml-split-label">Quantum Kernel Matrix</span>
                <div className="qml-kernel-grid">
                  {kernelMatrix.flatMap((row, rowIndex) =>
                    row.map((value, colIndex) => (
                      <div
                        key={`${rowIndex}-${colIndex}`}
                        className="qml-kernel-cell"
                        style={{
                          opacity: 0.32 + value * 0.68,
                          background: rowIndex === colIndex
                            ? 'linear-gradient(180deg, rgba(56, 189, 248, 0.92), rgba(96, 165, 250, 0.68))'
                            : rowIndex % 2 === colIndex % 2
                              ? 'linear-gradient(180deg, rgba(56, 189, 248, 0.72), rgba(167, 139, 250, 0.45))'
                              : 'linear-gradient(180deg, rgba(148, 184, 216, 0.42), rgba(74, 110, 142, 0.22))',
                        }}
                      >
                        {value.toFixed(2)}
                      </div>
                    )),
                  )}
                </div>
              </div>
            </div>
          </LabCard>

          <LabCard icon={Activity} eyebrow="Optimization Trace" title="Loss and Accuracy Over Time">
            <QMLTraceChart lossHistory={lossHistory} accuracyHistory={accuracyHistory} running={running} />
          </LabCard>

          <LabCard icon={BrainCircuit} eyebrow="Hybrid Workflow" title="Map the Lesson Theory to the Training Loop">
            <div className="qml-pipeline-grid">
              {workflowSteps.map((step, index) => (
                <div
                  key={step.id || step.title || index}
                  className={`qml-pipeline-step${index <= workflowActiveIndex ? ' is-active' : ''}`}
                >
                  <div className="qml-pipeline-step-number">{step.step_number ?? step.step ?? index + 1}</div>
                  <div className="qml-pipeline-step-copy">
                    <strong>{step.title}</strong>
                    <span>{step.description}</span>
                  </div>
                </div>
              ))}
            </div>
          </LabCard>
        </div>
      </div>
    </div>
  )
}
