import { useEffect, useMemo, useRef, useState } from 'react'
import { Activity, BrainCircuit, Database, Play, RotateCcw, Settings2, Shuffle } from 'lucide-react'
import MathText from '../MathText'
import { fourierMagnitudes, paramCount, randomWeights, reuploadExpZ } from './qml/fourier'
import { classicalKernel, classSeparation, gramMatrix, kernelAlignment, quantumKernel, toyDataset } from './qml/kernel'
import { trainingStep, classifierAccuracy } from './qml/classifier'
import SpectrumChart from './qml/SpectrumChart'
import PredictionCurve from './qml/PredictionCurve'
import KernelHeatmap from './qml/KernelHeatmap'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import GuidedExperiments from './GuidedExperiments.jsx'

// Every number in this lab is computed against this project's own
// client-side statevector engine (qml/fourier.js, qml/kernel.js,
// qml/classifier.js), the same one every other lesson lab and the chapter's
// own figures use. Nothing here is a scripted animation: the spectrum, the
// kernel matrices, and the training curve all come from running real
// one- and two-qubit circuits.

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

const CURVE_SAMPLES = 48
const DEFAULT_LAYERS = 2
const DEFAULT_GAMMA = 1
const DEFAULT_RATE = 0.4
const DEFAULT_EPOCHS = 60
const { xs: DATASET_XS, labels: DATASET_LABELS } = toyDataset()
const CLASS_SIZE = DATASET_XS.length / 2

function curveOf(weights, layers) {
  return Array.from({ length: CURVE_SAMPLES }, (_, k) => {
    const x = (2 * Math.PI * k) / (CURVE_SAMPLES - 1)
    return { x, z: reuploadExpZ(x, weights, layers) }
  })
}

