import { useState } from 'react'
import { Activity, GitCommit, RotateCcw, Settings2, ShieldCheck, SlidersHorizontal, Zap } from 'lucide-react'
import MathText from '../MathText'
import { braidGate, nameOf } from '../chapters/figures/topological.js'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'
import GuidedExperiments from './GuidedExperiments.jsx'

const MAX_SEQUENCE_LENGTH = 8

const DEFAULT_PLATFORMS = [
  {
    id: 'nanowires',
    title: 'Semiconductor-Superconductor Nanowires',
    description: 'Hybrid nanowire devices are one of the most actively studied platforms.',
    protection: 0.8,
    readiness: 'Leading candidate',
    temperature: 'mK regime',
  },
  {
    id: 'magnetic_atom_chains',
    title: 'Magnetic Atom Chains',
    description: 'Atomic-scale chains deposited on superconducting materials.',
    protection: 0.74,
    readiness: 'Exploratory',
    temperature: 'ultra-cold surfaces',
  },
  {
    id: 'hybrid_superconducting_devices',
    title: 'Hybrid Quantum Devices',
    description: 'Engineered condensed matter systems designed for Majorana detection.',
    protection: 0.77,
    readiness: 'Platform engineering',
    temperature: 'dilution fridge',
  },
]

/**
 * The material candidates, the phases and the open directions used to be read
 * off the lesson JSON. That JSON was trimmed when this lesson became a
 * hand-built chapter, so they live here instead: an empty list renders as an
 * empty panel, which looks like a bug and reads like nothing.
 */
const DEFAULT_PHASES = [
  {
    id: 'p_wave',
    title: 'One-dimensional p-wave superconductor',
    description: 'The Kitaev chain the chapter diagonalizes. Leaves one unpaired Majorana mode at each end.',
  },
  {
    id: 'fqhe',
    title: 'Fractional quantum Hall, nu = 5/2',
    description: 'The long-standing candidate for Ising anyons in a bulk material. Not established.',
  },
  {
    id: 'fqhe_12_5',
    title: 'Fractional quantum Hall, nu = 12/5',
    description: 'The usual candidate for Fibonacci anyons, whose braiding alone would be universal.',
  },
]

const DEFAULT_RESEARCH_DIRECTIONS = [
  {
    title: 'Telling a real zero mode from a lookalike',
    description: 'Several reported signatures turned out to have ordinary explanations, and one 2018 claim was retracted in 2021.',
  },
  {
    title: 'Raising the gap',
    description: 'The thermal floor is set by the gap and the temperature, and no amount of extra wire length gets below it.',
  },
  {
    title: 'Supplying the missing gate',
    description: 'Braiding Ising anyons reaches 24 gates and stops, so magic state distillation is still needed.',
  },
]

const ANYON_NOTES = {
  non_abelian: [
    'Exchanging two of them applies a matrix to the fusion space, so the order of the braid changes the result.',
    'Four of them share exactly two states, which is one qubit that no single anyon holds any part of.',
    'Ising braiding reaches exactly 24 gates on that qubit. Fibonacci braiding reaches all of them.',
  ],
  abelian: [
    'Exchanging two of them only multiplies the state by a phase, and phases commute.',
    'A set of commuting operations cannot depend on the order of the braid, so it cannot compute.',
    'The fractional quantum Hall states seen most clearly in experiment are of this kind.',
  ],
}

const EXCHANGE_OPERATIONS = [
  { id: 'sigma1', label: 'sigma1', pair: [0, 1], detail: 'Exchange slots 1 and 2' },
  { id: 'sigma2', label: 'sigma2', pair: [1, 2], detail: 'Exchange slots 2 and 3' },
  { id: 'sigma3', label: 'sigma3', pair: [2, 3], detail: 'Exchange slots 3 and 4' },
]

