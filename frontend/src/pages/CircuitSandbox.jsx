import { useState, useMemo, useEffect, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CircuitBoard, Wand2, Undo2, Redo2, Trash2, Zap, Minus, Plus,
  PanelLeftClose, PanelLeftOpen, Dices, Sparkle, X,
} from 'lucide-react'
import {
  emptyCircuit, placeNewGate, moveGate as moveGateModel, removeGate, updateGate,
  setInit, setNumQubits, autoArrange, optimizeCircuit, maxColumn, gateSpan, findFreeColumn,
  MIN_QUBITS, MAX_QUBITS,
} from '../lib/quantum/circuitModel.js'
import { readSharedCircuit } from '../lib/quantum/persistence.js'
import { INIT_ORDER } from '../lib/quantum/gates.js'
import { TEMPLATES } from '../lib/quantum/templates.js'
import { simulate } from '../lib/quantum/simulator.js'
import GatePalette from '../components/circuit/GatePalette.jsx'
import CircuitCanvas from '../components/circuit/CircuitCanvas.jsx'
import GateInspector from '../components/circuit/GateInspector.jsx'
import VizDock from '../components/circuit/VizDock.jsx'
import ExportPanel from '../components/circuit/ExportPanel.jsx'
import StatsPanel from '../components/circuit/StatsPanel.jsx'
import ValidationPanel from '../components/circuit/ValidationPanel.jsx'
import TemplatesMenu from '../components/circuit/TemplatesMenu.jsx'
import ProjectMenu from '../components/circuit/ProjectMenu.jsx'

function initialCircuit() {
  let c = emptyCircuit(3)
  c = placeNewGate(c, 'H', 0, 0)
  c = placeNewGate(c, 'CX', 1, 1)
  return c
}

