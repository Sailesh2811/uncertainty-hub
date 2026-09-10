import { useState } from 'react'

/**
 * Fig. — one step, staged: coin, then shift.
 *
 * Five slots stand for positions -2 to +2. The walker starts at position 0
 * with coin state |0>. Stage 1 applies the Hadamard coin in place, splitting
 * that one amplitude into a coin superposition still sitting at position 0.
 * Stage 2 applies the shift, which is the only step that moves anything: the
 * |0>-coin amplitude slides to position -1, the |1>-coin amplitude to
 * position +1. Nothing here is randomness. Both amplitudes survive at once.
 */

const POSITIONS = [-2, -1, 0, 1, 2]

const STAGES = [
  {
    label: 'Start',
    note: 'Coin |0>, position 0. One amplitude, magnitude 1.',
    cells: { 0: { c0: '1', c1: '0' } },
  },
  {
    label: 'After the coin',
    note: 'The Hadamard coin splits the amplitude at position 0. Nothing has moved yet.',
    cells: { 0: { c0: '1/√2', c1: '1/√2' } },
  },
  {
    label: 'After the shift',
    note: 'The |0>-coin amplitude moves left, the |1>-coin amplitude moves right. One step, two positions occupied at once.',
    cells: { '-1': { c0: '1/√2', c1: '0' }, 1: { c0: '0', c1: '1/√2' } },
  },
]

export default function QwCoinShift() {
  const [stage, setStage] = useState(0)
  const current = STAGES[stage]

  return (
    <div className="fig12-panel fig-qw-panel">
      <div className="fig12-chips">
        {STAGES.map((s, i) => (
          <button
            key={s.label}
            type="button"
            className={`fig12-chip${i === stage ? ' is-active' : ''}`}
            onClick={() => setStage(i)}
          >
            {i + 1}. {s.label}
          </button>
        ))}
      </div>

      <div className="fig-qw-slots">
        {POSITIONS.map((pos) => {
          const cell = current.cells[pos]
          return (
            <div key={pos} className={`fig-qw-slot${cell ? ' is-occupied' : ''}`}>
              <span className="fig-qw-slot-pos">{pos > 0 ? `+${pos}` : pos}</span>
              {cell ? (
                <div className="fig-qw-slot-amp">
                  <span>|0&gt;: {cell.c0}</span>
                  <span>|1&gt;: {cell.c1}</span>
                </div>
              ) : (
                <span className="fig-qw-slot-empty">0</span>
              )}
            </div>
          )
        })}
      </div>

      <p className="fig12-note">{current.note}</p>
    </div>
  )
}
