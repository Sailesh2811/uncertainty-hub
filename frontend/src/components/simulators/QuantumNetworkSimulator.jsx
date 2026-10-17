import { useMemo, useState } from 'react'
import {
  Activity,
  Binary,
  Gauge,
  KeyRound,
  Network,
  RadioTower,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Zap,
} from 'lucide-react'
import SettledReadout from '../chapters/figures/SettledReadout.jsx'

const channelProfiles = {
  fiber: {
    label: 'Optical fiber',
    lossDbPerKm: 0.2,
    noise: 0.018,
    memory: 'Telecom photons',
  },
  freeSpace: {
    label: 'Free-space optical',
    lossDbPerKm: 0.08,
    noise: 0.032,
    memory: 'Photonic link',
  },
  satellite: {
    label: 'Satellite downlink',
    lossDbPerKm: 0.015,
    noise: 0.045,
    memory: 'Space-ground link',
  },
}

const workflowSteps = [
  { key: 'idle', label: 'Configure', detail: 'Choose a physical channel' },
  { key: 'entangled', label: 'Entangle', detail: 'Share Bell pairs across links' },
  { key: 'measured', label: 'Signal', detail: 'Send classical correction bits' },
  { key: 'teleported', label: 'Recover', detail: 'Reconstruct the quantum state' },
]

const DEFAULT_CHANNEL = 'fiber'
const DEFAULT_DISTANCE = 120
const DEFAULT_REPEATERS = 2
const DEFAULT_MEMORY = 80

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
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

function formatRate(rate) {
  if (rate < 0.1) return `${rate.toFixed(3)} pairs/s`
  if (rate < 10) return `${rate.toFixed(2)} pairs/s`
  return `${Math.round(rate).toLocaleString()} pairs/s`
}

