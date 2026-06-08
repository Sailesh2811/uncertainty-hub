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
  const [circuit, setCircuitRaw] = useState(initialCircuit)
  const [past, setPast] = useState([])
  const [future, setFuture] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [paletteOpen, setPaletteOpen] = useState(true)

  // ── History-aware commit ──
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

  // ── Simulation (pure, memoized) ──
  const sim = useMemo(() => simulate(circuit), [circuit])
  const selectedGate = circuit.gates.find(g => g.id === selectedId) || null

  // ── Gate handlers ──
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

  // Re-resolve column after a wire change so the layout never overlaps.
  const applyWireChange = useCallback((id, patch) => {
    let next = updateGate(circuit, id, patch)
    const g = next.gates.find(x => x.id === id)
    const col = findFreeColumn(next, gateSpan(g), g.column, id)
    next = updateGate(next, id, { column: col })
    commit(next)
  }, [circuit, commit])

  const setControl = useCallback((id, idx, value) => {
    const g = circuit.gates.find(x => x.id === id)
    const controls = [...g.controls]; controls[idx] = value
    applyWireChange(id, { controls })
  }, [circuit, applyWireChange])

  const setTarget = useCallback((id, idx, value) => {
    const g = circuit.gates.find(x => x.id === id)
    const targets = [...g.targets]; targets[idx] = value
    applyWireChange(id, { targets })
  }, [circuit, applyWireChange])

  // Live param (no history spam during slider drag)
  const setParam = useCallback((id, value) => {
    setCircuitRaw(c => updateGate(c, id, { params: [value] }))
  }, [])

  const handleLoadTemplate = useCallback((tpl) => { commit(tpl); setSelectedId(null) }, [commit])
  const handleAutoArrange = useCallback(() => commit(autoArrange(circuit)), [circuit, commit])
  const handleOptimize = useCallback(() => { commit(optimizeCircuit(circuit).circuit); setSelectedId(null) }, [circuit, commit])
  const handleClear = useCallback(() => { commit({ ...circuit, gates: [] }); setSelectedId(null) }, [circuit, commit])
  const changeQubits = useCallback((delta) => { commit(setNumQubits(circuit, circuit.numQubits + delta)); setSelectedId(null) }, [circuit, commit])

  // ── Keyboard shortcuts ──
  useEffect(() => {
    function onKey(e) {
      const tag = e.target.tagName
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault(); handleDelete(selectedId)
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault(); undo()
      } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
        e.preventDefault(); redo()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedId, handleDelete, undo, redo])

  // Load a circuit shared via URL (?c=...) once on mount.
  useEffect(() => {
    const shared = readSharedCircuit()
    if (shared && shared.gates?.length) setCircuitRaw(shared)
  }, [])

  const handleExport = (code, sdk) => navigate('/compiler', { state: { code, sdk } })

  return (
    <div className="space-y-8 max-w-[1760px] mx-auto pb-16 px-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6 mt-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-accent flex items-center gap-1.5 mb-2">
            <Sparkles size={13} /> Developer Playground
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-text-primary">
            Quantum Circuit Sandbox
          </h1>
          <p className="text-text-secondary mt-1.5 max-w-2xl text-[15px] leading-relaxed">
            Drag gates onto the wires to build a circuit. State updates live — inspect probabilities,
            Bloch spheres, the Q-sphere, and export to Qiskit, Cirq, or PennyLane.
          </p>
        </div>
      </div>

      {/* Composer: palette + canvas */}
      <div className={`grid grid-cols-1 gap-6 items-start transition-[grid-template-columns] duration-200 ${
        paletteOpen ? 'lg:grid-cols-[300px_minmax(0,1fr)]' : 'lg:grid-cols-[56px_minmax(0,1fr)]'
      }`}>
        {/* Palette (collapsible) */}
        {paletteOpen ? (
          <aside className="soft-panel p-5 flex flex-col">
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
          <aside className="soft-panel p-2 flex lg:flex-col items-center gap-2">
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

        {/* Composer column */}
        <section className="space-y-4 min-w-0">
          {/* Live circuit statistics */}
          <StatsPanel circuit={circuit} sim={sim} />

          {/* Contextual toolbar header */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h3 className="font-bold text-text-primary text-base">Circuit Composer</h3>
              <p className="text-xs text-text-muted mt-0.5">
                Drag to place or move gates · click a gate to edit · Del to remove.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-surface-soft p-1 rounded-xl border border-border">
                <span className="text-xs font-semibold text-text-muted px-1.5">Qubits</span>
                <button onClick={() => changeQubits(-1)} disabled={circuit.numQubits <= 1}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-text-secondary hover:bg-surface-muted disabled:opacity-30 transition-colors">
                  <Minus size={14} />
                </button>
                <span className="w-5 text-center text-sm font-bold text-text-primary">{circuit.numQubits}</span>
                <button onClick={() => changeQubits(1)} disabled={circuit.numQubits >= 6}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-text-secondary hover:bg-surface-muted disabled:opacity-30 transition-colors">
                  <Plus size={14} />
                </button>
              </div>

              <div className="flex items-center gap-1.5 bg-surface-soft p-1 rounded-xl border border-border">
                <button onClick={undo} disabled={!past.length} title={`Undo (Ctrl+Z) — ${past.length} step${past.length === 1 ? '' : 's'}`}
                  className="h-9 px-2.5 rounded-lg flex items-center gap-1.5 text-sm font-semibold text-text-secondary hover:bg-surface-muted disabled:opacity-30 transition-colors">
                  <Undo2 size={15} /> <span className="hidden sm:inline">Undo</span>
                  {past.length > 0 && (
                    <span className="text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded bg-surface-muted text-text-muted">{past.length}</span>
                  )}
                </button>
                <button onClick={redo} disabled={!future.length} title={`Redo (Ctrl+Y) — ${future.length} step${future.length === 1 ? '' : 's'}`}
                  className="h-9 px-2.5 rounded-lg flex items-center gap-1.5 text-sm font-semibold text-text-secondary hover:bg-surface-muted disabled:opacity-30 transition-colors">
                  <Redo2 size={15} /> <span className="hidden sm:inline">Redo</span>
                  {future.length > 0 && (
                    <span className="text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded bg-surface-muted text-text-muted">{future.length}</span>
                  )}
                </button>
              </div>

              <TemplatesMenu onLoad={handleLoadTemplate} />
              <ProjectMenu circuit={circuit} onLoad={handleLoadTemplate} />

              <button onClick={handleAutoArrange} className="flex items-center gap-1.5 text-sm font-semibold px-3 py-2 rounded-xl border border-border bg-surface-soft text-text-secondary hover:bg-surface-muted transition-all">
                <Wand2 size={14} /> Auto-arrange
              </button>
              <button onClick={handleOptimize} title="Cancel inverse pairs &amp; merge rotations"
                className="flex items-center gap-1.5 text-sm font-semibold px-3 py-2 rounded-xl border border-border bg-surface-soft text-text-secondary hover:bg-surface-muted transition-all">
                <Zap size={14} /> Optimize
              </button>
              <button onClick={handleClear} title="Clear circuit"
                className="flex items-center gap-1.5 text-sm font-semibold px-3 py-2 rounded-xl border border-border bg-surface-soft text-text-secondary hover:bg-danger/10 hover:text-danger transition-all">
                <Trash2 size={14} /> Clear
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

          {/* Live validation */}
          <ValidationPanel circuit={circuit} sim={sim} />
        </section>
      </div>

      {/* Visualizations */}
      <VizDock circuit={circuit} sim={sim} onExport={handleExport} />
    </div>
  )
}
