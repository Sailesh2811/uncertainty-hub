import { useState } from 'react'
import SettledReadout from './SettledReadout'

/**
 * Fig. — one Bell circuit at each layer between a program and a device.
 *
 * Five boxes in a column, each a representation the circuit passes through:
 * the Python program, the circuit object it builds, the OpenQASM text, the
 * transpiled text for a device's gates, and the control pulses. Choose a
 * layer to see the same two gates written at that level. OpenQASM is the
 * middle one: the layer that every tool above can write and every tool below
 * can read.
 */

const LAYERS = [
  {
    key: 'python',
    name: 'Python program',
    who: 'You write this',
    text: 'qc = QuantumCircuit(2)\nqc.h(0)\nqc.cx(0, 1)',
  },
  {
    key: 'object',
    name: 'Circuit object',
    who: 'Qiskit keeps this in memory',
    text: 'QuantumCircuit, 2 qubits\n  0: h   on q[0]\n  1: cx  on q[0], q[1]',
  },
  {
    key: 'qasm',
    name: 'OpenQASM text',
    who: 'Any tool can write it and read it',
    text: 'h q[0];\ncx q[0],q[1];',
  },
  {
    key: 'native',
    name: 'Transpiled text',
    who: 'Only the gates the device has',
    text: 'rz(pi/2) q[0];\nsx q[0];\nrz(pi/2) q[0];\ncx q[0],q[1];',
  },
  {
    key: 'pulses',
    name: 'Control pulses',
    who: 'What the electronics play',
    text: 'Microwave pulses on each qubit line, each with\na frequency, an amplitude, a phase and a length.',
  },
]

const W = 240
const BOX = 34
const GAP = 14
const H = LAYERS.length * (BOX + GAP)

export default function QkLayers() {
  const [at, setAt] = useState('qasm')
  const layer = LAYERS.find((l) => l.key === at)

  return (
    <div className="fig-dm-panel">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '15rem', width: '100%', display: 'block', margin: '0 auto' }}
        aria-label={`Five layers from a Python program down to control pulses. Selected: ${layer.name}.`}>
        {LAYERS.map((l, i) => {
          const y = i * (BOX + GAP)
          const on = l.key === at
          return (
            <g key={l.key}>
              <rect x="10" y={y} width={W - 20} height={BOX} rx="4"
                fill={on ? 'var(--ch-accent)' : 'var(--surface-soft)'} stroke="var(--ch-accent)" />
              <text x={W / 2} y={y + BOX / 2 + 4} fontSize="12" textAnchor="middle"
                fill={on ? 'var(--on-accent)' : 'var(--text-primary)'}>{l.name}</text>
              {i < LAYERS.length - 1 && (
                <path d={`M ${W / 2} ${y + BOX + 2} l 0 ${GAP - 6} m -4 -4 l 4 4 l 4 -4`} fill="none" stroke="var(--text-muted)" />
              )}
            </g>
          )
        })}
      </svg>

      <div className="fig-dm-row" role="group" aria-label="Layer">
        {LAYERS.map((l) => (
          <button key={l.key} type="button" className={`fig-dm-chip${at === l.key ? ' is-on' : ''}`}
            aria-pressed={at === l.key} onClick={() => setAt(l.key)}>{l.name}</button>
        ))}
      </div>

      <p className="fig-dm-note">{layer.who}</p>
      <div className="chapter-code">
        <pre className="chapter-code-body"><code>{layer.text}</code></pre>
      </div>
      <SettledReadout text={`${layer.name}: ${layer.who}.`} />
    </div>
  )
}
