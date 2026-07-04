import { useState } from 'react'
import { Globe, Sparkles, Grid3x3, BarChart3, ListTree } from 'lucide-react'
import BlochSphere from '../BlochSphere.jsx'
import ProbabilityGraph from './ProbabilityGraph.jsx'
import QSphere from './QSphere.jsx'
import StatevectorPanel from './StatevectorPanel.jsx'
import CodePanel from './CodePanel.jsx'
import { SECTION } from './sectionStyle.js'
import { Tabs } from '../ui'

function Panel({ title, subtitle, accent, toolbar, children, className = '' }) {
  return (
    <div className={`soft-panel p-5 md:p-6 flex flex-col ${className}`}>
      <div className="shrink-0">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: accent }}>{title}</h3>
        {subtitle && <p className="text-sm text-text-muted mt-1">{subtitle}</p>}
        {toolbar && <div className="mt-3">{toolbar}</div>}
      </div>

      <div className="flex-1 min-h-0 flex flex-col mt-4">
        {children}
      </div>
    </div>
  )
}

function blochInfo(v) {
  const length = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z)
  return {
    length,
    mixed: length < 0.97,
    purity: (1 + length * length) / 2,
  }
}

function BlochNavigator({ circuit, reducedStates }) {
  const n = circuit.numQubits
  const [sel, setSel] = useState(0)

  const blochTabs = [
    ...Array.from({ length: n }, (_, q) => ({ key: q, label: `Q${q}` })),
    { key: 'all', label: 'All' },
  ]

  return (
    <div className="flex flex-col h-full">
      <div className="mb-4 self-start">
        <Tabs tabs={blochTabs} value={sel} onChange={setSel} accent={SECTION.viz} />
      </div>

      {sel === 'all' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 overflow-y-auto pr-1">
          {Array.from({ length: n }).map((_, q) => {
            const v = reducedStates?.[q] || { x: 0, y: 0, z: 1 }
            const { mixed } = blochInfo(v)

            return (
              <div
                key={q}
                className="p-4 border border-border/70 rounded-2xl flex flex-col items-center"
                style={{ background: 'var(--surface-canvas)' }}
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <span className="text-xs font-bold text-text-secondary uppercase tracking-wider">
                    Qubit {q}
                  </span>

                  {mixed && (
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-400/30">
                      mixed
                    </span>
                  )}
                </div>

                <BlochSphere
                  state={{ vector: v }}
                  sourceLabel={`Qubit ${q}`}
                  showDetails={false}
                />

                <div className="mt-2 text-[11px] font-mono text-text-muted grid grid-cols-3 gap-2 w-full text-center">
                  <span>x {v.x.toFixed(2)}</span>
                  <span>y {v.y.toFixed(2)}</span>
                  <span>z {v.z.toFixed(2)}</span>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        (() => {
          const v = reducedStates?.[sel] || { x: 0, y: 0, z: 1 }
          const { mixed, purity } = blochInfo(v)

          return (
            <div className="flex flex-col items-center justify-center h-full">
              {mixed && (
                <div className="mb-3 text-[11px] font-semibold px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-300 border border-amber-400/30 text-center">
                  Entangled — reduced state is mixed. Purity {purity.toFixed(2)}.
                </div>
              )}

              <div className="w-full max-w-[340px]">
                <BlochSphere
                  state={{ vector: v }}
                  sourceLabel={`Qubit ${sel}`}
                  showDetails={false}
                />
              </div>

              <div className="mt-3 text-xs font-mono text-text-muted grid grid-cols-3 gap-4 w-full max-w-[340px] text-center">
                <span>x {v.x.toFixed(3)}</span>
                <span>y {v.y.toFixed(3)}</span>
                <span>z {v.z.toFixed(3)}</span>
              </div>
            </div>
          )
        })()
      )}
    </div>
  )
}

export default function VizDock({ circuit, sim, onExport }) {
  const isMulti = circuit.numQubits > 1
  const vizAccent = SECTION.viz.accent
  const exportAccent = SECTION.export.accent
  const hasData = sim && Object.keys(sim.probs || {}).length > 0

  // Default visualization depends on register size; user choice overrides.
  const [pref, setPref] = useState(null)
  const tab = pref || (isMulti ? 'qsphere' : 'bloch')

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <Panel
        title="Visualizations"
        subtitle={subtitle}
        accent={vizAccent}
        toolbar={<Tabs tabs={TABS} value={tab} onChange={setPref} accent={SECTION.viz} />}
        className="h-[440px]"
      >
        <div className="flex-1 min-h-0 overflow-y-auto pr-1 -mr-1">
          {tab === 'probs' && (
            <div className="h-full flex items-center justify-center">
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
              <div className="flex justify-center items-center h-full">
                <div className="w-full max-w-[320px]">
                  <BlochSphere state={{ vector: sim?.reducedStates?.[0] || { x: 0, y: 0, z: 1 } }} sourceLabel="Qubit 0" showDetails={false} />
                </div>
              </div>
            )
          )}

          {tab === 'qsphere' && (
            hasData ? (
              <QSphere amplitudes={sim?.amplitudes || {}} numQubits={circuit.numQubits} />
            ) : (
              <div className="text-sm text-text-muted py-12 text-center border border-dashed border-border rounded-xl">
                Add gates to populate the Q-sphere.
              </div>
            )
          )}
        </div>
      </Panel>

      <Panel
        title="Export Code"
        subtitle="Copy this exact circuit, or open it in the IDE compiler."
        accent={exportAccent}
      >
        <CodePanel circuit={circuit} onExport={onExport} />
      </Panel>
    </div>
  )
}