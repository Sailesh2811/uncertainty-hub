import { useState } from 'react'
import { Globe, Sparkles, Grid3x3, BarChart3, ListTree } from 'lucide-react'
import BlochSphere from '../BlochSphere.jsx'
import ProbabilityGraph from './ProbabilityGraph.jsx'
import QSphere from './QSphere.jsx'
import StatevectorPanel from './StatevectorPanel.jsx'

function blochInfo(v) {
  const length = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z)
  return {
    length,
    mixed: length < 0.97,
    purity: (1 + length * length) / 2,
  }
}

// Per-qubit Bloch figures. Each sphere is a numbered figure with its vector
// components printed underneath, the way a reduced state would be reported.
function BlochNavigator({ circuit, reducedStates }) {
  const n = circuit.numQubits
  const [sel, setSel] = useState(0)

  const tabs = [
    ...Array.from({ length: n }, (_, q) => ({ key: q, label: `q${q}` })),
    { key: 'all', label: 'All' },
  ]

  const Components = ({ v, digits }) => (
    <div className="cs-figure-data">
      <span>x {v.x.toFixed(digits)}</span>
      <span>y {v.y.toFixed(digits)}</span>
      <span>z {v.z.toFixed(digits)}</span>
    </div>
  )

  return (
    <div>
      <div className="cs-tabs" style={{ marginBottom: 14 }}>
        {tabs.map(t => (
          <button
            key={t.key}
            className={`cs-tab${t.key === sel ? ' is-active' : ''}`}
            onClick={() => setSel(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {sel === 'all' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {Array.from({ length: n }).map((_, q) => {
            const v = reducedStates?.[q] || { x: 0, y: 0, z: 1 }
            const { mixed } = blochInfo(v)

            return (
              <div key={q} className="cs-figure">
                <div className="cs-figure-caption">
                  <span>Qubit {q}</span>
                  {mixed && <span className="cs-flag">mixed</span>}
                </div>

                <BlochSphere state={{ vector: v }} sourceLabel={`Qubit ${q}`} showDetails={false} />

                <Components v={v} digits={2} />
              </div>
            )
          })}
        </div>
      ) : (
        (() => {
          const v = reducedStates?.[sel] || { x: 0, y: 0, z: 1 }
          const { mixed, purity } = blochInfo(v)

          return (
            <div className="cs-figure" style={{ maxWidth: 380, margin: '0 auto' }}>
              <div className="cs-figure-caption">
                <span>Qubit {sel} — reduced state</span>
                {mixed && <span className="cs-flag">mixed · purity {purity.toFixed(2)}</span>}
              </div>

              <BlochSphere state={{ vector: v }} sourceLabel={`Qubit ${sel}`} showDetails={false} />

              <Components v={v} digits={3} />
            </div>
          )
        })()
      )}
    </div>
  )
}

// A sticky rail beside the composer on wide screens (see .cs-viz-rail), so the
// result of an edit is visible without scrolling away from the canvas.
export default function VizDock({ circuit, sim }) {
  const isMulti = circuit.numQubits > 1
  const hasData = sim && Object.keys(sim.probs || {}).length > 0

  // Probabilities is the landing view for every register size. It used to be
  // the Q-sphere for anything multi-qubit, which meant the first thing a
  // learner saw after building a Bell pair was an abstract 3D dot cloud rather
  // than the two 50% bars that actually answer "what did I just build".
  const [pref, setPref] = useState(null)
  const tab = pref || 'probs'

  const TABS = [
    { key: 'probs', label: 'Probabilities', icon: BarChart3 },
    { key: 'statevector', label: 'Statevector', icon: ListTree },
    { key: 'bloch', label: isMulti ? `Bloch ×${circuit.numQubits}` : 'Bloch', icon: isMulti ? Grid3x3 : Globe },
    { key: 'qsphere', label: 'Q-Sphere', icon: Sparkles },
  ]

  const subtitle = {
    probs: 'Measurement outcome distribution over the basis states.',
    statevector: 'Every populated basis state with amplitude, probability, or phase.',
    bloch: isMulti ? 'Per-qubit reduced states on the Bloch sphere.' : 'Single-qubit state on the Bloch sphere.',
    qsphere: 'Amplitude magnitude and phase across basis states.',
  }[tab]

  return (
    <section className="cs-panel cs-viz-rail cs-numbered-panel">
      <div className="cs-panel-head">
        <div className="cs-panel-heading">
          <h2 className="cs-panel-title">State Analysis</h2>
          <p className="cs-panel-sub">{subtitle}</p>
        </div>
      </div>

        <div className="cs-toolbar">
          <div className="cs-tabs">
            {TABS.map(t => {
              const Icon = t.icon
              return (
                <button
                  key={t.key}
                  className={`cs-tab${t.key === tab ? ' is-active' : ''}`}
                  onClick={() => setPref(t.key)}
                >
                  <Icon size={13} /> {t.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="cs-viz-body">
          {/* min-w-0: a flex/grid child defaults to min-width:auto, so the
              chart's intrinsic width pushed the whole analysis rail wider than
              its column instead of scrolling inside its own box. */}
          {tab === 'probs' && (
            <div style={{ minWidth: 0 }}>
              <ProbabilityGraph probs={sim?.probs || {}} amplitudes={sim?.amplitudes || {}} numQubits={circuit.numQubits} />
            </div>
          )}

          {tab === 'statevector' && (
            <StatevectorPanel amplitudes={sim?.amplitudes || {}} sim={sim} circuit={circuit} />
          )}

          {tab === 'bloch' && (
            isMulti ? (
              <BlochNavigator circuit={circuit} reducedStates={sim?.reducedStates} />
            ) : (
              <div className="cs-figure" style={{ maxWidth: 360, margin: '0 auto' }}>
                <div className="cs-figure-caption"><span>Qubit 0</span></div>
                <BlochSphere state={{ vector: sim?.reducedStates?.[0] || { x: 0, y: 0, z: 1 } }} sourceLabel="Qubit 0" showDetails={false} />
              </div>
            )
          )}

          {tab === 'qsphere' && (
            hasData ? (
              <div className="cs-figure" style={{ maxWidth: 380, margin: '0 auto' }}>
                <div className="cs-figure-caption"><span>Q-sphere — {circuit.numQubits} qubits</span></div>
                <QSphere amplitudes={sim?.amplitudes || {}} numQubits={circuit.numQubits} />
              </div>
            ) : (
              <div className="cs-empty">Add gates to populate the Q-sphere.</div>
            )
          )}
        </div>
    </section>
  )
}
