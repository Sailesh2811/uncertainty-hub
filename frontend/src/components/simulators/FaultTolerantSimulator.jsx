import { useMemo, useState } from 'react'
import {
  Activity,
  BugPlay,
  Gauge,
  LocateFixed,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Zap,
} from 'lucide-react'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'

const thresholdByCode = {
  surface: 1,
  color: 0.45,
  repetition: 0.28,
}

const codeLabels = {
  surface: 'Surface code',
  color: 'Color code',
  repetition: 'Repetition code',
}

const workflowSteps = [
  { label: 'Encode', detail: 'Spread one logical qubit across a patch' },
  { label: 'Detect', detail: 'Measure stabilizers to collect syndromes' },
  { label: 'Decode', detail: 'Infer the most likely physical faults' },
  { label: 'Recover', detail: 'Suppress errors before they become logical' },
]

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

function makePatch(distance) {
  const center = (distance - 1) / 2
  return Array.from({ length: distance * distance }, (_, index) => {
    const row = Math.floor(index / distance)
    const col = index % distance
    const parity = (row + col) % 2 === 0 ? 'x' : 'z'
    const edge = row === 0 || col === 0 || row === distance - 1 || col === distance - 1
    const logicalPath = Math.abs(col - center) < 0.5

    return {
      id: `${row}-${col}`,
      row,
      col,
      parity,
      edge,
      logicalPath,
      error: false,
      corrected: false,
      syndrome: false,
      residual: false,
    }
  })
}

function estimateLogicalRate(errorRate, distance, threshold, cycleCount) {
  if (errorRate <= 0) return 0
  const normalized = errorRate / threshold
  const exponent = (distance + 1) / 2
  const cyclePenalty = 1 + cycleCount * 0.08
  return Math.min(99, Math.max(0.0001, 10 * Math.pow(normalized, exponent) * cyclePenalty))
}

function formatPercent(value) {
  if (value < 0.01) return '<0.01%'
  if (value < 1) return `${value.toFixed(2)}%`
  return `${value.toFixed(1)}%`
}

