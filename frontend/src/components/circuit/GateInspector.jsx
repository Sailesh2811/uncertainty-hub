import { Trash2 } from 'lucide-react'
import { GATE_DEFS } from '../../lib/quantum/gates.js'
import { gateDisplayMatrix } from '../../lib/quantum/analysis.js'
import MathText from '../MathText.jsx'

// The selected gate's operator, bracketed like linear algebra.
function MatrixView({ gate }) {
  const m = gateDisplayMatrix(gate)
  if (!m) return null
  return (
    <div className="cs-matrix" style={{ marginBottom: 0 }}>
      <div className="cs-matrix-cells">
        {m.flat().map((cell, i) => <span key={i}>{cell}</span>)}
      </div>
    </div>
  )
}

function QubitSelect({ value, exclude, numQubits, onChange }) {
  return (
    <select value={value} onChange={e => onChange(Number(e.target.value))}>
      {Array.from({ length: numQubits }, (_, i) => (
        <option key={i} value={i} disabled={exclude.includes(i)}>q{i}</option>
      ))}
    </select>
  )
}

// Inline editor for the selected gate: what it is on the left, its wiring and
// parameters on the right.
export default function GateInspector({ circuit, gate, onSetControl, onSetTarget, onSetParam, onParamDragStart, onParamDragEnd, onDelete }) {
  if (!gate) return null
  const def = GATE_DEFS[gate.type]
  const n = circuit.numQubits

  return (
    <div className="cs-inspector">
      <span className="cs-field" style={{ color: 'var(--text-primary)' }}>
        {def.label}
        <span style={{ color: 'var(--text-muted)' }}>· step {gate.column + 1}</span>
      </span>

      <MatrixView gate={gate} />

      <span className="cs-toolbar-spacer" />

      {/* Target selector for single-target gates */}
      {def.targets === 1 && (
        <label className="cs-field">
          Target
          <QubitSelect
            value={gate.targets[0]}
            exclude={gate.controls || []}
            numQubits={n}
            onChange={v => onSetTarget(gate.id, 0, v)}
          />
        </label>
      )}

      {/* SWAP: two targets */}
      {gate.type === 'SWAP' && (
        <>
          <label className="cs-field">
            Qubit A
            <QubitSelect value={gate.targets[0]} exclude={[gate.targets[1]]} numQubits={n} onChange={v => onSetTarget(gate.id, 0, v)} />
          </label>
          <label className="cs-field">
            Qubit B
            <QubitSelect value={gate.targets[1]} exclude={[gate.targets[0]]} numQubits={n} onChange={v => onSetTarget(gate.id, 1, v)} />
          </label>
        </>
      )}

      {/* Controls */}
      {(gate.controls || []).map((ctrl, idx) => (
        <label key={idx} className="cs-field">
          Control {def.controls > 1 ? idx + 1 : ''}
          <QubitSelect
            value={ctrl}
            exclude={[...gate.targets, ...gate.controls.filter((_, i) => i !== idx)]}
            numQubits={n}
            onChange={v => onSetControl(gate.id, idx, v)}
          />
        </label>
      ))}

      {/* Rotation angle */}
      {def.param && (
        <label className="cs-field">
          {/* Math is set as written — the field's uppercasing would turn π into Π. */}
          <span style={{ textTransform: 'none' }}>
            <MathText value={`\\theta = ${(gate.params[0] / Math.PI).toFixed(2)}\\pi`} />
          </span>
          <input
            type="range"
            min={-Math.PI}
            max={Math.PI}
            step={Math.PI / 16}
            value={gate.params[0]}
            onChange={e => onSetParam(gate.id, Number(e.target.value))}
            onPointerDown={onParamDragStart}
            onPointerUp={onParamDragEnd}
            onKeyDown={onParamDragStart}
            onKeyUp={onParamDragEnd}
            onBlur={onParamDragEnd}
          />
        </label>
      )}

      <button className="cs-btn is-danger" onClick={() => onDelete(gate.id)}>
        <Trash2 size={12} /> Remove
      </button>
    </div>
  )
}