export default function CircuitSandbox() {
  const navigate = useNavigate()
  // Seed from a shared circuit in the URL (?c=...) if present, else the default.
  const [circuit, setCircuitRaw] = useState(() => {
    const shared = readSharedCircuit()
    return shared && shared.gates?.length ? shared : initialCircuit()
  })
  const [past, setPast] = useState([])
  const [future, setFuture] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [paletteOpen, setPaletteOpen] = useState(true)
  const [shotTick, setShotTick] = useState(0)
  // One-shot message for actions that change the circuit out from under the
  // user (Optimize, Arrange, template load). Cleared by the next edit.
  const [notice, setNotice] = useState(null)

  const commit = useCallback((next) => {
    setPast(p => [...p.slice(-49), circuit])
    setFuture([])
    setCircuitRaw(next)
    setNotice(null)
  }, [circuit])

  const undo = useCallback(() => {
    if (!past.length) return
    setFuture(f => [circuit, ...f])
    setCircuitRaw(past[past.length - 1])
    setPast(p => p.slice(0, -1))
    setNotice(null)
  }, [past, circuit])

  const redo = useCallback(() => {
    if (!future.length) return
    setPast(p => [...p, circuit])
    setCircuitRaw(future[0])
    setFuture(f => f.slice(1))
    setNotice(null)
  }, [future, circuit])

  // shotTick has no bearing on the circuit itself — it exists purely to force a
  // fresh Math.random() draw for Measure gates when the user asks to re-roll.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sim = useMemo(() => simulate(circuit), [circuit, shotTick])
  const selectedGate = circuit.gates.find(g => g.id === selectedId) || null
  const hasMeasurements = circuit.gates.some(g => g.type === 'MEASURE')

  const dropNewGate = useCallback((type, row, col) => {
    const next = placeNewGate(circuit, type, row, col)
    if (next === circuit) return
    commit(next)
    setSelectedId(next.gates[next.gates.length - 1].id)
  }, [circuit, commit])

  const appendGate = useCallback((type) => {
    dropNewGate(type, 0, maxColumn(circuit) + 1)
  }, [circuit, dropNewGate])

  const handleMove = useCallback((id, row, col, grabRow) => {
    commit(moveGateModel(circuit, id, row, col, grabRow))
  }, [circuit, commit])

  const handleDelete = useCallback((id) => {
    commit(removeGate(circuit, id))
    setSelectedId(s => (s === id ? null : s))
  }, [circuit, commit])

  const cycleInit = useCallback((row) => {
    const cur = circuit.inits[row]
    const next = INIT_ORDER[(INIT_ORDER.indexOf(cur) + 1) % INIT_ORDER.length]
    commit(setInit(circuit, row, next))
  }, [circuit, commit])

  const applyWireChange = useCallback((id, patch) => {
    let next = updateGate(circuit, id, patch)
    const g = next.gates.find(x => x.id === id)
    const col = findFreeColumn(next, gateSpan(g), g.column, id)
    next = updateGate(next, id, { column: col })
    commit(next)
  }, [circuit, commit])

  const setControl = useCallback((id, idx, value) => {
    const g = circuit.gates.find(x => x.id === id)
    const controls = [...g.controls]
    controls[idx] = value
    applyWireChange(id, { controls })
  }, [circuit, applyWireChange])

  const setTarget = useCallback((id, idx, value) => {
    const g = circuit.gates.find(x => x.id === id)
    const targets = [...g.targets]
    targets[idx] = value
    applyWireChange(id, { targets })
  }, [circuit, applyWireChange])

  // Dragging the angle slider fires onChange continuously; pushing every tick
  // onto the undo stack would make Ctrl+Z step one degree at a time. Instead
  // the pre-drag circuit is captured once and pushed as a single undo step
  // when the drag ends (paramDragStart/paramDragEnd, wired to pointer up/down).
  const paramBaseline = useRef(null)

  const setParam = useCallback((id, value) => {
    setCircuitRaw(c => updateGate(c, id, { params: [value] }))
  }, [])

  const paramDragStart = useCallback(() => {
    // Guard against key-repeat re-arming the baseline mid-hold, which would
    // shrink the eventual undo step down to just the last tick.
    if (paramBaseline.current == null) paramBaseline.current = circuit
  }, [circuit])

  const paramDragEnd = useCallback(() => {
    const baseline = paramBaseline.current
    paramBaseline.current = null
    if (!baseline || baseline === circuit) return
    setPast(p => [...p.slice(-49), baseline])
    setFuture([])
  }, [circuit])

  const handleLoadTemplate = useCallback((tpl, label) => {
    commit(tpl)
    setSelectedId(null)
    if (label) setNotice(`Loaded ${label}. Ctrl+Z returns to your circuit.`)
  }, [commit])

  const handleAutoArrange = useCallback(() => {
    const next = autoArrange(circuit)
    commit(next)
    const before = maxColumn(circuit) + 1
    const after = maxColumn(next) + 1
    setNotice(
      after < before
        ? `Arranged: packed ${before} steps into ${after}.`
        : 'Arranged — gates were already packed as tightly as they can be.',
    )
  }, [circuit, commit])

  // Optimize rewrites the user's circuit — H·H vanishes, two RZs become one.
  // Doing that silently is indistinguishable from losing your work, so it
  // reports what it removed and the note stays until the next edit.
  const handleOptimize = useCallback(() => {
    const { circuit: next, removed } = optimizeCircuit(circuit)
    commit(next)
    setSelectedId(null)
    setNotice(
      removed === 0
        ? 'Nothing to cancel — no inverse pairs or mergeable rotations here.'
        : `Optimized: ${removed} gate${removed === 1 ? '' : 's'} cancelled or merged. Ctrl+Z restores them.`,
    )
  }, [circuit, commit])

  // An empty canvas used to offer nothing but instructions. Drag-and-drop is
  // the thing a first-time visitor is least sure of, so the empty state now
  // hands them a working circuit in one click and lets them take it apart.
  const handleQuickStart = useCallback(() => {
    const tpl = TEMPLATES.find(t => t.id === 'bell')
    if (tpl) handleLoadTemplate(tpl.make(), tpl.label)
  }, [handleLoadTemplate])

  const handleClear = useCallback(() => {
    commit({ ...circuit, gates: [] })
    setSelectedId(null)
  }, [circuit, commit])

  const changeQubits = useCallback((delta) => {
    commit(setNumQubits(circuit, circuit.numQubits + delta))
    setSelectedId(null)
  }, [circuit, commit])

  useEffect(() => {
    function onKey(e) {
      const tag = e.target.tagName
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault()
        handleDelete(selectedId)
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault()
        undo()
      } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
        e.preventDefault()
        redo()
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedId, handleDelete, undo, redo])

  const handleExport = (code, sdk) => navigate('/compiler', { state: { code, sdk } })

  return (
    <div className="sandbox-page max-w-[1880px] mx-auto px-4 md:px-8 pt-7 pb-10">
      <header className="cs-head">
        <p className="cs-eyebrow">
          <CircuitBoard size={13} /> Circuit Studio
        </p>

        <h1 className="cs-title">Build, simulate, and read a quantum circuit</h1>

        <p className="cs-summary">
          Place gates on the wires and the state is recomputed on every edit. Below the
          composer, the same circuit is reported four ways — as outcome probabilities, as a
          statevector, on the Bloch sphere, and on the Q-sphere — then transcribed into
          Qiskit, Cirq, PennyLane, or OpenQASM.
        </p>
      </header>

      <StatsPanel circuit={circuit} sim={sim} />

      <div className={`cs-layout${paletteOpen ? '' : ' is-collapsed'}`}>
        {paletteOpen && (
          <aside className="cs-panel cs-rail">
            <div className="cs-panel-head">
              <div className="cs-panel-heading">
                {/* No sub-line: the legend at the foot of the rail already
                    says how tiles are placed, and a wrapped two-line caption
                    here just pushed the first gate group further down. */}
                <h2 className="cs-panel-title">Gate Palette</h2>
              </div>

              <button
                className="cs-btn is-icon"
                onClick={() => setPaletteOpen(false)}
                title="Hide palette"
                aria-label="Hide palette"
              >
                <PanelLeftClose size={14} />
              </button>
            </div>

            <div className="cs-panel-body">
              <GatePalette numQubits={circuit.numQubits} onAppend={appendGate} />
            </div>
          </aside>
        )}

        <section className="cs-panel cs-composer-col cs-numbered-panel">
            <div className="cs-panel-head">
              <div className="cs-panel-heading">
                <h2 className="cs-panel-title">Composer</h2>
                <p className="cs-panel-sub">
                  Drag to place · click to edit · Del removes
                </p>
              </div>

              {/* Load/save live on the title row rather than the toolbar: they
                  act on the whole document, not on the gates, and the title row
                  was otherwise empty while the toolbar was overflowing. */}
              <div className="cs-panel-actions">
                <TemplatesMenu onLoad={handleLoadTemplate} />
                <ProjectMenu circuit={circuit} onLoad={handleLoadTemplate} />
              </div>
            </div>

            {/* One control row. The qubit stepper used to live in the panel head,
                which cost a whole extra band of chrome above a canvas that is
                itself only ~240px tall. Everything that acts on the circuit now
                sits on the same line as everything else that acts on it. */}
            <div className="cs-toolbar">
              {!paletteOpen && (
                <>
                  <button className="cs-btn is-icon" onClick={() => setPaletteOpen(true)} title="Show palette" aria-label="Show palette">
                    <PanelLeftOpen size={13} />
                  </button>
                  <span className="cs-toolbar-rule" />
                </>
              )}

              <div className="cs-stepper">
                <span className="cs-stepper-label">Qubits</span>
                <button
                  onClick={() => changeQubits(-1)}
                  disabled={circuit.numQubits <= MIN_QUBITS}
                  title="Remove a qubit wire"
                  aria-label="Remove a qubit wire"
                >
                  <Minus size={13} />
                </button>
                <span className="cs-stepper-value">{circuit.numQubits}</span>
                <button
                  onClick={() => changeQubits(1)}
                  disabled={circuit.numQubits >= MAX_QUBITS}
                  title="Add a qubit wire"
                  aria-label="Add a qubit wire"
                >
                  <Plus size={13} />
                </button>
              </div>

              <span className="cs-toolbar-rule" />

              <div className="cs-group">
                <button
                  className="cs-btn is-icon"
                  onClick={undo}
                  disabled={!past.length}
                  aria-label="Undo"
                  title={`Undo (Ctrl+Z) — ${past.length} step${past.length === 1 ? '' : 's'}`}
                >
                  <Undo2 size={13} />
                </button>
                <button
                  className="cs-btn is-icon"
                  onClick={redo}
                  disabled={!future.length}
                  aria-label="Redo"
                  title={`Redo (Ctrl+Y) — ${future.length} step${future.length === 1 ? '' : 's'}`}
                >
                  <Redo2 size={13} />
                </button>
              </div>

              <div className="cs-group">
                <button className="cs-btn" onClick={handleAutoArrange} title="Tidy gate spacing">
                  <Wand2 size={13} /> Arrange
                </button>
                <button className="cs-btn" onClick={handleOptimize} title="Cancel inverse pairs & merge rotations">
                  <Zap size={13} /> Optimize
                </button>
              </div>

              {hasMeasurements && (
                <button
                  className="cs-btn"
                  onClick={() => setShotTick(t => t + 1)}
                  title="Measurement is random — draw a fresh shot"
                >
                  <Dices size={13} /> Re-roll
                </button>
              )}

              <span className="cs-toolbar-spacer" />

              <button
                className="cs-btn is-icon is-danger"
                onClick={handleClear}
                disabled={!circuit.gates.length}
                aria-label="Clear circuit"
                title="Remove every gate"
              >
                <Trash2 size={13} />
              </button>
            </div>

            <CircuitCanvas
              circuit={circuit}
              sim={sim}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onDropNewGate={dropNewGate}
              onMoveGate={handleMove}
              onCycleInit={cycleInit}
              onDeleteGate={handleDelete}
              onQuickStart={handleQuickStart}
            />

            {selectedGate && (
              <GateInspector
                circuit={circuit}
                gate={selectedGate}
                onSetControl={setControl}
                onSetTarget={setTarget}
                onSetParam={setParam}
                onParamDragStart={paramDragStart}
                onParamDragEnd={paramDragEnd}
                onDelete={handleDelete}
              />
            )}

            {notice && (
              <div className="cs-notes">
                <div className="cs-note is-info">
                  <Sparkle size={14} />
                  <span>{notice}</span>
                  <button
                    className="cs-note-dismiss"
                    onClick={() => setNotice(null)}
                    aria-label="Dismiss"
                    title="Dismiss"
                  >
                    <X size={12} />
                  </button>
                </div>
              </div>
            )}

            <ValidationPanel circuit={circuit} sim={sim} />
        </section>

        <VizDock circuit={circuit} sim={sim} />
        <ExportPanel circuit={circuit} onExport={handleExport} />
      </div>
    </div>
  )
}
