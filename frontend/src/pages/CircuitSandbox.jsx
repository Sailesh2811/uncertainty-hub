import { useState, useMemo, useEffect, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Wand2, Undo2, Redo2, Trash2, Zap, Minus, Plus,
  Dices, Sparkle, X, Keyboard,
} from 'lucide-react'
import {
  emptyCircuit, placeNewGate, moveGate as moveGateModel, removeGate, updateGate,
  setInit, setNumQubits, setCondition, rewireControl, duplicateGate, pasteGate,
  autoArrange, optimizeCircuit, maxColumn, gateSpan, findFreeColumn,
  MIN_QUBITS, MAX_QUBITS,
} from '../lib/quantum/circuitModel.js'
import { readSharedCircuit, clearSharedParam, readDraft, saveDraft } from '../lib/quantum/persistence.js'
import { INIT_ORDER, GATE_DEFS } from '../lib/quantum/gates.js'
import { simulate } from '../lib/quantum/simulator.js'
import GatePalette, { GateShortcuts } from '../components/circuit/GatePalette.jsx'
import CircuitCanvas from '../components/circuit/CircuitCanvas.jsx'
import GateInspector from '../components/circuit/GateInspector.jsx'
import VizDock from '../components/circuit/VizDock.jsx'
import ExportPanel from '../components/circuit/ExportPanel.jsx'
import StatsPanel from '../components/circuit/StatsPanel.jsx'
import ValidationPanel from '../components/circuit/ValidationPanel.jsx'
import TemplatesMenu from '../components/circuit/TemplatesMenu.jsx'
import ProjectMenu from '../components/circuit/ProjectMenu.jsx'
import ChallengePanel from '../components/circuit/ChallengePanel.jsx'
import HardwareRunLauncher from '../components/circuit/HardwareRunLauncher.jsx'
import TemplatesGallery from '../components/circuit/TemplatesGallery.jsx'
import '../components/circuit/circuit.css'

function initialCircuit() {
  let c = emptyCircuit(3)
  c = placeNewGate(c, 'H', 0, 0)
  c = placeNewGate(c, 'CX', 1, 1)
  return c
}