export default function QuantumNetworkSimulator({ lesson }) {
  const [channelId, setChannelId] = useState(DEFAULT_CHANNEL)
  const [distance, setDistance] = useState(DEFAULT_DISTANCE)
  const [repeaters, setRepeaters] = useState(DEFAULT_REPEATERS)
  const [memoryTime, setMemoryTime] = useState(DEFAULT_MEMORY)
  const [stage, setStage] = useState('idle')

  const profile = channelProfiles[channelId]
  const segments = repeaters + 1
  const segmentDistance = distance / segments
  const linkLossDb = segmentDistance * profile.lossDbPerKm
  const rawTransmission = Math.pow(10, -linkLossDb / 10)
  const memoryPenalty = clamp((segmentDistance / Math.max(memoryTime, 1)) * 0.14, 0, 0.32)
  const repeaterGain = repeaters === 0 ? 0 : Math.min(0.22, repeaters * 0.045)
  const fidelity = clamp(0.97 - profile.noise - memoryPenalty + repeaterGain, 0.52, 0.995)
  const qber = clamp((1 - fidelity) * 0.52 + profile.noise, 0.005, 0.28)
  const entanglementRate = rawTransmission * fidelity * fidelity * 950 / Math.sqrt(segments)
  const secureKeyRate = Math.max(0, entanglementRate * (1 - 2.2 * qber))
  const totalNodes = repeaters + 2
  const hasEntanglement = stage === 'entangled' || stage === 'measured' || stage === 'teleported'
  const teleportReady = stage === 'measured'

  const contentHints = useMemo(() => {
    const teleportSteps = lesson?.quantum_teleportation?.steps || []
    const repeaterDetail = lesson?.network_components?.quantum_repeaters?.description
    const qkdDetail = lesson?.quantum_key_distribution?.security_principle

    return {
      teleportSteps: teleportSteps.slice(0, 5),
      repeaterDetail: repeaterDetail || 'Quantum repeaters divide the route into shorter entangled segments, then use swapping to extend the connection.',
      qkdDetail: qkdDetail || 'Any eavesdropping attempt disturbs the quantum states and changes the observed error rate.',
    }
  }, [lesson])

  const resetExperiment = () => setStage('idle')

  const stageIndex = workflowSteps.findIndex(step => step.key === stage)
  const statusTone = qber > 0.12 ? 'warning' : stage === 'teleported' ? 'success' : 'quantum'
  const statusLabel =
    stage === 'teleported'
      ? 'State recovered at Bob'
      : stage === 'measured'
        ? 'Classical bits in flight'
        : hasEntanglement
          ? 'Entangled route active'
          : 'Awaiting Bell pairs'

  return (
    <div className="vqa-lab-shell">
      <div className="section-heading">
        <p className="section-eyebrow">Interactive Quantum Networking Lab</p>
        <h3 className="section-title">Route entanglement through a noisy quantum link</h3>
        <p className="section-subtitle text-sm md:text-base">
          Configure the channel, add repeaters, distribute entanglement, then complete the teleportation workflow while
          watching fidelity, QBER, and key rate respond.
        </p>
      </div>

      <div className="vqa-lab-metrics">
        <MetricCard label="Channel" value={profile.label} tone="quantum" />
        <MetricCard label="Route" value={`${distance} km`} tone="params" />
        <MetricCard label="Fidelity" value={`${(fidelity * 100).toFixed(1)}%`} tone={fidelity > 0.86 ? 'success' : 'warning'} />
        <MetricCard label="Secure Key Est." value={formatRate(secureKeyRate)} tone="optimizer" />
      </div>

      <div className="vqa-process-rail" aria-label="Quantum networking workflow">
        {workflowSteps.map((step, index) => (
          <div
            key={step.key}
            className={`vqa-process-step${index <= Math.max(stageIndex, 0) ? ' is-active' : ''}`}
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
          <LabCard
            icon={SlidersHorizontal}
            eyebrow="Step 1 - Link Budget"
            title="Network Configuration"
            tone="quantum"
            action={(
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => {
                  setChannelId(DEFAULT_CHANNEL)
                  setDistance(DEFAULT_DISTANCE)
                  setRepeaters(DEFAULT_REPEATERS)
                  setMemoryTime(DEFAULT_MEMORY)
                  resetExperiment()
                }}
              >
                Reset
              </button>
            )}
          >
            <p className="vqa-lab-card-copy" style={{ marginTop: 0 }}>
              Try: set the distance to 800 km with 0 repeaters, then add repeaters one at a time and watch the entangled rate.
            </p>
            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">Quantum channel</label>
              <select
                value={channelId}
                onChange={event => {
                  setChannelId(event.target.value)
                  resetExperiment()
                }}
                className="vqa-lab-select"
                aria-label="Quantum channel"
              >
                <option value="fiber">Optical fiber</option>
                <option value="freeSpace">Free-space optical</option>
                <option value="satellite">Satellite downlink</option>
              </select>
            </div>

            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">Total distance: {distance} km</label>
              <input
                type="range"
                min="20"
                max="800"
                step="20"
                value={distance}
                onChange={event => {
                  setDistance(Number(event.target.value))
                  resetExperiment()
                }}
                aria-label="Total distance"
                aria-valuetext={`${distance} kilometres`}
                className="vqa-lab-range"
              />
            </div>

            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">Quantum repeaters: {repeaters}</label>
              <input
                type="range"
                min="0"
                max="8"
                value={repeaters}
                onChange={event => {
                  setRepeaters(Number(event.target.value))
                  resetExperiment()
                }}
                aria-label="Quantum repeaters"
                aria-valuetext={`${repeaters} ${repeaters === 1 ? 'repeater' : 'repeaters'}`}
                className="vqa-lab-range"
              />
            </div>

            <div className="vqa-lab-field">
              <label className="vqa-lab-field-label">Memory coherence window: {memoryTime} ms</label>
              <input
                type="range"
                min="20"
                max="240"
                step="10"
                value={memoryTime}
                onChange={event => {
                  setMemoryTime(Number(event.target.value))
                  resetExperiment()
                }}
                aria-label="Memory coherence window"
                aria-valuetext={`${memoryTime} milliseconds`}
                className="vqa-lab-range"
              />
            </div>
          </LabCard>

          <LabCard icon={Gauge} eyebrow="Step 2 - Diagnostics" title="Link Health" tone={statusTone}>
            <div className="vqa-lab-status-grid">
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Status</span>
                <strong className="vqa-lab-status-value">{statusLabel}</strong>
              </div>
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Segment Loss</span>
                <strong className="vqa-lab-status-value">{linkLossDb.toFixed(2)} dB</strong>
              </div>
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">QBER</span>
                <strong className="vqa-lab-status-value">{(qber * 100).toFixed(2)}%</strong>
              </div>
            </div>
            <div className="qnet-fidelity-meter" data-state={qber > 0.12 ? 'risk' : 'stable'}>
              <span style={{ width: `${fidelity * 100}%` }} />
            </div>
            <p className="vqa-lab-card-copy">{contentHints.qkdDetail}</p>
          </LabCard>

          <LabCard icon={RadioTower} eyebrow="Content Link" title="Repeater Strategy">
            <p className="vqa-lab-card-copy">{contentHints.repeaterDetail}</p>
            <div className="qml-chip-list">
              <div className="qml-chip" data-tone="accent">
                <strong>{segments} entangled segment{segments === 1 ? '' : 's'}</strong>
                <span>Each segment is about {segmentDistance.toFixed(1)} km using {profile.memory}.</span>
              </div>
            </div>
          </LabCard>
        </div>

        <div className="vqa-lab-stack">
          <LabCard
            icon={Network}
            eyebrow="Step 3 - Entanglement Route"
            title="Alice to Bob Network"
            tone={statusTone}
            action={(
              <div className="vqa-lab-actions">
                <button onClick={resetExperiment} className="vqa-lab-button" type="button">
                  <RotateCcw size={14} />
                  Restart run
                </button>
                <button onClick={() => setStage('entangled')} className="vqa-lab-button" type="button">
                  <Zap size={14} />
                  Entangle
                </button>
                <button
                  onClick={() => setStage('measured')}
                  disabled={!hasEntanglement || stage === 'teleported'}
                  className="vqa-lab-button"
                  type="button"
                >
                  <Binary size={14} />
                  Bell Measure
                </button>
                <button
                  onClick={() => setStage('teleported')}
                  disabled={!teleportReady}
                  className="vqa-lab-button vqa-lab-button-primary"
                  type="button"
                >
                  <Send size={14} />
                  Teleport
                </button>
              </div>
            )}
          >
            <div className="qnet-stage" data-stage={stage}>
              <div className="qnet-route" style={{ '--qnet-nodes': totalNodes }}>
                {Array.from({ length: totalNodes }, (_, index) => {
                  const isAlice = index === 0
                  const isBob = index === totalNodes - 1
                  const label = isAlice ? 'Alice' : isBob ? 'Bob' : `R${index}`
                  return (
                    <div key={label} className="qnet-node-wrap">
                      <div
                        className="qnet-node"
                        data-endpoint={isAlice || isBob}
                        data-active={hasEntanglement || stage === 'teleported'}
                        data-received={isBob && stage === 'teleported'}
                      >
                        {label}
                      </div>
                      {!isBob && <span className="qnet-link" data-active={hasEntanglement} />}
                    </div>
                  )
                })}
              </div>
              <div className="qnet-pulse" data-active={stage === 'measured' || stage === 'teleported'} />
            </div>

            <div className="vqa-lab-status-grid">
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Nodes</span>
                <strong className="vqa-lab-status-value">{totalNodes}</strong>
              </div>
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">Entangled Rate</span>
                <strong className="vqa-lab-status-value">{formatRate(entanglementRate)}</strong>
              </div>
              <div className="vqa-lab-status-tile">
                <span className="vqa-lab-status-label">State</span>
                <strong className="vqa-lab-status-value font-mono">{stage === 'teleported' ? '|psi> at Bob' : '|psi> at Alice'}</strong>
              </div>
            </div>
            <SettledReadout
              text={`${statusLabel}. ${profile.label}, ${distance} km, ${repeaters} ${repeaters === 1 ? 'repeater' : 'repeaters'}: fidelity ${(fidelity * 100).toFixed(1)} percent, QBER ${(qber * 100).toFixed(2)} percent, entangled rate ${formatRate(entanglementRate)}.`}
            />
          </LabCard>

          <LabCard icon={KeyRound} eyebrow="Step 4 - Protocol Stack" title="Teleportation Checklist" tone={stage === 'teleported' ? 'success' : 'default'}>
            <div className="qnet-checklist">
              {contentHints.teleportSteps.map((item, index) => (
                <div
                  key={item.title || index}
                  className="qnet-check"
                  data-complete={index <= Math.min(stageIndex, 3)}
                >
                  <span>{index + 1}</span>
                  <div>
                    <strong>{item.title}</strong>
                    <p>{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </LabCard>

          <LabCard icon={Activity} eyebrow="Research Readout" title="What the Numbers Mean">
            <div className="qml-micro-metrics">
              <div className="qml-micro-metric">
                <span className="vqa-lab-status-label">Repeaters Help</span>
                <strong>{repeaters > 0 ? 'Yes' : 'No'}</strong>
              </div>
              <div className="qml-micro-metric">
                <span className="vqa-lab-status-label">Security Band</span>
                <strong>{qber < 0.11 ? 'QKD viable' : 'Too noisy'}</strong>
              </div>
            </div>
            <p className="vqa-lab-card-copy">
              This model is simplified, but it captures the core networking tradeoff: shorter entangled hops improve
              survival, while noisy memories and imperfect links reduce the final state fidelity.
            </p>
          </LabCard>
        </div>
      </div>
    </div>
  )
}
