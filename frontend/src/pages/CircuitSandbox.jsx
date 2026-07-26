import { useState, useMemo, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CircuitBoard, Wand2, Undo2, Redo2, Trash2, Zap, Minus, Plus,
  PanelLeftClose, PanelLeftOpen,
} from 'lucide-react'
import {
  emptyCircuit, placeNewGate, moveGate as moveGateModel, removeGate, updateGate,
  setInit, setNumQubits, autoArrange, optimizeCircuit, maxColumn, gateSpan, findFreeColumn,
} from '../lib/quantum/circuitModel.js'
import { readSharedCircuit } from '../lib/quantum/persistence.js'
import { INIT_ORDER } from '../lib/quantum/gates.js'
import { simulate } from '../lib/quantum/simulator.js'
import GatePalette from '../components/circuit/GatePalette.jsx'
import CircuitCanvas from '../components/circuit/CircuitCanvas.jsx'
import GateInspector from '../components/circuit/GateInspector.jsx'
import VizDock from '../components/circuit/VizDock.jsx'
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

  const commit = useCallback((next) => {
    setPast(p => [...p.slice(-49), circuit])
    setFuture([])
    setCircuitRaw(next)
  }, [circuit])

  const undo = useCallback(() => {
    if (!past.length) return
    setFuture(f => [circuit, ...f])
    setCircuitRaw(past[past.length - 1])
    setPast(p => p.slice(0, -1))
  }, [past, circuit])

  const redo = useCallback(() => {
    if (!future.length) return
    setPast(p => [...p, circuit])
    setCircuitRaw(future[0])
    setFuture(f => f.slice(1))
  }, [future, circuit])

  const sim = useMemo(() => simulate(circuit), [circuit])
  const selectedGate = circuit.gates.find(g => g.id === selectedId) || null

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

  const setParam = useCallback((id, value) => {
    setCircuitRaw(c => updateGate(c, id, { params: [value] }))
  }, [])

  const handleLoadTemplate = useCallback((tpl) => {
    commit(tpl)
    setSelectedId(null)
  }, [commit])

  const handleAutoArrange = useCallback(() => {
    commit(autoArrange(circuit))
  }, [circuit, commit])

  const handleOptimize = useCallback(() => {
    commit(optimizeCircuit(circuit).circuit)
    setSelectedId(null)
  }, [circuit, commit])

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
    <div className="sandbox-page max-w-[1560px] mx-auto px-4 md:px-8 pt-7 pb-10">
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
                <h2 className="cs-panel-title">Gate Palette</h2>
                <p className="cs-panel-sub">Drag onto a wire, or click to append. Hover for the operator.</p>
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

        <div className="cs-column">
          <section className="cs-panel">
            <div className="cs-panel-head">
              <div className="cs-panel-heading">
                <h2 className="cs-panel-title">Composer</h2>
                <p className="cs-panel-sub">
                  Drag to place · click a gate to edit it · Del removes · Ctrl+Z undoes
                </p>
              </div>

              <div className="cs-panel-actions">
                <div className="cs-stepper">
                  <span className="cs-stepper-label">Qubits</span>
                  <button
                    onClick={() => changeQubits(-1)}
                    disabled={circuit.numQubits <= 1}
                    title="Remove a qubit wire"
                    aria-label="Remove a qubit wire"
                  >
                    <Minus size={13} />
                  </button>
                  <span className="cs-stepper-value">{circuit.numQubits}</span>
                  <button
                    onClick={() => changeQubits(1)}
                    disabled={circuit.numQubits >= 6}
                    title="Add a qubit wire"
                    aria-label="Add a qubit wire"
                  >
                    <Plus size={13} />
                  </button>
                </div>
              </div>
            </div>

            <div className="cs-toolbar">
              {!paletteOpen && (
                <>
                  <button className="cs-btn" onClick={() => setPaletteOpen(true)}>
                    <PanelLeftOpen size={13} /> Palette
                  </button>
                  <span className="cs-toolbar-rule" />
                </>
              )}

              <div className="cs-group">
                <button
                  className="cs-btn"
                  onClick={undo}
                  disabled={!past.length}
                  title={`Undo (Ctrl+Z) — ${past.length} step${past.length === 1 ? '' : 's'}`}
                >
                  <Undo2 size={13} /> Undo
                </button>
                <button
                  className="cs-btn"
                  onClick={redo}
                  disabled={!future.length}
                  title={`Redo (Ctrl+Y) — ${future.length} step${future.length === 1 ? '' : 's'}`}
                >
                  <Redo2 size={13} /> Redo
                </button>
              </div>

              <span className="cs-toolbar-rule" />

              <div className="cs-group">
                <button className="cs-btn" onClick={handleAutoArrange} title="Tidy gate spacing">
                  <Wand2 size={13} /> Arrange
                </button>
                <button className="cs-btn" onClick={handleOptimize} title="Cancel inverse pairs & merge rotations">
                  <Zap size={13} /> Optimize
                </button>
              </div>

              <span className="cs-toolbar-rule" />

              <TemplatesMenu onLoad={handleLoadTemplate} />
              <ProjectMenu circuit={circuit} onLoad={handleLoadTemplate} />

              <span className="cs-toolbar-spacer" />

              <button
                className="cs-btn is-danger"
                onClick={handleClear}
                disabled={!circuit.gates.length}
                title="Remove every gate"
              >
                <Trash2 size={13} /> Clear
              </button>
            </div>

            <CircuitCanvas
              circuit={circuit}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onDropNewGate={dropNewGate}
              onMoveGate={handleMove}
              onCycleInit={cycleInit}
              onDeleteGate={handleDelete}
            />

            {selectedGate && (
              <GateInspector
                circuit={circuit}
                gate={selectedGate}
                onSetControl={setControl}
                onSetTarget={setTarget}
                onSetParam={setParam}
                onDelete={handleDelete}
              />
            )}

            <ValidationPanel circuit={circuit} sim={sim} />
          </section>

          <VizDock circuit={circuit} sim={sim} onExport={handleExport} />
        </div>
      </div>
    </div>
  )
}
