import { useState, useMemo, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Sparkles, Wand2, Undo2, Redo2, Trash2, Zap,
  PanelLeftClose, PanelLeftOpen,
} from 'lucide-react'
import { Button, IconButton, Panel, Stepper, Segmented } from '../components/ui'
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
import { SECTION } from '../components/circuit/sectionStyle.js'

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
    <div className="sandbox-page sandbox-lock-layout max-w-[1640px] mx-auto px-4 md:px-8 pt-7 pb-6">
      <div className="sandbox-hero pb-5 mb-6">
        <span className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 mb-2" style={{ color: SECTION.circuit.accent }}>
          <Sparkles size={13} /> Build • Simulate • Visualize
        </span>

        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-text-primary">
          Quantum Circuit Studio
        </h1>

        <p className="text-text-secondary mt-2 max-w-2xl text-[15px] leading-relaxed">
          Drag gates onto the wires to build a circuit. State updates live — inspect probabilities,
          Bloch spheres, the Q-sphere, and export to Qiskit, Cirq, or PennyLane.
        </p>
      </div>

      <div className="mb-6">
        <StatsPanel circuit={circuit} sim={sim} />
      </div>

      <div className={`grid grid-cols-1 gap-6 items-start ${paletteOpen ? 'xl:grid-cols-[280px_minmax(0,1fr)]' : ''}`}>
          {paletteOpen ? (
            <aside className="flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: SECTION.circuit.accent }}>
                  Gate Palette
                </h3>
                <IconButton
                  icon={PanelLeftClose}
                  label="Hide palette"
                  variant="soft"
                  iconSize={17}
                  onClick={() => setPaletteOpen(false)}
                />
              </div>

              <p className="text-xs text-text-muted mb-4 leading-relaxed">
                Drag a gate onto a wire, or click to append it.
              </p>

              <GatePalette numQubits={circuit.numQubits} onAppend={appendGate} />
            </aside>
          ) : null}

        <section className="min-w-0">
          {!paletteOpen && (
            <Button
              onClick={() => setPaletteOpen(true)}
              leftIcon={PanelLeftOpen}
              className="mb-4"
            >
              Show Gate Palette
            </Button>
          )}

          <div className="sandbox-main-stack">
            <Panel
              accent={SECTION.circuit.accent}
              title="Circuit Composer"
              subtitle="Drag to place · click a gate to edit · Del to remove"
              actions={
                <Stepper
                  label="Qubits"
                  value={circuit.numQubits}
                  min={1}
                  max={6}
                  onDecrement={() => changeQubits(-1)}
                  onIncrement={() => changeQubits(1)}
                  decLabel="Remove a qubit wire"
                  incLabel="Add a qubit wire"
                />
              }
            >
              <div className="my-4 h-px bg-border/60" />

              <div className="flex flex-wrap items-center gap-2">
                <Segmented>
                  <Button
                    variant="ghost"
                    size="sm"
                    leftIcon={Undo2}
                    onClick={undo}
                    disabled={!past.length}
                    title={`Undo (Ctrl+Z) — ${past.length} step${past.length === 1 ? '' : 's'}`}
                  >
                    Undo
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    leftIcon={Redo2}
                    onClick={redo}
                    disabled={!future.length}
                    title={`Redo (Ctrl+Y) — ${future.length} step${future.length === 1 ? '' : 's'}`}
                  >
                    Redo
                  </Button>
                </Segmented>

                <TemplatesMenu onLoad={handleLoadTemplate} />

                <ProjectMenu circuit={circuit} onLoad={handleLoadTemplate} />

                <Button leftIcon={Wand2} onClick={handleAutoArrange} title="Tidy gate spacing">
                  Auto Arrange
                </Button>

                <Button leftIcon={Zap} onClick={handleOptimize} title="Cancel inverse pairs & merge rotations">
                  Optimize
                </Button>

                <div className="flex-1 min-w-0" />

                <Button variant="danger" leftIcon={Trash2} onClick={handleClear} title="Clear circuit">
                  Clear
                </Button>
              </div>
            </Panel>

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
          </div>

          <div className="sandbox-viz-section">
            <VizDock circuit={circuit} sim={sim} onExport={handleExport} />
          </div>
        </section>
      </div>
    </div>
  )
}