export default function FaultTolerantSimulator({ lesson }) {
  const [codeFamily, setCodeFamily] = useState('surface')
  const [distance, setDistance] = useState(5)
  const [noiseLevel, setNoiseLevel] = useState(0.8)
  const [cycleCount, setCycleCount] = useState(0)
  const [stage, setStage] = useState('encoded')
  const [patch, setPatch] = useState(() => makePatch(5))

  const threshold = thresholdByCode[codeFamily]
  const errorCount = patch.filter(cell => cell.error).length
  const correctedCount = patch.filter(cell => cell.corrected).length
  const syndromeCount = patch.filter(cell => cell.syndrome).length
  const residualCount = patch.filter(cell => cell.residual).length
  const correctionCapacity = Math.floor((distance - 1) / 2)
  const physicalQubits = distance * distance + (distance - 1) * (distance - 1)
  const logicalRate = estimateLogicalRate(noiseLevel, distance, threshold, cycleCount)
  const belowThreshold = noiseLevel < threshold

  const contentHints = useMemo(() => {
    const firstCode = lesson?.quantum_error_correction?.common_codes?.find(code =>
      String(code.id).includes(codeFamily),
    )
    const workflowTitle = lesson?.workflow?.title || 'Fault-tolerant protection loop'
    return {
      codeTitle: firstCode?.title || codeLabels[codeFamily],
      codeDetail: firstCode?.description || 'This patch represents an encoded logical qubit protected by repeated syndrome extraction.',
      workflowTitle,
    }
  }, [codeFamily, lesson])

  const resetPatch = (nextDistance = distance) => {
    setPatch(makePatch(nextDistance))
    setCycleCount(0)
    setStage('encoded')
  }

  const changeDistance = (nextDistance) => {
    setDistance(nextDistance)
    resetPatch(nextDistance)
  }

  const injectErrors = () => {
    setPatch(current =>
      current.map(cell => {
        const error = Math.random() < noiseLevel / 100
        return {
          ...cell,
          error,
          corrected: false,
          residual: false,
          syndrome: error || (Math.random() < noiseLevel / 220 && !cell.edge),
        }
      }),
    )
    setStage('noise')
  }

  const runDecoder = () => {
    const activeErrors = patch.filter(cell => cell.error)
    const canCorrect = activeErrors.length <= correctionCapacity
    setPatch(current =>
      current.map(cell => {
        if (!cell.error) return { ...cell, syndrome: false, corrected: false, residual: false }
        return canCorrect
          ? { ...cell, error: false, corrected: true, syndrome: false, residual: false }
          : { ...cell, error: true, corrected: false, syndrome: true, residual: true }
      }),
    )
    setCycleCount(count => count + 1)
    setStage(canCorrect ? 'recovered' : 'logical-risk')
  }

  const toggleCell = (cellId) => {
    setPatch(current =>
      current.map(cell => {
        if (cell.id !== cellId) return cell
        const error = !cell.error
        return {
          ...cell,
          error,
          corrected: false,
          residual: false,
          syndrome: error,
        }
      }),
    )
    setStage('manual')
  }

  const statusTone = stage === 'logical-risk'
    ? 'danger'
    : errorCount > 0
      ? 'warning'
      : correctedCount > 0
        ? 'success'
        : 'default'

  const statusLabel = stage === 'logical-risk'
    ? 'Decoder overloaded'
    : errorCount > 0
      ? `${errorCount} active fault${errorCount === 1 ? '' : 's'}`
      : correctedCount > 0
        ? 'Patch recovered'
        : 'Logical qubit encoded'

  return (
    <div className="vqa-lab-shell">
      <div className="section-heading">
        <p className="section-eyebrow">Interactive FTQC Research Lab</p>
        <h3 className="section-title">Stress-test a protected logical qubit</h3>
        <p className="section-subtitle text-sm md:text-base">
          Tune the physical error rate and code distance, inject noise into the patch, then run a simplified decoder to
          see when errors are corrected and when the logical state is at risk.
        </p>
      </div>

      <div className="vqa-lab-metrics">
        <MetricCard label="Code" value={codeLabels[codeFamily]} tone="quantum" />
        <MetricCard label="Distance" value={`d=${distance}`} tone="params" />
        <MetricCard label="Physical Qubits" value={physicalQubits} tone="optimizer" />
        <MetricCard label="Logical Error Est." value={formatPercent(logicalRate)} tone={belowThreshold ? 'success' : 'warning'} />
      </div>

      <div className="vqa-process-rail" role="group" aria-label="FTQC workflow">
        {workflowSteps.map((step, index) => (
          <div
            key={step.label}
            className={`vqa-process-step${cycleCount > 0 || index === 0 ? ' is-active' : ''}`}
          >
            <span className="vqa-process-index">{index + 1}</span>
            <span className="vqa-process-copy">
              <strong>{step.label}</strong>
              <span>{step.detail}</span>
            </span>
          </div>
        ))}
      </div>

      <div className="vqa-lab-grid">
        <div className="vqa-lab-stack">
          <LabCard icon={SlidersHorizontal} eyebrow="Step 1 - Architecture" title="Protection Settings" tone="quantum">
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label" htmlFor="ftqc-code-family">Quantum error correction code</label>
              <select
                id="ftqc-code-family"
                value={codeFamily}
                onChange={event => {
                  setCodeFamily(event.target.value)
                  resetPatch()
                }}
                className="vqa-lab-select"
              >
                <option value="surface">Surface code</option>
                <option value="color">Color code</option>
                <option value="repetition">Repetition code</option>
              </select>
            </div>

            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">Code distance: {distance}</label>
              <input
                type="range"
                min="3"
                max="9"
                step="2"
                value={distance}
                onChange={event => changeDistance(Number(event.target.value))}
                aria-label="Code distance"
                aria-valuetext={`distance ${distance}`}
                className="vqa-lab-range"
              />
            </div>

            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">Physical error rate: {noiseLevel.toFixed(2)}%</label>
              <input
                type="range"
                min="0"
                max="2.5"
                step="0.05"
                value={noiseLevel}
                onChange={event => setNoiseLevel(Number(event.target.value))}
                aria-label="Physical error rate"
                aria-valuetext={`${noiseLevel.toFixed(2)} percent`}
                className="vqa-lab-range"
              />
            </div>
          </LabCard>

          <LabCard icon={Gauge} eyebrow="Step 2 - Threshold" title="Scaling Readout" tone={belowThreshold ? 'success' : 'warning'}>
            <div className="vqa-lab-status-grid">
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Threshold</span>
                <strong className="vqa-lab-status-value">{threshold.toFixed(2)}%</strong>
              </div>
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Capacity</span>
                <strong className="vqa-lab-status-value">{correctionCapacity} faults</strong>
              </div>
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Cycles</span>
                <strong className="vqa-lab-status-value">{cycleCount}</strong>
              </div>
            </div>
            <div className="ftqc-threshold-meter" data-state={belowThreshold ? 'safe' : 'risk'}>
              <span style={{ width: `${Math.min(100, (noiseLevel / 2.5) * 100)}%` }} />
            </div>
            <p className="vqa-lab-card-copy">
              Below threshold, larger distance suppresses logical error. Above threshold, extra physical qubits cannot
              rescue the computation reliably.
            </p>
          </LabCard>

          <LabCard icon={Activity} eyebrow="Content Link" title={contentHints.codeTitle}>
            <p className="vqa-lab-card-copy">{contentHints.codeDetail}</p>
            <div className="qml-chip-list">
              <div className="qml-chip" data-tone="accent">
                <strong>{contentHints.workflowTitle}</strong>
                <span>Noise, syndrome extraction, decoder analysis, recovery, and protected logical gates repeat continuously.</span>
              </div>
            </div>
          </LabCard>
        </div>

        <div className="vqa-lab-stack">
          <LabCard
            icon={ShieldCheck}
            eyebrow="Step 3 - Syndrome Patch"
            title="Surface-Code-Inspired Patch"
            tone={statusTone}
            action={(
              <div className="vqa-lab-actions">
                <button onClick={() => resetPatch()} className="vqa-lab-button" type="button">
                  <RotateCcw size={14} aria-hidden="true" />
                  Reset
                </button>
                <button onClick={injectErrors} className="vqa-lab-button" type="button">
                  <BugPlay size={14} aria-hidden="true" />
                  Inject Noise
                </button>
                <button
                  onClick={runDecoder}
                  disabled={errorCount === 0}
                  className="vqa-lab-button vqa-lab-button-primary"
                  type="button"
                >
                  <LocateFixed size={14} aria-hidden="true" />
                  Run Decoder
                </button>
              </div>
            )}
          >
            <p className="vqa-lab-card-copy" style={{ marginTop: 0 }}>
              Try: press Inject Noise, then Run Decoder; or click {correctionCapacity + 1} qubits by hand to give the decoder one fault more than it can correct.
            </p>
            <SettledReadout
              text={`${statusLabel}. ${syndromeCount} ${syndromeCount === 1 ? 'syndrome' : 'syndromes'}, ${residualCount} residual. Logical error estimate ${formatPercent(logicalRate)} at distance ${distance}, ${belowThreshold ? 'below' : 'above'} threshold.`}
            />
            <div className="vqa-lab-status-grid">
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Patch State</span>
                <strong className="vqa-lab-status-value">{statusLabel}</strong>
              </div>
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Syndromes</span>
                <strong className="vqa-lab-status-value">{syndromeCount}</strong>
              </div>
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Residual</span>
                <strong className="vqa-lab-status-value">{residualCount}</strong>
              </div>
            </div>

            <div
              className="ftqc-patch"
              style={{ '--ftqc-distance': distance }}
              role="group"
              aria-label="Code patch: click a qubit to toggle an error on it"
            >
              {patch.map(cell => (
                <button
                  key={cell.id}
                  type="button"
                  className="ftqc-cell"
                  data-parity={cell.parity}
                  data-error={cell.error}
                  data-corrected={cell.corrected}
                  data-syndrome={cell.syndrome}
                  data-residual={cell.residual}
                  data-logical={cell.logicalPath}
                  onClick={() => toggleCell(cell.id)}
                  aria-pressed={cell.error}
                  aria-label={`Qubit row ${cell.row + 1}, column ${cell.col + 1}, ${cell.parity.toUpperCase()} stabilizer${cell.residual ? ', uncorrected fault' : cell.error ? ', error' : cell.corrected ? ', recovered' : ''}`}
                  title={`q(${cell.row},${cell.col})`}
                >
                  {cell.residual ? 'L!' : cell.error ? 'E' : cell.corrected ? 'R' : cell.parity.toUpperCase()}
                </button>
              ))}
            </div>

            <div className="ftqc-legend">
              <span><i data-tone="x" /> X stabilizer</span>
              <span><i data-tone="z" /> Z stabilizer</span>
              <span><i data-tone="error" /> Error</span>
              <span><i data-tone="recovered" /> Recovered</span>
            </div>
          </LabCard>

          <LabCard icon={Zap} eyebrow="Step 4 - Reliability" title="Logical Protection Trace" tone={belowThreshold ? 'success' : 'warning'}>
            <div className="ftqc-reliability-chart">
              {[3, 5, 7, 9].map(distanceValue => {
                const rate = estimateLogicalRate(noiseLevel, distanceValue, threshold, cycleCount)
                const height = Math.max(6, Math.min(100, rate * 2.5))
                return (
                  <div key={distanceValue} className="ftqc-bar-column">
                    <div className="ftqc-bar-track">
                      <span style={{ height: `${height}%` }} data-active={distanceValue === distance} />
                    </div>
                    <strong>d={distanceValue}</strong>
                    <small>{formatPercent(rate)}</small>
                  </div>
                )
              })}
            </div>
            <p className="vqa-lab-card-copy">
              The estimate is intentionally simplified, but it captures the main threshold idea: code distance only
              becomes powerful when the physical error rate is low enough.
            </p>
          </LabCard>
        </div>
      </div>
    </div>
  )
}
