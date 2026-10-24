// Circuit block: import a circuit built in the Composer (Sandbox) and render it
// read-only inside the note, with a deep link back to the Composer for editing.
//
// The interop contract is the portable `qcircuit.json@1` form (see
// lib/quantum/persistence). The block stores that JSON inline so the note is
// self-contained; it never reaches into the Composer's internals.
//
// Import lists both homes a saved circuit can have: this browser's Sandbox
// projects and the circuits saved to the account, which follow the reader to
// another device. Simulate runs the circuit in place with the same engine as
// the Sandbox and can drop the result into the note as a plot block.

import { useState, useRef, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Cpu, Download, Upload, ExternalLink, ChevronDown, Trash2, Play, BarChart3 } from 'lucide-react'
import { listCircuits } from '../../lib/savedCircuits.js'
import { circuitOutcomes, OUTCOME_SHOTS } from '../../lib/quantum/outcomes.js'
import { parsePlotData, probsToPlotData, countsToPlotData } from '../../lib/notebook/plotData.js'
import PlotSvg from './PlotSvg.jsx'
import {
  listProjects,
  loadProject,
  circuitFromJSON,
  circuitToPortable,
  portableToCircuit,
  encodeShare,
} from '../../lib/quantum/persistence.js'
import NotebookCircuitView from './NotebookCircuitView.jsx'
import { CODEGEN } from '../../lib/quantum/codegen.js'
import { maxColumn } from '../../lib/quantum/circuitModel.js'

// Stored circuit JSON can be malformed (hand-edited note, a bad import, an older
// schema). Never let that throw during render — it would blank the whole note.
function safePortableToCircuit(data) {
  try {
    return data ? portableToCircuit(data) : null
  } catch {
    return null
  }
}

const SIM_SHOTS = OUTCOME_SHOTS

// The circuit's outcome distribution, exact or sampled by the Sandbox's own
// rule (lib/quantum/outcomes.js), as plot-block text.
function simulateForNote(circuit) {
  const out = circuitOutcomes(circuit)
  return out.kind === 'counts'
    ? { kind: 'counts', data: countsToPlotData([{ name: 'count', counts: out.counts }]), shots: out.shots }
    : { kind: 'probs', data: probsToPlotData(out.probs) }
}