const PRESET_BRAIDS = [
  { id: 'phase_probe', title: 'Phase Probe', steps: ['sigma1', 'sigma1'] },
  { id: 'exchange_pair', title: 'Exchange Pair', steps: ['sigma1', 'sigma2'] },
  { id: 'non_commuting_arc', title: 'Non-Commuting Arc', steps: ['sigma2', 'sigma1', 'sigma2'] },
  { id: 'long_braid', title: 'Long Braid', steps: ['sigma1', 'sigma2', 'sigma3', 'sigma2'] },
]

// Four strands, four chart series. Tokens rather than hexes so each strand
// keeps its contrast in dark mode; the legend below names them A1 to A4, so
// the colour is never the only way to tell them apart. --viz-2 is skipped:
// it is the cyan family, which means "measured" on this site.
const ANYON_COLORS = [
  'var(--viz-1)',
  'var(--viz-4)',
  'var(--viz-5)',
  'var(--viz-6)',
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

function LabCard({ icon: Icon, eyebrow, title, tone = 'default', action, children }) {
  return (
    <section className="vqa-lab-card" data-tone={tone}>
      <div className="vqa-lab-card-header">
        <div className="vqa-lab-card-heading">
          <div className="vqa-lab-card-icon">
            <Icon size={18} aria-hidden="true" />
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

function buildSnapshots(sequence) {
  const initialOrder = [0, 1, 2, 3]
  const snapshots = [initialOrder]
  let currentOrder = initialOrder

  sequence.forEach(stepId => {
    const exchange = EXCHANGE_OPERATIONS.find(item => item.id === stepId)
    if (!exchange) return

    const nextOrder = [...currentOrder]
    const [leftIndex, rightIndex] = exchange.pair
    ;[nextOrder[leftIndex], nextOrder[rightIndex]] = [nextOrder[rightIndex], nextOrder[leftIndex]]
    snapshots.push(nextOrder)
    currentOrder = nextOrder
  })

  return snapshots
}

/**
 * Which exchange of four anyons acts as which generator on the encoded qubit.
 *
 * Four Majorana modes are paired as (1,2) and (3,4), and the qubit is the
 * parity shared between the pairs. Exchanging within a pair is the diagonal
 * generator, and sigma1 and sigma3 are both within a pair, so they act
 * identically on the qubit even though they move different particles. Only
 * sigma2 exchanges across the pairing, which is why it is the one that can
 * rotate the logical state rather than only phase it.
 */
const EXCHANGE_TO_GENERATOR = {
  sigma1: 's1',
  sigma2: 's2',
  sigma3: 's1',
}

/** One complex amplitude, printed short enough to sit in a status line. */
function amp(c) {
  const re = Math.abs(c.re) < 5e-3 ? 0 : c.re
  const im = Math.abs(c.im) < 5e-3 ? 0 : c.im
  if (im === 0) return re.toFixed(2)
  if (re === 0) return `${im.toFixed(2)}i`
  return `${re.toFixed(2)}${im < 0 ? '-' : '+'}${Math.abs(im).toFixed(2)}i`
}

/**
 * What the braid on screen actually does to the encoded qubit.
 *
 * This is the same computation the chapter's braid figure runs, from the same
 * module, so the lab cannot tell the reader something the chapter contradicts.
 * The abelian branch is deliberately different: an abelian anyon contributes a
 * phase and nothing else, and the point of offering it is that a phase cannot
 * depend on the order of the braid.
 */
function getLogicalSnapshot(sequence, anyonFamily) {
  if (anyonFamily === 'abelian') {
    const turns = (sequence.length * 0.25).toFixed(2)
    return {
      gate: sequence.length === 0 ? 'Identity' : 'Overall phase, nothing more',
      state: sequence.length === 0 ? '|0>_L' : `exp(i ${turns} pi)|0>_L`,
      fusion: sequence.length % 2 === 0 ? 'Even parity' : 'Odd parity',
      note: 'An abelian exchange multiplies the state by a phase. Phases commute, so reordering this braid cannot change anything, and a set of operations that ignores its own order cannot compute.',
    }
  }

  const word = sequence.map(id => EXCHANGE_TO_GENERATOR[id]).filter(Boolean)
  const gate = braidGate('ising', word)
  const name = nameOf(gate)
  const column = [gate[0][0], gate[1][0]]
  const weight = column[1].re * column[1].re + column[1].im * column[1].im

  return {
    gate: name ? `${name} on the encoded qubit` : 'A Clifford gate with no common name',
    state: `${amp(column[0])}|0>_L + ${amp(column[1])}|1>_L`,
    fusion: weight < 0.01 ? 'Even parity, unchanged' : weight > 0.99 ? 'Odd parity, flipped' : 'Superposition of both',
    note: word.length === 0
      ? 'No crossings yet. Add exchanges and watch the matrix change, then note what does not change: the result depends on which strands crossed and on nothing about how fast or how far they moved.'
      : 'This is the exact Ising braid matrix, computed the same way the chapter computes it. Whatever you do here, the result is one of exactly 24 gates, which is why braiding alone is not a universal gate set.',
  }
}

function formatPercent(value) {
  return `${Math.round(value * 100)}%`
}

export default function TopologicalSimulator({ lesson, simulation }) {
  const lessonPlatforms = lesson?.majorana_zero_modes?.experimental_platforms?.length
    ? lesson.majorana_zero_modes.experimental_platforms
    : DEFAULT_PLATFORMS
  const platforms = lessonPlatforms.map(platform => {
    const fallback = DEFAULT_PLATFORMS.find(item => item.id === platform.id)
    return {
      ...(fallback || DEFAULT_PLATFORMS[0]),
      ...platform,
    }
  })

  const phaseCandidates = lesson?.topological_phases_of_matter?.phases?.length
    ? lesson.topological_phases_of_matter.phases
    : DEFAULT_PHASES
  const researchDirections = lesson?.research_directions?.length
    ? lesson.research_directions
    : DEFAULT_RESEARCH_DIRECTIONS
  const abelianSection = lesson?.anyons?.abelian_anyons
  const nonAbelianSection = lesson?.anyons?.non_abelian_anyons
  const exchangeEquation = lesson?.anyons?.particle_statistics?.find(item => item.id === 'anyons_exchange')?.equation?.latex
    || '\\psi_{12}=e^{i\\theta}\\psi_{21}'

  const [platformId, setPlatformId] = useState(platforms[0]?.id || DEFAULT_PLATFORMS[0].id)
  const [anyonFamily, setAnyonFamily] = useState('non_abelian')
  const [noiseLevel, setNoiseLevel] = useState(18)
  const [pathPrecision, setPathPrecision] = useState(72)
  const [braidSequence, setBraidSequence] = useState([])
  const [activeExchange, setActiveExchange] = useState(null)

  const selectedPlatform = platforms.find(platform => platform.id === platformId) || platforms[0] || DEFAULT_PLATFORMS[0]
  const selectedAnyons = anyonFamily === 'non_abelian'
    ? {
        title: nonAbelianSection?.title || 'Non-Abelian Anyons',
        description: nonAbelianSection?.description || 'Exchanges act through noncommuting unitaries on an encoded logical subspace.',
        bullets: nonAbelianSection?.importance?.length ? nonAbelianSection.importance : ANYON_NOTES.non_abelian,
        protectionBoost: 0.12,
        noiseSlope: 0.09,
        precisionSlope: 0.045,
      }
    : {
        title: abelianSection?.title || 'Abelian Anyons',
        description: abelianSection?.description || 'Exchanges mostly imprint phases and commute with one another.',
        bullets: abelianSection?.limitations?.length ? abelianSection.limitations : ANYON_NOTES.abelian,
        protectionBoost: 0.03,
        noiseSlope: 0.18,
        precisionSlope: 0.14,
      }

  const snapshots = buildSnapshots(braidSequence)
  const currentOrder = snapshots[snapshots.length - 1]
  const logicalSnapshot = getLogicalSnapshot(braidSequence, anyonFamily)
  const orderSensitive = anyonFamily === 'non_abelian' && new Set(braidSequence).size > 1

  const localFidelity = clamp(
    0.98 - noiseLevel * 0.0062 - (100 - pathPrecision) * 0.0034 - braidSequence.length * 0.025,
    0.12,
    0.99,
  )

  const topologicalFidelity = clamp(
    selectedPlatform.protection + selectedAnyons.protectionBoost
      - noiseLevel * selectedAnyons.noiseSlope * 0.01
      - (100 - pathPrecision) * selectedAnyons.precisionSlope * 0.01
      - braidSequence.length * 0.012,
    0.38,
    0.995,
  )

  const protectionGap = topologicalFidelity - localFidelity
  const protectionLabel = protectionGap >= 0.22
    ? 'Strong topological protection'
    : protectionGap >= 0.1
      ? 'Moderate protection window'
      : 'Protection nearly erased'
  const snapshotTone = protectionGap >= 0.22 ? 'success' : protectionGap >= 0.1 ? 'warning' : 'danger'

  const applyExchange = stepId => {
    setActiveExchange(stepId)
    setBraidSequence(prev => [...prev, stepId].slice(-MAX_SEQUENCE_LENGTH))
    window.setTimeout(() => setActiveExchange(null), 260)
  }

  const loadPreset = presetSteps => {
    setActiveExchange(presetSteps[presetSteps.length - 1] || null)
    setBraidSequence(presetSteps.slice(-MAX_SEQUENCE_LENGTH))
    window.setTimeout(() => setActiveExchange(null), 260)
  }

  const resetLab = () => {
    setPlatformId(platforms[0]?.id || DEFAULT_PLATFORMS[0].id)
    setAnyonFamily('non_abelian')
    setNoiseLevel(18)
    setPathPrecision(72)
    setBraidSequence([])
    setActiveExchange(null)
  }

  const slotXs = [54, 154, 254, 354]
  const topPad = 28
  const stepGap = 42
  const stageHeight = topPad * 2 + Math.max(snapshots.length - 1, 1) * stepGap
  const stageWidth = 408
  const positionMaps = snapshots.map(order =>
    order.reduce((map, anyonId, slotIndex) => {
      map[anyonId] = slotIndex
      return map
    }, {}),
  )

  return (
    <div className="vqa-lab-shell">
      <div className="section-heading">
        <p className="section-eyebrow">Topological Research Workspace</p>
        <h3 className="section-title">{simulation?.section_title || 'Topological Braiding Lab'}</h3>
        <p className="section-subtitle text-sm md:text-base">
          Build braid sequences, compare local and topological noise sensitivity, and inspect how different anyon families
          reshape the logical sector of a protected qubit.
        </p>
      </div>

      <GuidedExperiments experiments={lesson?.guided_experiments} />

      <div className="vqa-lab-metrics">
        <MetricCard label="Anyon Family" value={anyonFamily === 'non_abelian' ? 'Non-Abelian' : 'Abelian'} tone="quantum" />
        <MetricCard label="Platform" value={selectedPlatform.title} tone="params" />
        <MetricCard label="Braid Depth" value={`${braidSequence.length}/${MAX_SEQUENCE_LENGTH}`} tone="optimizer" />
        <MetricCard label="Protection gap (illustrative)" value={formatPercent(Math.max(protectionGap, 0))} tone={snapshotTone} />
      </div>

      <div className="vqa-lab-grid">
        <div className="vqa-lab-stack">
          <LabCard icon={Settings2} eyebrow="Physical Substrate" title="Platform And Anyon Family" tone="quantum">
            <div className="space-y-4">
              <div className="vqa-lab-field">
                <label className="vqa-lab-field-label">Experimental Platform</label>
                <select
                  value={platformId}
                  onChange={event => setPlatformId(event.target.value)}
                  aria-label="Experimental platform"
                  className="vqa-lab-select"
                >
                  {platforms.map(platform => (
                    <option key={platform.id} value={platform.id}>{platform.title}</option>
                  ))}
                </select>
              </div>

              <div className="vqa-lab-field">
                <label className="vqa-lab-field-label">Exchange Statistics</label>
                <select
                  value={anyonFamily}
                  onChange={event => setAnyonFamily(event.target.value)}
                  aria-label="Exchange statistics"
                  className="vqa-lab-select"
                >
                  <option value="non_abelian">Non-Abelian Anyons</option>
                  <option value="abelian">Abelian Anyons</option>
                </select>
              </div>
            </div>

            <p className="vqa-lab-card-copy">{selectedPlatform.description}</p>
            <p className="vqa-lab-card-copy">{selectedAnyons.description}</p>

            <div className="qml-micro-metrics">
              <div className="qml-micro-metric">
                <span className="qml-split-label">Platform Readiness</span>
                <strong>{selectedPlatform.readiness}</strong>
              </div>
              <div className="qml-micro-metric">
                <span className="qml-split-label">Operating Regime</span>
                <strong>{selectedPlatform.temperature}</strong>
              </div>
            </div>

            <div className="qml-chip-list">
              {selectedAnyons.bullets.map((item, index) => (
                <div key={`${item}-${index}`} className="qml-chip" data-tone={anyonFamily === 'non_abelian' ? 'accent' : 'warning'}>
                  <strong>{anyonFamily === 'non_abelian' ? 'Why it matters' : 'Constraint'}</strong>
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </LabCard>

          <LabCard icon={SlidersHorizontal} eyebrow="Illustrative model, not a simulation" title="Noise And Path Controls" tone="optimizer">
            <div className="space-y-4">
              <div className="vqa-lab-field">
                <label className="vqa-lab-field-label">Local Noise: {noiseLevel}%</label>
                <input
                  type="range"
                  min="0"
                  max="60"
                  value={noiseLevel}
                  onChange={event => setNoiseLevel(Number(event.target.value))}
                  aria-label="Local noise"
                  aria-valuetext={`${noiseLevel} percent`}
                  className="vqa-lab-range"
                />
              </div>

              <div className="vqa-lab-field">
                <label className="vqa-lab-field-label">Path Precision: {pathPrecision}%</label>
                <input
                  type="range"
                  min="40"
                  max="100"
                  value={pathPrecision}
                  onChange={event => setPathPrecision(Number(event.target.value))}
                  aria-label="Path precision"
                  aria-valuetext={`${pathPrecision} percent`}
                  className="vqa-lab-range"
                />
              </div>
            </div>

            <p className="vqa-lab-card-copy">
              These two bars come from a toy formula, not a physical simulation. The platform scores behind them are
              made-up numbers, chosen only to show the shape of the argument: a path error changes a pulse-driven gate
              but not which strands crossed. The braid panels on this page are computed exactly.
            </p>

            <div className="tqc-noise-compare">
              <div className="tqc-noise-bar">
                <div className="tqc-noise-bar-header">
                  <span>Local qubit fidelity (illustrative)</span>
                  <strong>{formatPercent(localFidelity)}</strong>
                </div>
                <div className="tqc-noise-track">
                  <div className="tqc-noise-fill" data-tone="danger" style={{ width: formatPercent(localFidelity) }} />
                </div>
              </div>

              <div className="tqc-noise-bar">
                <div className="tqc-noise-bar-header">
                  <span>Topological fidelity (illustrative)</span>
                  <strong>{formatPercent(topologicalFidelity)}</strong>
                </div>
                <div className="tqc-noise-track">
                  <div className="tqc-noise-fill" data-tone="success" style={{ width: formatPercent(topologicalFidelity) }} />
                </div>
              </div>
            </div>
          </LabCard>

          <LabCard
            icon={GitCommit}
            eyebrow="Braid Designer"
            title="Compose Generator Sequences"
            tone="params"
            action={(
              <button className="vqa-lab-button" type="button" onClick={() => setBraidSequence([])}>
                <RotateCcw size={14} aria-hidden="true" />
                Clear Sequence
              </button>
            )}
          >
            <p className="vqa-lab-card-copy">
              Apply adjacent braid generators manually, or load a preset pattern to compare commuting and non-commuting
              exchange behavior. The lab keeps the most recent {MAX_SEQUENCE_LENGTH} exchanges visible.
            </p>
            <p className="vqa-lab-card-copy" style={{ color: 'var(--text-primary)' }}>
              Try: apply two different generators, read the logical sector, then clear and apply them in the opposite order.
            </p>

            <div className="tqc-braid-toolbar">
              {EXCHANGE_OPERATIONS.map(operation => (
                <button
                  key={operation.id}
                  type="button"
                  onClick={() => applyExchange(operation.id)}
                  className="vqa-lab-button"
                  data-active={activeExchange === operation.id ? 'true' : 'false'}
                >
                  {operation.label}
                </button>
              ))}
            </div>

            <div className="tqc-braid-toolbar tqc-braid-toolbar-secondary">
              {PRESET_BRAIDS.map(preset => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => loadPreset(preset.steps)}
                  className="vqa-lab-button"
                >
                  {preset.title}
                </button>
              ))}
            </div>

            <div className="tqc-sequence-shell">
              <span className="qml-split-label">Current Sequence</span>
              <div className="tqc-sequence-row">
                {braidSequence.length === 0 ? (
                  <span className="tqc-sequence-empty">No generators applied yet.</span>
                ) : (
                  braidSequence.map((stepId, index) => (
                    <span key={`${stepId}-${index}`} className="tqc-sequence-chip">
                      {stepId}
                    </span>
                  ))
                )}
              </div>
            </div>
          </LabCard>
        </div>

        <div className="vqa-lab-stack">
          <LabCard icon={Activity} eyebrow="World-Line Preview" title="Inspect The Braid Topology" tone="quantum">
            <div className="vqa-chart-frame tqc-worldline-shell">
              <div className="tqc-worldline-header">
                <span className="qml-split-label">Slot Basis</span>
                <span className="tqc-sequence-meta">{orderSensitive ? 'Order sensitivity detected' : 'Commuting or idle sector'}</span>
              </div>

              <svg
                viewBox={`0 0 ${stageWidth} ${stageHeight}`}
                className="tqc-worldline-stage"
                role="img"
                aria-label={`Braid world lines of anyons A1 to A4 over ${braidSequence.length} ${braidSequence.length === 1 ? 'exchange' : 'exchanges'}. Final order, slot 1 to 4: ${currentOrder.map(id => `A${id + 1}`).join(', ')}.`}
              >
                {slotXs.map((slotX, index) => (
                  <g key={`slot-${index}`}>
                    <line
                      x1={slotX}
                      y1={topPad - 12}
                      x2={slotX}
                      y2={stageHeight - topPad + 8}
                      stroke="var(--border)"
                      strokeDasharray="5 6"
                    />
                    <text x={slotX} y={16} textAnchor="middle" fill="var(--text-muted)" fontSize="11">
                      S{index + 1}
                    </text>
                  </g>
                ))}

                {ANYON_COLORS.map((color, anyonId) => {
                  const points = positionMaps.map((positionMap, stepIndex) => ({
                    x: slotXs[positionMap[anyonId]],
                    y: topPad + stepIndex * stepGap,
                  }))

                  const path = points.map((point, index) => {
                    if (index === 0) return `M ${point.x} ${point.y}`
                    const previousPoint = points[index - 1]
                    const controlY = (previousPoint.y + point.y) / 2
                    return `C ${previousPoint.x} ${controlY} ${point.x} ${controlY} ${point.x} ${point.y}`
                  }).join(' ')

                  return (
                    <g key={`anyon-${anyonId}`}>
                      <path
                        d={path}
                        fill="none"
                        stroke={color}
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {points.map((point, index) => (
                        <circle key={`anyon-${anyonId}-${index}`} cx={point.x} cy={point.y} r="5.5" fill={color} />
                      ))}
                    </g>
                  )
                })}
              </svg>

              <div className="tqc-worldline-legend">
                {ANYON_COLORS.map((color, index) => (
                  <span key={`legend-${index}`} className="tqc-worldline-legend-item">
                    <span className="tqc-worldline-dot" style={{ backgroundColor: color }} />
                    A{index + 1}
                  </span>
                ))}
              </div>
            </div>

            <div className="tqc-order-row">
              {currentOrder.map((anyonId, slotIndex) => (
                <div key={`slot-order-${slotIndex}`} className="tqc-order-node">
                  <span className="qml-split-label">Slot {slotIndex + 1}</span>
                  <strong>A{anyonId + 1}</strong>
                </div>
              ))}
            </div>
          </LabCard>

          <LabCard
            icon={ShieldCheck}
            eyebrow="Protection Snapshot"
            title="Logical Sector And Noise Margin"
            tone={snapshotTone}
            action={(
              <button className="vqa-lab-button" type="button" onClick={resetLab}>
                <RotateCcw size={14} aria-hidden="true" />
                Reset Lab
              </button>
            )}
          >
            <div className="vqa-lab-status-grid">
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Logical Sector</span>
                <strong className="vqa-lab-status-value">{logicalSnapshot.gate}</strong>
              </div>
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Encoded State</span>
                <strong className="vqa-lab-status-value font-mono">{logicalSnapshot.state}</strong>
              </div>
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Fusion Channel</span>
                <strong className="vqa-lab-status-value">{logicalSnapshot.fusion}</strong>
              </div>
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Protection window (illustrative)</span>
                <strong className="vqa-lab-status-value">{protectionLabel}</strong>
              </div>
            </div>

            <p className="vqa-lab-card-copy">{logicalSnapshot.note}</p>
            <SettledReadout
              text={`${braidSequence.length === 0 ? 'No exchanges' : `Sequence ${braidSequence.join(', ')}`}. Logical sector ${logicalSnapshot.gate}, encoded state ${logicalSnapshot.state}. Illustrative model: local fidelity ${formatPercent(localFidelity)}, topological fidelity ${formatPercent(topologicalFidelity)}, ${protectionLabel}.`}
            />

            <div className="tqc-snapshot-callout">
              <span className="tqc-snapshot-kicker">Interpretation</span>
              <p>
                {orderSensitive
                  ? 'The same generators in a different order can land in a different logical sector, which is the key non-Abelian idea this lesson emphasizes.'
                  : 'With the current settings, the lab is showing a nearly commuting or topologically trivial sector.'}
              </p>
            </div>
          </LabCard>

          <LabCard icon={Zap} eyebrow="Lesson Anchors" title="Equations, Materials, And Open Research">
            <div className="tqc-note-grid">
              <div className="tqc-note-card">
                <span className="qml-split-label">Exchange Equation</span>
                <div className="tqc-equation-wrap">
                  <MathText value={exchangeEquation} />
                </div>
                <p className="vqa-lab-card-copy">
                  This captures the idea that particle exchange in two dimensions can imprint more structure than the boson
                  or fermion cases students see first.
                </p>
              </div>

              <div className="tqc-note-card">
                <span className="qml-split-label">Topological Phases</span>
                <div className="qml-chip-list">
                  {phaseCandidates.slice(0, 3).map(phase => (
                    <div key={phase.id || phase.title} className="qml-chip">
                      <strong>{phase.title}</strong>
                      <span>{phase.description}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="tqc-note-card">
                <span className="qml-split-label">Research Directions</span>
                <div className="qml-chip-list">
                  {researchDirections.slice(0, 3).map(direction => (
                    <div key={direction.title} className="qml-chip" data-tone="accent">
                      <strong>{direction.title}</strong>
                      <span>{direction.description}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </LabCard>
        </div>
      </div>
    </div>
  )
}
