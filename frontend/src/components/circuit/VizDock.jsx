import { useState } from 'react'
import { Globe, Sparkles, Grid3x3 } from 'lucide-react'
import BlochSphere from '../BlochSphere.jsx'
import ProbabilityGraph from './ProbabilityGraph.jsx'
import QSphere from './QSphere.jsx'
import CodePanel from './CodePanel.jsx'

function Panel({ title, subtitle, toolbar, children, className = '' }) {
  return (
    <div className={`soft-panel p-5 md:p-6 flex flex-col ${className}`}>
      <div className="mb-3 shrink-0">
        <h3 className="font-bold text-text-primary text-base">{title}</h3>
        {subtitle && <p className="text-sm text-text-muted mt-0.5">{subtitle}</p>}
        {toolbar && <div className="mt-2">{toolbar}</div>}
      </div>

      <div className="flex-1 min-h-0 flex flex-col">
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

// Qubit selector tab. Module-scoped so it isn't recreated each render.
function Tab({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`text-xs font-bold px-2.5 py-1.5 rounded-lg transition-all ${active
          ? 'bg-accent text-text-inverse shadow-sm'
          : 'text-text-secondary hover:bg-surface-muted'
        }`}
    >
      {children}
    </button>
  )
}

// Visualization-mode toggle button. Module-scoped (see Tab).
function SegBtn({ active, onClick, icon: Icon, children }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${active
          ? 'bg-accent text-text-inverse shadow-sm'
          : 'text-text-secondary hover:bg-surface-muted'
        }`}
    >
      <Icon size={13} />
      {children}
    </button>
  )
}

function BlochNavigator({ circuit, reducedStates }) {
  const n = circuit.numQubits
  const [sel, setSel] = useState(0)

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-wrap items-center gap-1 bg-surface-soft p-1 rounded-xl border border-border mb-3 self-start">
        {Array.from({ length: n }).map((_, q) => (
          <Tab key={q} active={sel === q} onClick={() => setSel(q)}>Q{q}</Tab>
        ))}
        <Tab active={sel === 'all'} onClick={() => setSel('all')}>All</Tab>
      </div>

      {sel === 'all' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 overflow-y-auto pr-1">
          {Array.from({ length: n }).map((_, q) => {
            const v = reducedStates?.[q] || { x: 0, y: 0, z: 1 }
            const { mixed } = blochInfo(v)

            return (
              <div
                key={q}
                className="p-4 border border-border/70 rounded-2xl bg-[#141210] flex flex-col items-center"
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
  const [pref, setPref] = useState(null)

  const mode = pref || (isMulti ? 'qsphere' : 'bloch')
  const hasData = sim && Object.keys(sim.probs || {}).length > 0

  const toggle = (
    <div className="inline-flex items-center gap-1 bg-surface-soft p-1 rounded-xl border border-border">
      <SegBtn active={mode === 'qsphere'} onClick={() => setPref('qsphere')} icon={Sparkles}>
        Q-sphere
      </SegBtn>

      <SegBtn active={mode === 'bloch'} onClick={() => setPref('bloch')} icon={isMulti ? Grid3x3 : Globe}>
        {isMulti ? `Bloch ×${circuit.numQubits}` : 'Bloch'}
      </SegBtn>
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
        <Panel
          title="State Probabilities"
          subtitle="Measurement outcome distribution over the basis states."
          className="h-[390px]"
        >
          <div className="flex-1 min-h-0 overflow-auto flex items-center justify-center">
            <ProbabilityGraph
              probs={sim?.probs || {}}
              amplitudes={sim?.amplitudes || {}}
              numQubits={circuit.numQubits}
            />
          </div>
        </Panel>

        <Panel
          title="State Visualization"
          subtitle={
            mode === 'qsphere'
              ? 'Amplitude magnitude and phase across basis states.'
              : isMulti
                ? 'Per-qubit reduced states.'
                : 'Single-qubit state on the Bloch sphere.'
          }
          toolbar={toggle}
          className="h-[390px]"
        >
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 -mr-1">
            {mode === 'qsphere' ? (
              hasData ? (
                <QSphere
                  amplitudes={sim?.amplitudes || {}}
                  numQubits={circuit.numQubits}
                />
              ) : (
                <div className="text-sm text-text-muted py-12 text-center border border-dashed border-border rounded-xl">
                  Add gates to populate the Q-sphere.
                </div>
              )
            ) : isMulti ? (
              <BlochNavigator circuit={circuit} reducedStates={sim?.reducedStates} />
            ) : (
              <div className="flex justify-center items-center h-full">
                <div className="w-full max-w-[320px]">
                  <BlochSphere
                    state={{
                      vector: sim?.reducedStates?.[0] || { x: 0, y: 0, z: 1 },
                    }}
                    sourceLabel="Qubit 0"
                    showDetails={false}
                  />
                </div>
              </div>
            )}
          </div>
        </Panel>
      </div>

      <Panel
        title="Export Code"
        subtitle="Copy this exact circuit, or open it in the IDE compiler."
      >
        <CodePanel circuit={circuit} onExport={onExport} />
      </Panel>
    </div>
  )
}