import { Trash2 } from 'lucide-react'
import { GATE_DEFS } from '../../lib/quantum/gates.js'
import { gateDisplayMatrix } from '../../lib/quantum/analysis.js'
import MathText from '../MathText.jsx'
import { Button, Badge, Select } from '../ui'

// 2×2 operator matrix for the selected gate, bracketed like linear algebra.
function MatrixView({ gate }) {
  const m = gateDisplayMatrix(gate)
  if (!m) return null
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[26px] leading-none text-text-muted font-light">[</span>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-[11px] text-text-primary text-center">
        {m.flat().map((cell, i) => (
          <span key={i} className="tabular-nums">{cell}</span>
        ))}
      </div>
      <span className="text-[26px] leading-none text-text-muted font-light">]</span>
    </div>
  )
}

function QubitSelect({ value, exclude, numQubits, onChange }) {
  const options = Array.from({ length: numQubits }, (_, i) => ({
    value: i,
    label: `q${i}`,
    disabled: exclude.includes(i),
  }))
  return <Select value={value} options={options} onChange={onChange} />
}

// Inline editor for the selected gate.
export default function GateInspector({ circuit, gate, onSetControl, onSetTarget, onSetParam, onDelete }) {
  if (!gate) return null
  const def = GATE_DEFS[gate.type]
  const n = circuit.numQubits

  return (
    <div className="p-4 border border-accent/25 bg-accent/5 rounded-2xl flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <Badge>{def.label}</Badge>
        <span className="text-xs text-text-muted font-mono">{gate.type}</span>
        <span className="text-xs text-text-muted">Step {gate.column + 1}</span>
        <MatrixView gate={gate} />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        {/* Target selector for single-target gates */}
        {def.targets === 1 && (
          <label className="flex items-center gap-2 text-xs text-text-secondary font-semibold">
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
            <label className="flex items-center gap-2 text-xs text-text-secondary font-semibold">
              Qubit A
              <QubitSelect value={gate.targets[0]} exclude={[gate.targets[1]]} numQubits={n} onChange={v => onSetTarget(gate.id, 0, v)} />
            </label>
            <label className="flex items-center gap-2 text-xs text-text-secondary font-semibold">
              Qubit B
              <QubitSelect value={gate.targets[1]} exclude={[gate.targets[0]]} numQubits={n} onChange={v => onSetTarget(gate.id, 1, v)} />
            </label>
          </>
        )}

        {/* Controls */}
        {(gate.controls || []).map((ctrl, idx) => (
          <label key={idx} className="flex items-center gap-2 text-xs text-text-secondary font-semibold">
            Control {def.controls > 1 ? idx + 1 : ''}
            <QubitSelect
              value={ctrl}
              exclude={[...gate.targets, ...gate.controls.filter((_, i) => i !== idx)]}
              numQubits={n}
              onChange={v => onSetControl(gate.id, idx, v)}
            />
          </label>
        ))}

        {/* Rotation angle slider */}
        {def.param && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-secondary font-semibold whitespace-nowrap">
              <MathText value={`\\theta = ${(gate.params[0] / Math.PI).toFixed(2)}\\pi`} />
            </span>
            <input
              type="range"
              min={-Math.PI}
              max={Math.PI}
              step={Math.PI / 16}
              value={gate.params[0]}
              onChange={e => onSetParam(gate.id, Number(e.target.value))}
              className="w-32 accent-accent"
            />
            <span className="text-[10px] text-text-muted font-mono w-12">{gate.params[0].toFixed(2)}</span>
          </div>
        )}

        <Button variant="danger" size="sm" leftIcon={Trash2} iconSize={13} onClick={() => onDelete(gate.id)}>
          Remove
        </Button>
      </div>
    </div>
  )
}