export default function CircuitBlock({ block, onChange, onCreateCode, onAddPlot }) {
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [error, setError] = useState('')
  const [simOpen, setSimOpen] = useState(false)
  const fileRef = useRef(null)

  const circuit = safePortableToCircuit(block.data)
  const unreadable = Boolean(block.data) && !circuit
  const projects = listProjects()

  // Account circuits, fetched when the menu opens. A failure is shown, not
  // swallowed: an empty list would read as "you have none".
  const [account, setAccount] = useState({ state: 'idle', rows: [], error: '' })
  useEffect(() => {
    if (!menuOpen) return undefined
    let cancelled = false
    listCircuits()
      .then((rows) => { if (!cancelled) setAccount({ state: 'ready', rows, error: '' }) })
      .catch((err) => { if (!cancelled) setAccount({ state: 'error', rows: [], error: err.message || 'Could not load your saved circuits.' }) })
    return () => { cancelled = true }
  }, [menuOpen])

  const sim = useMemo(() => {
    if (!simOpen || !circuit) return null
    try {
      return simulateForNote(circuit)
    } catch {
      return { error: 'This circuit could not be simulated here. Open it in the Sandbox instead.' }
    }
  }, [simOpen, circuit])

  function addSimulationAsPlot() {
    if (!sim?.data) return
    onAddPlot?.({
      kind: 'bar',
      data: sim.data,
      title: `${block.name || 'Circuit'}, ${sim.kind === 'counts' ? `${SIM_SHOTS} shots` : 'exact probabilities'}`,
      xLabel: 'outcome',
      yLabel: sim.kind === 'counts' ? 'count' : 'probability',
      yFrom: 'zero',
    })
  }

  function importModel(model, source, name) {
    if (!model || !model.gates) {
      setError('That circuit could not be read.')
      return
    }
    setError('')
    onChange({ data: circuitToPortable(model), source, name: name || block.name })
    setMenuOpen(false)
  }

  function importProject(name) {
    const model = loadProject(name)
    if (!model) {
      setError(`Project "${name}" could not be loaded.`)
      return
    }
    importModel(model, 'composer-import', name)
  }

  function handleFile(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const model = circuitFromJSON(String(reader.result))
        importModel(model, 'composer-import', file.name.replace(/\.json$/i, ''))
      } catch {
        setError('Invalid circuit file. Export it from the Circuit Sandbox first.')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  function openInComposer() {
    if (!circuit) {
      navigate('/sandbox')
      return
    }
    navigate(`/sandbox?c=${encodeShare(circuit)}`)
  }

  const gateCount = circuit ? circuit.gates.length : 0
  const depth = circuit ? maxColumn(circuit) + 1 : 0

  function createCodeBlock() {
    if (circuit) onCreateCode?.({ framework: 'qiskit', code: CODEGEN.qiskit(circuit) })
  }

  function exportJson() {
    if (!block.data) return
    const blob = new Blob([JSON.stringify(block.data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${(block.name || 'circuit').replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'circuit'}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="nb-circuit">
      <div className="nb-circuit-toolbar">
        <span className="nb-circuit-tag">
          <Cpu size={13} /> Circuit
        </span>

        {circuit && (
          <input
            className="nb-circuit-name"
            value={block.name || ''}
            onChange={(e) => onChange({ name: e.target.value })}
            placeholder="Name this circuit…"
          />
        )}

        <div className="nb-code-toolbar-spacer" />

        <div className="nb-fw-wrap">
          <button className="nb-code-icon-btn" onClick={() => setMenuOpen((o) => !o)} aria-haspopup="menu" aria-expanded={menuOpen}>
            <Download size={13} /> Import <ChevronDown size={12} />
          </button>
          {menuOpen && (
            <div className="nb-fw-menu nb-import-menu" role="menu" onMouseLeave={() => setMenuOpen(false)}>
              <button className="nb-fw-item" onClick={() => fileRef.current?.click()}>
                <Upload size={12} /> Upload JSON file…
              </button>
              <div className="nb-import-divider">Saved to your account</div>
              {account.state === 'idle' && <div className="nb-import-empty" role="status">Loading your circuits.</div>}
              {account.state === 'error' && <div className="nb-import-empty nb-import-error" role="alert">{account.error}</div>}
              {account.state === 'ready' && account.rows.length === 0 && (
                <div className="nb-import-empty">None yet. Save a circuit to your account from the Sandbox.</div>
              )}
              {account.rows.map((row) => (
                <button key={row.id} className="nb-fw-item" onClick={() => importModel(row.circuit, 'composer-import', row.name)}>
                  {row.name}
                </button>
              ))}
              <div className="nb-import-divider">Saved in this browser</div>
              {projects.map((name) => (
                <button key={name} className="nb-fw-item" onClick={() => importProject(name)}>
                  {name}
                </button>
              ))}
              {projects.length === 0 && <div className="nb-import-empty">No projects saved in this browser.</div>}
            </div>
          )}
        </div>

        <button className="nb-code-icon-btn" onClick={openInComposer} title="This block is read-only. Open the circuit in the Sandbox to edit it.">
          <ExternalLink size={13} aria-hidden="true" /> Open in Sandbox
        </button>

        {circuit && (
          <button
            className={`nb-code-icon-btn${simOpen ? ' is-on' : ''}`}
            onClick={() => setSimOpen((o) => !o)}
            aria-pressed={simOpen}
            title="Simulate this circuit here and show its outcome distribution"
          >
            <Play size={13} aria-hidden="true" /> Simulate
          </button>
        )}

        {circuit && (
          <button className="nb-code-icon-btn nb-circuit-to-code" onClick={createCodeBlock} title="Create a runnable Qiskit block from this circuit">
            <Cpu size={13} /> Create code
          </button>
        )}

        {/* Keyed off `data`, not `circuit`, so an unreadable circuit can still be cleared. */}
        {block.data && (
          <button className="nb-code-icon-btn" onClick={() => onChange({ data: null, name: '' })} title="Clear circuit" aria-label="Clear circuit">
            <Trash2 size={13} />
          </button>
        )}

        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={handleFile} />
      </div>

      {error && <p className="nb-circuit-error">{error}</p>}

      {unreadable && (
        <p className="nb-circuit-error">
          This circuit&apos;s saved data couldn&apos;t be read. Import it again, or clear the block to start over.
        </p>
      )}

      {circuit ? (
        <>
          <NotebookCircuitView circuit={circuit} />
          <div className="nb-circuit-stats">
            <span className="nb-circuit-stat"><strong>{circuit.numQubits}</strong> qubit{circuit.numQubits === 1 ? '' : 's'}</span>
            <span className="nb-circuit-stat"><strong>{gateCount}</strong> gate{gateCount === 1 ? '' : 's'}</span>
            <span className="nb-circuit-stat"><strong>{depth}</strong> depth</span>
            {block.source === 'composer-import' && <span className="nb-circuit-stat nb-circuit-stat-muted">imported</span>}
            <button className="nb-circuit-stat-action" onClick={exportJson} title="Export circuit JSON">
              <Download size={12} /> Export
            </button>
          </div>
          {sim && (
            <div className="nb-circuit-sim">
              {sim.error ? (
                <p className="nb-circuit-error">{sim.error}</p>
              ) : (
                <>
                  <PlotSvg
                    parsed={parsePlotData(sim.data)}
                    kind="bar"
                    title={sim.kind === 'counts'
                      ? `${sim.shots.toLocaleString()} shots (an outcome changes what runs next, so this is sampled)`
                      : 'Exact outcome probabilities'}
                    xLabel="outcome"
                    yLabel={sim.kind === 'counts' ? 'count' : 'probability'}
                  />
                  {onAddPlot && (
                    <button className="nb-code-icon-btn" onClick={addSimulationAsPlot}>
                      <BarChart3 size={13} aria-hidden="true" /> Add to the note as a plot
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </>
      ) : (
        <button className="nb-circuit-empty" onClick={() => setMenuOpen(true)}>
          <Cpu size={26} />
          <span>Import a circuit from the Circuit Sandbox</span>
          <span className="nb-circuit-empty-sub">Upload an exported JSON file, or pick a saved Sandbox project.</span>
        </button>
      )}
    </div>
  )
}