export default function CircuitSandbox() {
  const navigate = useNavigate()
  // Seed from a shared circuit in the URL (?c=...) if present, else the default.
  // A share link is an explicit request for *that* circuit, so it outranks
  // whatever was left in the composer last time.
  // The reader's own draft is not thrown away, though: it becomes the last
  // undo step, so Ctrl+Z returns to it.
  const [restored] = useState(() => {
    const draft = readDraft()
    const shared = readSharedCircuit()
    if (shared && shared.gates?.length) {
      const past = draft ? [...draft.past, draft.circuit].slice(-50) : []
      return { circuit: shared, past, future: [], shared: true, hadDraft: !!draft }
    }
    return draft || { circuit: initialCircuit(), past: [], future: [] }
  })
  const [circuit, setCircuitRaw] = useState(restored.circuit)
  const [past, setPast] = useState(restored.past)
  const [future, setFuture] = useState(restored.future)
  const [selectedId, setSelectedId] = useState(null)
  const [shotTick, setShotTick] = useState(0)
  // One-shot message for actions that change the circuit out from under the
  // user (Optimize, Arrange, template load). Cleared by the next edit.
  const [notice, setNotice] = useState(() => (restored.shared
    ? (restored.hadDraft
      ? 'Opened a shared circuit. Ctrl+Z returns to your circuit.'
      : 'Opened a shared circuit.')
    : null))

  // The link has done its job once read: left in the URL, every reload would
  // load the shared circuit again over the edits made since.
  useEffect(() => {
    if (restored.shared) clearSharedParam()
  }, [restored.shared])

  // Debounced so dragging an angle slider does not write on every tick, and
  // flushed on the way out (route change, tab close) so an edit made in the
  // last 300 ms before leaving is not the one edit that is lost.
  const draftRef = useRef(null)
  useEffect(() => {
    draftRef.current = { circuit, past, future }
    const t = setTimeout(() => saveDraft(circuit, past, future), 300)
    return () => clearTimeout(t)
  }, [circuit, past, future])
  useEffect(() => {
    const flush = () => {
      const d = draftRef.current
      if (d) saveDraft(d.circuit, d.past, d.future)
    }
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [])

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

  // A click (or Enter) on a palette tile lands on the selected gate's wire,
  // so keyboard and touch readers are not nudging every new gate down from q0.
  const appendGate = useCallback((type) => {
    const row = selectedGate?.targets?.[0] ?? 0
    dropNewGate(type, row, maxColumn(circuit) + 1)
  }, [circuit, dropNewGate, selectedGate])

  const handleMove = useCallback((id, row, col, grabRow) => {
    commit(moveGateModel(circuit, id, row, col, grabRow))
  }, [circuit, commit])

  // Dropping a control on an illegal wire returns the circuit unchanged; don't
  // push an undo step for a gesture that did nothing.
  const handleRewireControl = useCallback((id, index, row, col) => {
    const next = rewireControl(circuit, id, index, row, col)
    if (next === circuit) return
    commit(next)
    setSelectedId(id)
  }, [circuit, commit])

  // A detached copy, so editing or deleting the original leaves it intact.
  const [clipboard, setClipboard] = useState(null)

  const handleDuplicate = useCallback((id) => {
    const { circuit: next, id: copyId } = duplicateGate(circuit, id)
    if (!copyId) return
    commit(next)
    setSelectedId(copyId)
  }, [circuit, commit])

  const handleCopy = useCallback((id) => {
    const gate = circuit.gates.find(g => g.id === id)
    if (gate) setClipboard(gate)
  }, [circuit])

  const handlePaste = useCallback(() => {
    if (!clipboard) return
    // Land next to the selection when there is one, otherwise at the end.
    const anchor = circuit.gates.find(g => g.id === selectedId)
    const row = anchor ? anchor.targets[anchor.targets.length - 1] : 0
    const col = anchor ? anchor.column + 1 : maxColumn(circuit) + 1
    const { circuit: next, id } = pasteGate(circuit, clipboard, row, col)
    if (!id) return
    commit(next)
    setSelectedId(id)
  }, [circuit, clipboard, selectedId, commit])

  // Every way of removing a gate (Del, the remove button, a double-click or
  // double-tap) says so: a double-click meant as "select" that removed the
  // gate silently looked like the gate had vanished on its own.
  const handleDelete = useCallback((id) => {
    const gate = circuit.gates.find(g => g.id === id)
    commit(removeGate(circuit, id))
    setSelectedId(s => (s === id ? null : s))
    if (gate) {
      const name = GATE_DEFS[gate.type]?.label || gate.type
      setNotice(`Removed ${name}. Ctrl+Z restores it.`)
    }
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

  const handleSetCondition = useCallback((id, condition) => {
    commit(setCondition(circuit, id, condition))
  }, [circuit, commit])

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
        : 'Arranged, gates were already packed as tightly as they can be.',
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
        ? 'Nothing to cancel, no inverse pairs or mergeable rotations here.'
        : `Optimized: ${removed} gate${removed === 1 ? '' : 's'} cancelled or merged. Ctrl+Z restores them.`,
    )
  }, [circuit, commit])

  const handleClear = useCallback(() => {
    const n = circuit.gates.length
    commit({ ...circuit, gates: [] })
    setSelectedId(null)
    setNotice(`Cleared ${n} gate${n === 1 ? '' : 's'}. Ctrl+Z brings them back.`)
  }, [circuit, commit])

  // Clear the canvas to the width a challenge asks for. Destructive, so it goes
  // through commit and Ctrl+Z brings the old circuit back.
  const prepareForChallenge = useCallback((numQubits) => {
    commit({ ...setNumQubits(circuit, numQubits), gates: [] })
    setSelectedId(null)
    setNotice(`Canvas cleared to ${numQubits} qubit${numQubits === 1 ? '' : 's'}. Ctrl+Z returns your circuit.`)
  }, [circuit, commit])

  // The shortcut list sits under the composer, below the fold on most
  // screens. A button on the title row and the ? key open it and bring it
  // into view, so the list is findable without scrolling to look for it.
  const [keysOpen, setKeysOpen] = useState(false)
  const keysRef = useRef(null)
  const showKeys = useCallback((next) => {
    setKeysOpen(next)
    if (next) {
      requestAnimationFrame(() => {
        const el = keysRef.current
        if (!el) return
        el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
        el.querySelector('summary')?.focus({ preventScroll: true })
      })
    }
  }, [])

  const changeQubits = useCallback((delta) => {
    commit(setNumQubits(circuit, circuit.numQubits + delta))
    setSelectedId(null)
  }, [circuit, commit])

  useEffect(() => {
    function onKey(e) {
      const tag = e.target.tagName
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return

      // Escape lets go of the selected gate. A dialog or menu handles its own
      // Escape first (useDialog stops it there), and anything that already
      // claimed the key is left alone.
      if (e.key === 'Escape') {
        if (selectedId && !e.defaultPrevented && !e.target.closest?.('[role="dialog"], [role="menu"], [role="listbox"]')) {
          setSelectedId(null)
        }
        return
      }

      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.target.isContentEditable) return
        e.preventDefault()
        showKeys(!keysOpen)
        return
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault()
        handleDelete(selectedId)
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault()
        undo()
      } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
        e.preventDefault()
        redo()
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && selectedId) {
        e.preventDefault()
        handleDuplicate(selectedId)
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && selectedId) {
        // Only claim the shortcut when a gate is selected; otherwise leave the
        // browser's own copy alone so page text stays copyable.
        e.preventDefault()
        handleCopy(selectedId)
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v' && clipboard) {
        e.preventDefault()
        handlePaste()
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedId, handleDelete, undo, redo, clipboard, handleDuplicate, handleCopy, handlePaste, keysOpen, showKeys])

  const handleExport = (code, sdk) => navigate('/compiler', { state: { code, sdk } })

  return (
    <div className="sandbox-page max-w-[1880px] mx-auto px-4 md:px-8 pt-4 pb-10">
      <header className="cs-head">
        <h1 className="cs-title">Circuit Sandbox</h1>

        <p className="cs-summary">
          Drop gates onto the wires and the quantum state updates with every change.
          Read the same circuit four ways, run it on a real device, or export it as Qiskit,
          Cirq, PennyLane or OpenQASM.
        </p>
      </header>

      <StatsPanel circuit={circuit} sim={sim} />

      <div className="cs-layout">
        <section className="cs-panel cs-composer-col cs-numbered-panel">
            <div className="cs-panel-head">
              <div className="cs-panel-heading">
                <h2 className="cs-panel-title">Composer</h2>
              </div>

              {/* Load/save live on the title row rather than the toolbar: they
                  act on the whole document, not on the gates, and the title row
                  was otherwise empty while the toolbar was overflowing. */}
              <div className="cs-panel-actions">
                <TemplatesMenu onLoad={handleLoadTemplate} />
                <ProjectMenu circuit={circuit} onLoad={handleLoadTemplate} />
                <button
                  type="button"
                  className="cs-btn is-icon"
                  onClick={() => showKeys(!keysOpen)}
                  aria-expanded={keysOpen}
                  aria-controls="cs-shortcuts"
                  aria-keyshortcuts="?"
                  aria-label="Keyboard shortcuts"
                  title="Keyboard shortcuts (?)"
                >
                  <Keyboard size={16} aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Palette strip sits at the top of the composer body: gates lined
                up horizontally, groups separated by a hairline. Removes the
                260 px sticky left column entirely, giving every downstream panel
                the full width of the studio. Users pick by click or drag from
                the same tile they used to reach from a side rail. */}
            <div className="cs-palette-strip">
              <GatePalette numQubits={circuit.numQubits} onAppend={appendGate} />
            </div>

            {/* One control row. Everything that acts on the circuit sits on the
                same line as everything else that acts on it. */}
            <p className="cs-small-screen-note">
              Touch editing works here: tap a gate to add it, drag it to move it,
              double-tap it to remove it. A wider screen gives the circuit more room.
            </p>

            <div className="cs-toolbar" role="group" aria-label="Circuit actions">
              <div className="cs-stepper" role="group" aria-label="Number of qubits">
                <span className="cs-stepper-label" aria-hidden="true">Qubits</span>
                <button
                  type="button"
                  onClick={() => changeQubits(-1)}
                  disabled={circuit.numQubits <= MIN_QUBITS}
                  title="Remove a qubit wire"
                  aria-label="Remove a qubit wire"
                >
                  <Minus size={16} aria-hidden="true" />
                </button>
                <span className="cs-stepper-value" aria-live="polite" aria-label={`${circuit.numQubits} qubits`}>{circuit.numQubits}</span>
                <button
                  type="button"
                  onClick={() => changeQubits(1)}
                  disabled={circuit.numQubits >= MAX_QUBITS}
                  title="Add a qubit wire"
                  aria-label="Add a qubit wire"
                >
                  <Plus size={16} aria-hidden="true" />
                </button>
              </div>

              <span className="cs-toolbar-rule" aria-hidden="true" />

              <div className="cs-group">
                <button
                  type="button"
                  className="cs-btn is-icon"
                  onClick={undo}
                  disabled={!past.length}
                  aria-label="Undo"
                  aria-keyshortcuts="Control+Z"
                  title={`Undo (Ctrl+Z), ${past.length} step${past.length === 1 ? '' : 's'}`}
                >
                  <Undo2 size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="cs-btn is-icon"
                  onClick={redo}
                  disabled={!future.length}
                  aria-label="Redo"
                  aria-keyshortcuts="Control+Y"
                  title={`Redo (Ctrl+Y), ${future.length} step${future.length === 1 ? '' : 's'}`}
                >
                  <Redo2 size={16} aria-hidden="true" />
                </button>
              </div>

              <div className="cs-group">
                <button
                  type="button"
                  className="cs-btn"
                  onClick={handleAutoArrange}
                  disabled={!circuit.gates.length}
                  title="Pack gates into as few steps as they allow"
                >
                  <Wand2 size={16} aria-hidden="true" /> Arrange
                </button>
                <button
                  type="button"
                  className="cs-btn"
                  onClick={handleOptimize}
                  disabled={!circuit.gates.length}
                  title="Cancel inverse pairs and merge rotations"
                >
                  <Zap size={16} aria-hidden="true" /> Optimize
                </button>
              </div>

              {hasMeasurements && (
                <button
                  type="button"
                  className="cs-btn"
                  onClick={() => setShotTick(t => t + 1)}
                  title="Measurement is random, draw a fresh shot"
                >
                  <Dices size={16} aria-hidden="true" /> Re-roll
                </button>
              )}

              <span className="cs-toolbar-spacer" />

              <HardwareRunLauncher circuit={circuit} />

              <button
                type="button"
                className="cs-btn is-danger"
                onClick={handleClear}
                disabled={!circuit.gates.length}
                title="Remove every gate. Ctrl+Z brings them back."
              >
                <Trash2 size={16} aria-hidden="true" /> Clear
              </button>
            </div>

            <CircuitCanvas
              circuit={circuit}
              sim={sim}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onDropNewGate={dropNewGate}
              onMoveGate={handleMove}
              onRewireControl={handleRewireControl}
              onCycleInit={cycleInit}
              onDeleteGate={handleDelete}
            />

            {circuit.gates.length === 0 && (
              <TemplatesGallery onLoad={handleLoadTemplate} />
            )}

            {selectedGate && (
              <GateInspector
                circuit={circuit}
                gate={selectedGate}
                onSetControl={setControl}
                onSetTarget={setTarget}
                onSetParam={setParam}
                onSetCondition={handleSetCondition}
                onDuplicate={handleDuplicate}
                onParamDragStart={paramDragStart}
                onParamDragEnd={paramDragEnd}
                onDelete={handleDelete}
              />
            )}

            {/* The live region is always mounted so a notice that appears is
                announced; a region created together with its text is not. */}
            <div className="cs-notes" role="status" aria-live="polite">
              {notice && (
                <div className="cs-note is-info">
                  <Sparkle size={14} aria-hidden="true" />
                  <span>{notice}</span>
                  <button
                    type="button"
                    className="cs-note-dismiss"
                    onClick={() => setNotice(null)}
                    aria-label="Dismiss this notice"
                    title="Dismiss"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            <ValidationPanel circuit={circuit} sim={sim} />

            <GateShortcuts open={keysOpen} onToggle={setKeysOpen} detailsRef={keysRef} />
        </section>

        <VizDock circuit={circuit} sim={sim} showHardwareRun={false} />
        <ChallengePanel circuit={circuit} onPrepare={prepareForChallenge} />
        <ExportPanel circuit={circuit} onExport={handleExport} />
      </div>
    </div>
  )
}
