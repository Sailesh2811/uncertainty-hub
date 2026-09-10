import { Copy, Trash2, X } from 'lucide-react'
import { GATE_DEFS } from '../../lib/quantum/gates.js'
import { canBeConditional, conditionClauses } from '../../lib/quantum/circuitModel.js'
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

// Classical condition editor. Each clause is a chip: click it to flip the bit
// it requires, or drop it. The trailing select adds a bit not already used.
function ConditionField({ gate, numQubits, onChange }) {
  const clauses = conditionClauses(gate)
  const used = new Set(clauses.map(c => c.bit))
  const free = Array.from({ length: numQubits }, (_, i) => i).filter(i => !used.has(i))

  const toggle = bit =>
    onChange(clauses.map(c => (c.bit === bit ? { ...c, value: c.value ? 0 : 1 } : c)))
  const drop = bit => onChange(clauses.filter(c => c.bit !== bit))
  const add = bit => onChange([...clauses, { bit, value: 1 }])

  return (
    <label className="cs-field">
      Condition
      <span className="cs-cond">
        {clauses.map((c, i) => (
          <span key={c.bit} className="cs-cond-clause">
            {i > 0 && <span className="cs-cond-and">and</span>}
            <button
              type="button"
              className={`cs-cond-chip${c.value === 0 ? ' is-zero' : ''}`}
              onClick={() => toggle(c.bit)}
              title={`Runs when c${c.bit} is ${c.value} — click to require ${c.value ? 0 : 1} instead`}
            >
              c{c.bit}={c.value}
            </button>
            <button
              type="button"
              className="cs-cond-drop"
              onClick={() => drop(c.bit)}
              aria-label={`Stop reading c${c.bit}`}
              title={`Stop reading c${c.bit}`}
            >
              <X size={10} strokeWidth={3} />
            </button>
          </span>
        ))}

        {free.length > 0 && (
          <select
            value=""
            onChange={e => add(Number(e.target.value))}
            title="Also require a classical bit"
          >
            <option value="" disabled>{clauses.length ? '+ and…' : 'always run'}</option>
            {free.map(i => <option key={i} value={i}>c{i}</option>)}
          </select>
        )}
      </span>
    </label>
  )
}

// Inline editor for the selected gate: what it is on the left, its wiring and
// parameters on the right.
export default function GateInspector({ circuit, gate, onSetControl, onSetTarget, onSetParam, onSetCondition, onParamDragStart, onParamDragEnd, onDuplicate, onDelete }) {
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

      {/* Classical condition — run this gate only if the measured bits match.
          Clauses are ANDed, and each chip toggles its own bit between 1 and 0,
          so building "c3=1 and c4=0" is two clicks rather than a nested form.
          The absence of any clause is "always run"; there is no third state. */}
      {canBeConditional(gate) && (
        <ConditionField
          gate={gate}
          numQubits={n}
          onChange={clauses => onSetCondition(gate.id, clauses)}
        />
      )}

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

      {/* Keyboard-only would be no feature at all for anyone who never finds
          the legend at the foot of the palette. */}
      <button className="cs-btn" onClick={() => onDuplicate(gate.id)} title="Duplicate this gate (Ctrl+D)">
        <Copy size={12} /> Duplicate
      </button>

      <button className="cs-btn is-danger" onClick={() => onDelete(gate.id)}>
        <Trash2 size={12} /> Remove
      </button>
    </div>
  )
}
