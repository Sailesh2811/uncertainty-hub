import { useCallback, useMemo, useState } from 'react'
import {
  emptyCircuit, placeNewGate, moveGate, removeGate, setInit, rewireControl, maxColumn,
} from '../../../lib/quantum/circuitModel.js'
import { simulate } from '../../../lib/quantum/simulator.js'
import { INIT_ORDER } from '../../../lib/quantum/gates.js'
import GatePalette from '../../circuit/GatePalette.jsx'
import CircuitCanvas from '../../circuit/CircuitCanvas.jsx'

/**
 * Circuit question: a composer scoped to the question's fixed qubit count,
 * bound to the runner's answer state rather than owning its own undo stack —
 * a question is one small edit at a time, not a session worth undoing.
 *
 * Fidelity is scored live by grading.js off whatever `answer` currently holds,
 * the same "watch the score move as you place gates" pattern the Sandbox's
 * own ChallengePanel uses (lib/quantum/challenges.js).
 */
export default function CircuitQuestion({ item, answer, onAnswer }) {
  const circuit = answer || emptyCircuit(item.numQubits)
  const [selectedId, setSelectedId] = useState(null)
  const sim = useMemo(() => simulate(circuit), [circuit])

  const dropNewGate = useCallback((type, row, col) => {
    const next = placeNewGate(circuit, type, row, col)
    if (next === circuit) return
    onAnswer(next)
    setSelectedId(next.gates[next.gates.length - 1].id)
  }, [circuit, onAnswer])

  const appendGate = useCallback((type) => {
    dropNewGate(type, 0, maxColumn(circuit) + 1)
  }, [circuit, dropNewGate])

  const handleMove = useCallback((id, row, col, grabRow) => {
    onAnswer(moveGate(circuit, id, row, col, grabRow))
  }, [circuit, onAnswer])

  const handleRewireControl = useCallback((id, index, row, col) => {
    const next = rewireControl(circuit, id, index, row, col)
    if (next === circuit) return
    onAnswer(next)
  }, [circuit, onAnswer])

  const handleDelete = useCallback((id) => {
    onAnswer(removeGate(circuit, id))
    setSelectedId(s => (s === id ? null : s))
  }, [circuit, onAnswer])

  const cycleInit = useCallback((row) => {
    const cur = circuit.inits[row]
    const next = INIT_ORDER[(INIT_ORDER.indexOf(cur) + 1) % INIT_ORDER.length]
    onAnswer(setInit(circuit, row, next))
  }, [circuit, onAnswer])

  return (
    <div className="qr-circuit-question">
      <div className="qr-circuit-palette">
        <GatePalette numQubits={circuit.numQubits} onAppend={appendGate} />
      </div>
      <div className="qr-circuit-canvas">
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
      </div>
    </div>
  )
}
