import { useState, useMemo, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Sparkles, Wand2, Undo2, Redo2, Plus, Minus, Trash2, Zap,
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

  const handleMove = useCallback((id, row, col) => {
    commit(moveGateModel(circuit, id, row, col))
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
    <div className="max-w-[1760px] mx-auto pb-16 px-6">
      <div className="border-b border-border pb-4 mt-5 mb-4">
        <span className="text-xs font-bold uppercase tracking-wider text-accent flex items-center gap-1.5 mb-2">
          <Sparkles size={13} /> Developer Playground
        </span>

        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-text-primary">
          Quantum Circuit Sandbox
        </h1>

        <p className="text-text-secondary mt-2 max-w-2xl text-[15px] leading-relaxed">
          Drag gates onto the wires to build a circuit. State updates live — inspect probabilities,
          Bloch spheres, the Q-sphere, and export to Qiskit, Cirq, or PennyLane.
        </p>
      </div>

      <div
        className={`grid grid-cols-1 gap-5 items-start transition-[grid-template-columns] duration-200 ${paletteOpen
            ? 'lg:grid-cols-[300px_minmax(0,1fr)]'
            : 'lg:grid-cols-[56px_minmax(0,1fr)]'
          }`}
      >
        {paletteOpen ? (
          <aside className="soft-panel p-5 flex flex-col lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] overflow-y-auto">
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-bold text-text-primary text-base">Gate Palette</h3>

              <button
                onClick={() => setPaletteOpen(false)}
                title="Collapse palette"
                className="w-7 h-7 rounded-lg flex items-center justify-center text-text-muted hover:bg-surface-muted hover:text-text-secondary transition-colors"
              >
                <PanelLeftClose size={15} />
              </button>
            </div>

            <p className="text-xs text-text-muted mb-4 leading-relaxed">
              Drag a gate onto a wire, or click to append it.
            </p>

            <div className="flex-1">
              <GatePalette numQubits={circuit.numQubits} onAppend={appendGate} />
            </div>

            <div className="mt-6 pt-5 border-t border-border rounded-xl bg-surface-soft/40 px-4 py-4">
              <p className="text-xs font-semibold text-text-secondary mb-1">Tip</p>
              <p className="text-xs text-text-muted leading-relaxed">
                Click any placed gate to edit its target, control qubits, or rotation angle.
                Drag a gate to move it, or press <span className="font-mono text-text-secondary">Del</span> to remove it.
              </p>
            </div>
          </aside>
        ) : (
          <aside className="soft-panel p-2 flex lg:flex-col items-center gap-2 lg:sticky lg:top-24">
            <button
              onClick={() => setPaletteOpen(true)}
              title="Show gate palette"
              className="w-10 h-10 rounded-xl flex items-center justify-center text-accent hover:bg-accent/10 transition-colors"
            >
              <PanelLeftOpen size={18} />
            </button>

            <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted lg:[writing-mode:vertical-rl] lg:rotate-180">
              Palette
            </span>
          </aside>
        )}

        <section className="min-w-0">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <StatsPanel circuit={circuit} sim={sim} />

            <div className="soft-panel p-4">
              <div className="mb-3">
                <h3 className="font-bold text-text-primary text-lg">
                  Circuit Composer
                </h3>

                <p className="text-sm text-text-muted mt-1">
                  Drag to place or move gates • Click a gate to edit • Del to remove
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1 bg-surface-soft p-1 rounded-xl border border-border">
                  <span className="text-xs font-semibold text-text-muted px-2">
                    Qubits
                  </span>

                  <button
                    onClick={() => changeQubits(-1)}
                    disabled={circuit.numQubits <= 1}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-text-secondary hover:bg-surface-muted disabled:opacity-30 transition-colors"
                  >
                    <Minus size={14} />
                  </button>

                  <span className="w-6 text-center text-sm font-bold text-text-primary">
                    {circuit.numQubits}
                  </span>

                  <button
                    onClick={() => changeQubits(1)}
                    disabled={circuit.numQubits >= 6}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-text-secondary hover:bg-surface-muted disabled:opacity-30 transition-colors"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                <div className="flex items-center gap-1 bg-surface-soft p-1 rounded-xl border border-border">
                  <button
                    onClick={undo}
                    disabled={!past.length}
                    title={`Undo (Ctrl+Z) — ${past.length} step${past.length === 1 ? '' : 's'}`}
                    className="h-9 px-3 rounded-lg flex items-center gap-2 text-sm font-semibold text-text-secondary hover:bg-surface-muted disabled:opacity-30 transition-colors"
                  >
                    <Undo2 size={15} />
                    Undo
                  </button>

                  <button
                    onClick={redo}
                    disabled={!future.length}
                    title={`Redo (Ctrl+Y) — ${future.length} step${future.length === 1 ? '' : 's'}`}
                    className="h-9 px-3 rounded-lg flex items-center gap-2 text-sm font-semibold text-text-secondary hover:bg-surface-muted disabled:opacity-30 transition-colors"
                  >
                    <Redo2 size={15} />
                    Redo
                  </button>
                </div>

                <TemplatesMenu onLoad={handleLoadTemplate} />

                <ProjectMenu circuit={circuit} onLoad={handleLoadTemplate} />

                <button
                  onClick={handleAutoArrange}
                  className="flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-xl border border-border bg-surface-soft text-text-secondary hover:bg-surface-muted transition-all"
                >
                  <Wand2 size={14} />
                  Auto Arrange
                </button>

                <button
                  onClick={handleOptimize}
                  title="Cancel inverse pairs & merge rotations"
                  className="flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-xl border border-border bg-surface-soft text-text-secondary hover:bg-surface-muted transition-all"
                >
                  <Zap size={14} />
                  Optimize
                </button>

                <button
                  onClick={handleClear}
                  title="Clear circuit"
                  className="flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-xl border border-border bg-surface-soft text-text-secondary hover:bg-danger/10 hover:text-danger transition-all"
                >
                  <Trash2 size={14} />
                  Clear
                </button>
              </div>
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
          </div>

          <div style={{ marginTop: 14 }}>
            <VizDock circuit={circuit} sim={sim} onExport={handleExport} />
          </div>
        </section>
      </div>
    </div>
  )
}