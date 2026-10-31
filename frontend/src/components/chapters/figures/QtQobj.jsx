import { useState } from 'react'
import SettledReadout from './SettledReadout'
import { svgStyle } from './deShared.js'

/**
 * Fig. - what a Qobj carries: its numbers, its shape and its dims.
 *
 * Four objects from the chapter's first programs, one at a time: the ket
 * basis(2, 0), its bra, the operator sigmaz() and the two-qubit ket
 * tensor(basis(2, 0), basis(2, 1)). Each is drawn as its matrix of numbers,
 * with the shape and dims QuTiP printed for it underneath. The dims are what
 * tell tensor and ptrace where one subsystem ends.
 */

const OBJECTS = {
  ket: {
    label: 'basis(2, 0)',
    kind: 'ket',
    rows: [['1'], ['0']],
    shape: '(2, 1)',
    dims: '[[2], [1]]',
    note: 'A ket is a column. dims [[2], [1]] says: one two-level system, as a column.',
  },
  bra: {
    label: 'basis(2, 0).dag()',
    kind: 'bra',
    rows: [['1', '0']],
    shape: '(1, 2)',
    dims: '[[1], [2]]',
    note: 'dag() takes the conjugate transpose: the ket becomes a row, a bra.',
  },
  oper: {
    label: 'sigmaz()',
    kind: 'oper',
    rows: [['1', '0'], ['0', '−1']],
    shape: '(2, 2)',
    dims: '[[2], [2]]',
    note: 'An operator is square. σz gives +1 on |0⟩ and −1 on |1⟩.',
  },
  pair: {
    label: 'tensor(basis(2, 0), basis(2, 1))',
    kind: 'ket',
    rows: [['0'], ['1'], ['0'], ['0']],
    shape: '(4, 1)',
    dims: '[[2, 2], [1]]',
    note: 'Four numbers, but dims [[2, 2], [1]] records that they are two qubits, |0⟩ then |1⟩: the state |01⟩.',
  },
}

const W = 260
const H = 150

export default function QtQobj() {
  const [key, setKey] = useState('ket')
  const o = OBJECTS[key]
  const nr = o.rows.length
  const nc = o.rows[0].length
  const cell = Math.min(26, 110 / nr)
  const x0 = W / 2 - (nc * cell) / 2
  const y0 = 20 + (110 - nr * cell) / 2

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Object">
        {Object.entries(OBJECTS).map(([k, v]) => (
          <button key={k} type="button" aria-pressed={key === k} className={`fig-dm-chip${key === k ? ' is-on' : ''}`} onClick={() => setKey(k)}>
            {v.label}
          </button>
        ))}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(18)} role="img"
        aria-label={`${o.label}: a ${o.kind} of shape ${o.shape} and dims ${o.dims}.`}>
        <path d={`M ${x0 - 4} ${y0} h -4 v ${nr * cell} h 4`} fill="none" stroke="var(--text-secondary)" />
        <path d={`M ${x0 + nc * cell + 4} ${y0} h 4 v ${nr * cell} h -4`} fill="none" stroke="var(--text-secondary)" />
        {o.rows.map((row, i) => row.map((v, j) => (
          <text key={`${i}-${j}`} x={x0 + (j + 0.5) * cell} y={y0 + (i + 0.5) * cell + 4} fontSize="11" textAnchor="middle"
            fontFamily="var(--font-mono)" fill={v === '0' ? 'var(--text-muted)' : 'var(--ch-accent)'}>{v}</text>
        )))}
        <text x={W / 2} y={H - 6} fontSize="9" textAnchor="middle" fontFamily="var(--font-mono)" fill="var(--text-secondary)">
          type {o.kind} · shape {o.shape} · dims {o.dims}
        </text>
      </svg>

      <p className="fig-dm-note">{o.note}</p>
      <SettledReadout text={`${o.label}: shape ${o.shape}, dims ${o.dims}.`} />
    </div>
  )
}