export default function QMLSimulator({ lesson }) {
  // ── Part 1: data re-uploading, the raw encoding with no training ──
  const [layers, setLayers] = useState(DEFAULT_LAYERS)
  const [previewWeights, setPreviewWeights] = useState(() => randomWeights(DEFAULT_LAYERS))

  useEffect(() => {
    setPreviewWeights(randomWeights(layers))
  }, [layers])

  const spectrum = useMemo(
    () => fourierMagnitudes(previewWeights, layers, Math.min(layers + 3, 8)),
    [previewWeights, layers],
  )
  const previewCurve = useMemo(() => curveOf(previewWeights, layers), [previewWeights, layers])

  // ── Part 2: an actual quantum kernel against a classical one ──
  const [gamma, setGamma] = useState(DEFAULT_GAMMA)

  const gram = useMemo(() => {
    const quantum = gramMatrix((a, b) => quantumKernel(a, b), DATASET_XS)
    const classical = gramMatrix((a, b) => classicalKernel(a, b, gamma), DATASET_XS)
    return {
      quantum,
      classical,
      quantumSeparation: classSeparation(quantum, DATASET_LABELS),
      classicalSeparation: classSeparation(classical, DATASET_LABELS),
      quantumAlignment: kernelAlignment(quantum, DATASET_LABELS),
      classicalAlignment: kernelAlignment(classical, DATASET_LABELS),
    }
  }, [gamma])

  // ── Part 3: train a real variational classifier on the toy dataset ──
  const [learningRate, setLearningRate] = useState(DEFAULT_RATE)
  const [maxEpochs, setMaxEpochs] = useState(DEFAULT_EPOCHS)
  const [trainWeights, setTrainWeights] = useState(() => randomWeights(DEFAULT_LAYERS))
  const [epoch, setEpoch] = useState(0)
  const [lossHistory, setLossHistory] = useState([])
  const [accuracyHistory, setAccuracyHistory] = useState([])
  const [running, setRunning] = useState(false)
  const runningRef = useRef(false)

  const resetTraining = (nextLayers = layers) => {
    runningRef.current = false
    setRunning(false)
    setEpoch(0)
    setLossHistory([])
    setAccuracyHistory([])
    setTrainWeights(randomWeights(nextLayers))
  }

  useEffect(() => {
    resetTraining(layers)
    // Re-uploading depth changes the classifier's own parameter count, so a
    // change here has to restart training rather than resize weights mid-run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layers])

  useEffect(() => {
    if (!running) return undefined

    const timer = setTimeout(() => {
      const { newWeights, loss, accuracy } = trainingStep(trainWeights, layers, DATASET_XS, DATASET_LABELS, learningRate)
      const nextEpoch = epoch + 1
      setTrainWeights(newWeights)
      setEpoch(nextEpoch)
      setLossHistory((prev) => [...prev, loss])
      setAccuracyHistory((prev) => [...prev, accuracy])
      if (nextEpoch >= maxEpochs) {
        runningRef.current = false
        setRunning(false)
      }
    }, 60)

    return () => clearTimeout(timer)
  }, [running, trainWeights, layers, learningRate, epoch, maxEpochs])

  const toggleTraining = () => {
    if (running) {
      runningRef.current = false
      setRunning(false)
      return
    }
    if (epoch >= maxEpochs) resetTraining(layers)
    runningRef.current = true
    setRunning(true)
  }

  const trainedCurve = useMemo(() => curveOf(trainWeights, layers), [trainWeights, layers])
  const currentAccuracy = epoch > 0 ? accuracyHistory[accuracyHistory.length - 1] : classifierAccuracy(trainWeights, layers, DATASET_XS, DATASET_LABELS)
  const currentLoss = lossHistory[lossHistory.length - 1]

  return (
    <div className="vqa-lab-shell">
      <div className="section-heading">
        <p className="section-eyebrow">Interactive QML Research Lab</p>
        <h3 className="section-title">Encode, kernel, train: the same loop, computed live</h3>
        <p className="section-subtitle text-sm md:text-base">
          Every chart below is computed on this project&apos;s own statevector engine, not
          scripted. Change how many times the input is re-uploaded and watch both the
          spectrum and the trained classifier respond to the same number.
        </p>
      </div>

      <GuidedExperiments experiments={lesson?.guided_experiments} />

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
          Try: set L to 1, press Train, then set L to 4 and train again; compare the accuracy.
        </p>
        <button
          type="button"
          className="btn-secondary btn-sm"
          onClick={() => {
            setGamma(DEFAULT_GAMMA)
            setLearningRate(DEFAULT_RATE)
            setMaxEpochs(DEFAULT_EPOCHS)
            if (layers === DEFAULT_LAYERS) resetTraining(DEFAULT_LAYERS)
            else setLayers(DEFAULT_LAYERS)
          }}
          disabled={running}
        >
          Reset
        </button>
      </div>

      <div className="vqa-lab-metrics">
        <MetricCard label="Re-upload layers" value={layers} tone="quantum" />
        <MetricCard label="Trainable angles" value={paramCount(layers)} tone="params" />
        <MetricCard label="Dataset size" value={`${DATASET_XS.length} points`} tone="optimizer" />
        <MetricCard label="Reachable frequency" value={`≤ ${layers}`} tone="quantum" />
      </div>

      <div className="vqa-lab-grid">
        <div className="vqa-lab-stack">
          <LabCard
            icon={Database}
            eyebrow="Step 1 - Encoding"
            title="How Many Times the Input Is Re-uploaded"
            tone="quantum"
            action={(
              <button onClick={() => setPreviewWeights(randomWeights(layers))} className="vqa-lab-button" type="button">
                <Shuffle size={14} />
                Randomize
              </button>
            )}
          >
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">Re-upload layers (L): {layers}</label>
              <input
                type="range"
                min="1"
                max="6"
                value={layers}
                onChange={(event) => setLayers(Number(event.target.value))}
                aria-label="Re-upload layers L"
                aria-valuetext={`${layers} ${layers === 1 ? 'layer' : 'layers'}`}
                className="vqa-lab-range"
              />
            </div>
            <p className="vqa-lab-card-copy">
              This circuit encodes x as RY(x), L times, with two trainable rotations between
              each encoding. No training has run yet here: these trainable angles are just
              randomized, so what you are seeing is the ceiling L sets, not a fit.
            </p>
            <SpectrumChart magnitudes={spectrum} layers={layers} />
            <PredictionCurve
              title="Raw output, untrained"
              curve={previewCurve}
              valueLabel={`${layers} layer${layers === 1 ? '' : 's'}`}
            />
          </LabCard>

          <LabCard icon={BrainCircuit} eyebrow="Step 2 - Kernels" title="An Actual Quantum Kernel, Against a Classical One" tone="params">
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">Classical RBF width (γ): {gamma.toFixed(2)}</label>
              <input
                type="range"
                min="0.1"
                max="3"
                step="0.1"
                value={gamma}
                onChange={(event) => setGamma(Number(event.target.value))}
                aria-label="Classical RBF width gamma"
                aria-valuetext={`gamma ${gamma.toFixed(2)}`}
                className="vqa-lab-range"
              />
            </div>
            <p className="vqa-lab-card-copy">
              Both matrices below are built the same way: encode every pair of the sixteen
              toy points, measure the overlap. Nothing here is estimated or interpolated.
            </p>
            <div className="qml-surface-grid">
              <KernelHeatmap
                title="Quantum feature map"
                matrix={gram.quantum}
                classSize={CLASS_SIZE}
                stat={gram.quantumSeparation}
              />
              <KernelHeatmap
                title="Classical RBF kernel"
                matrix={gram.classical}
                classSize={CLASS_SIZE}
                stat={gram.classicalSeparation}
              />
            </div>
            <dl className="vqa-lab-status-grid">
              <div className="vqa-lab-status-tile">
                <dt className="vqa-lab-status-label">Quantum alignment</dt>
                <dd className="vqa-lab-status-value" style={{ margin: 0 }}>{gram.quantumAlignment.toFixed(3)}</dd>
              </div>
              <div className="vqa-lab-status-tile">
                <dt className="vqa-lab-status-label">Classical alignment</dt>
                <dd className="vqa-lab-status-value" style={{ margin: 0 }}>{gram.classicalAlignment.toFixed(3)}</dd>
              </div>
            </dl>
            <SettledReadout
              text={`gamma ${gamma.toFixed(2)}: quantum alignment ${gram.quantumAlignment.toFixed(3)}, classical alignment ${gram.classicalAlignment.toFixed(3)}.`}
            />
            <p className="vqa-lab-card-copy">
              {gram.classicalAlignment > gram.quantumAlignment
                ? 'On this ordinary dataset, the classical kernel currently aligns with the labels at least as well as the quantum one. That is the honest result this chapter\'s own figure reports too.'
                : 'The quantum kernel currently aligns with the labels better than the classical one at this γ. Try a few different γ values: a classical kernel tuned well enough usually closes most of the gap on a dataset with no adversarial structure.'}
            </p>
          </LabCard>
        </div>

        <div className="vqa-lab-stack">
          <LabCard
            icon={Play}
            eyebrow="Step 3 - Training"
            title="Train a Real Variational Classifier"
            tone={running ? 'warning' : epoch >= maxEpochs && epoch > 0 ? 'success' : 'default'}
            action={(
              <div className="vqa-lab-actions">
                {epoch > 0 && !running && (
                  <button onClick={() => resetTraining(layers)} className="vqa-lab-button" type="button">
                    <RotateCcw size={14} />
                    Reset
                  </button>
                )}
                <button
                  onClick={toggleTraining}
                  className="vqa-lab-button vqa-lab-button-primary"
                  data-running={running ? 'true' : 'false'}
                  type="button"
                >
                  {running ? <RotateCcw size={14} /> : <Play size={14} />}
                  {running ? 'Stop' : epoch >= maxEpochs && epoch > 0 ? 'Retrain' : 'Train'}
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
                <strong className="vqa-lab-status-value font-mono">{currentLoss !== undefined ? currentLoss.toFixed(4) : '·'}</strong>
              </div>
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Accuracy</span>
                <strong className="vqa-lab-status-value font-mono">{(currentAccuracy * 100).toFixed(1)}%</strong>
              </div>
            </div>
            {/* Training ticks every 60 ms, faster than the readout settles, so
                this speaks once when a run stops or finishes, not per epoch. */}
            <SettledReadout
              text={running ? '' : epoch === 0 ? `${layers} ${layers === 1 ? 'layer' : 'layers'}, untrained.` : `Epoch ${epoch} of ${maxEpochs}: loss ${currentLoss !== undefined ? currentLoss.toFixed(4) : 'none'}, accuracy ${(currentAccuracy * 100).toFixed(1)} percent.`}
            />
            <p className="vqa-lab-card-copy">
              This classifier is the same re-uploading circuit from Step 1, now trained by
              gradient descent to read out <MathText value="\text{sign}(\langle Z\rangle(x))" /> matching each
              toy point&apos;s label. It shares the layer count above: raise it and the classifier
              gets a wider spectrum to fit with, at the trainability cost the chapter&apos;s own
              plateau figure measures.
            </p>
          </LabCard>

          <LabCard icon={Settings2} eyebrow="Step 4 - Optimizer" title="Training Configuration" tone="optimizer">
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">
                Learning rate <MathText value="\eta" />: {learningRate.toFixed(2)}
              </label>
              <input
                type="range"
                min="0.05"
                max="1"
                step="0.05"
                value={learningRate}
                onChange={(event) => setLearningRate(Number(event.target.value))}
                aria-label="Learning rate eta"
                aria-valuetext={`eta ${learningRate.toFixed(2)}`}
                className="vqa-lab-range"
                disabled={running}
              />
            </div>
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">Training epochs: {maxEpochs}</label>
              <input
                type="range"
                min="20"
                max="150"
                step="10"
                value={maxEpochs}
                onChange={(event) => setMaxEpochs(Number(event.target.value))}
                aria-label="Training epochs"
                aria-valuetext={`${maxEpochs} epochs`}
                className="vqa-lab-range"
                disabled={running}
              />
            </div>
            <p className="vqa-lab-card-copy">
              Each epoch spends {paramCount(layers) + 1} circuit evaluations: one for the
              current loss, one per trainable angle to estimate its gradient by finite
              difference, the same shape VQASimulator&apos;s optimizer uses.
            </p>
          </LabCard>

          <LabCard icon={Activity} eyebrow="Step 5 - Convergence" title="Loss and Accuracy Over Training">
            {lossHistory.length === 0 ? (
              <div className="vqa-lab-empty">Train the classifier to plot its loss and accuracy per epoch.</div>
            ) : (
              <div className="vqa-chart-shell">
                <div className="vqa-chart-header">
                  <span className="vqa-chart-label">Loss (grey) and accuracy (blue)</span>
                  <span className="vqa-chart-value" data-running={running ? 'true' : 'false'}>
                    {(accuracyHistory[accuracyHistory.length - 1] * 100).toFixed(1)}% accurate
                  </span>
                </div>
                <div className="vqa-chart-frame">
                  <svg viewBox="0 0 420 180" className="w-full h-auto" role="img" aria-label="Loss and accuracy against training epoch">
                    {(() => {
                      const width = 420
                      const height = 180
                      const padding = 24
                      const rangeX = Math.max(lossHistory.length - 1, 1)
                      const getX = (i) => padding + (i / rangeX) * (width - 2 * padding)
                      const getYLoss = (v) => height - padding - Math.min(v, 1.2) / 1.2 * (height - 2 * padding)
                      const getYAcc = (v) => height - padding - v * (height - 2 * padding)
                      const lossPath = lossHistory.map((v, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getYLoss(v).toFixed(1)}`).join(' ')
                      const accPath = accuracyHistory.map((v, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getYAcc(v).toFixed(1)}`).join(' ')
                      return (
                        <>
                          <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="var(--rule)" strokeWidth="1" />
                          <path d={lossPath} fill="none" stroke="var(--text-secondary)" strokeWidth="2.4" strokeLinecap="round" />
                          <path d={accPath} fill="none" stroke="var(--accent-strong)" strokeWidth="2.4" strokeLinecap="round" />
                        </>
                      )
                    })()}
                  </svg>
                </div>
              </div>
            )}
          </LabCard>

          <LabCard icon={Activity} eyebrow="Step 6 - Fit" title="What the Trained Classifier Actually Predicts">
            <p className="vqa-lab-card-copy">
              The curve is the trained circuit&apos;s <MathText value="\langle Z\rangle(x)" /> across one full
              period. A point above the dashed line is predicted class A; below it, class B.
              Dots are the sixteen training points at their true label.
            </p>
            <PredictionCurve
              title="Trained output vs. true labels"
              curve={trainedCurve}
              points={DATASET_XS}
              labels={DATASET_LABELS}
              valueLabel={`${(currentAccuracy * 100).toFixed(0)}% correct`}
            />
          </LabCard>
        </div>
      </div>
    </div>
  )
}
