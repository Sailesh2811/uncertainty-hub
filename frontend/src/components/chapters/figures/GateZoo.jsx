import { useState } from 'react'
import { GATES, KET0, KET1, KETP, apply, fmt, ket, name, probs } from './gateMath.js'

/**
 * Fig. — the whole cast, on one card at a time.
 *
 * The chapter deliberately teaches four gates properly rather than seven
 * quickly, which leaves Y, S and T underexplained by design. This is where
 * they get placed: not taught again, but shown in the same frame as the ones
 * that were, so the reader leaves with a mental table rather than a list of
 * four and a vague sense that there were others.
 *
 * The three columns are chosen to make the chapter's two hardest points
 * survive as a habit. Every gate is shown acting on |+⟩ as well as on the two
 * basis states, because that is the column where X does nothing and Z does
 * something, and a reader who checks that column first will not fall for
 * either trap again.
 */

const ZOO = [
  {
    id: 'X',
    U: GATES.X,
    title: 'Pauli X',
    motion: 'Half a turn about x',
    line: 'Swaps the two amplitudes. On a basis state that looks exactly like a classical NOT, and on |+⟩ it does nothing at all.',
  },
  {
    id: 'Y',
    U: GATES.Y,
    title: 'Pauli Y',
    motion: 'Half a turn about y',
    line: 'Swaps the amplitudes and puts a phase on them at the same time. It is X and Z applied together, up to a factor you cannot measure.',
  },
  {
    id: 'Z',
    U: GATES.Z,
    title: 'Pauli Z',
    motion: 'Half a turn about z',
    line: 'Flips the sign of the |1⟩ amplitude and leaves every probability alone. Invisible to the next measurement, decisive for the next gate.',
  },
  {
    id: 'H',
    U: GATES.H,
    title: 'Hadamard',
    motion: 'Half a turn about the diagonal between x and z',
    line: 'Turns certainty into an even split and back again. It is its own inverse, which is why H H is the same as doing nothing.',
  },
  {
    id: 'S',
    U: GATES.S,
    title: 'Phase gate, S',
    motion: 'A quarter turn about z',
    line: 'Half of a Z. Two of them make a Z, which is the cleanest way to remember what it does.',
  },
  {
    id: 'T',
    U: GATES.T,
    title: 'T',
    motion: 'An eighth of a turn about z',
    line: 'Half of an S. The small angle is the point: with H it is enough to reach any single qubit gate you want, to any accuracy.',
  },
  {
    id: 'I',
    U: GATES.I,
    title: 'Identity',
    motion: 'No turn at all',
    line: 'Listed because it is a gate, and because a stretch of idle time on real hardware is meant to be one, whether you asked for it or not. Noise makes it only nearly one.',
  },
]

const INPUTS = [
  { label: '|0⟩', psi: KET0 },
  { label: '|1⟩', psi: KET1 },
  { label: '|+⟩', psi: KETP },
]

export default function GateZoo() {
  const [pick, setPick] = useState('X')
  const gate = ZOO.find((g) => g.id === pick)

  return (
    <div className="fig-zoo">
      <div className="fig-zoo-chips" role="group" aria-label="Gate">
        {ZOO.map((g) => (
          <button
            key={g.id}
            type="button"
            className={`fig-zoo-chip${g.id === pick ? ' is-active' : ''}`}
            onClick={() => setPick(g.id)}
          >
            {g.id}
          </button>
        ))}
      </div>

      <div className="fig-zoo-card">
        <div className="fig-zoo-head">
          <div>
            <p className="fig-zoo-title">{gate.title}</p>
            <p className="fig-zoo-motion">{gate.motion}</p>
          </div>
          <span className="fig-zoo-grid" aria-label={`${gate.id} matrix`}>
            <b>{fmt(gate.U[0][0])}</b><b>{fmt(gate.U[0][1])}</b>
            <b>{fmt(gate.U[1][0])}</b><b>{fmt(gate.U[1][1])}</b>
          </span>
        </div>

        <table className="fig-zoo-table">
          <thead>
            <tr>
              <th scope="col">In</th>
              <th scope="col">Out</th>
              <th scope="col">P(0)</th>
              <th scope="col">Changed?</th>
            </tr>
          </thead>
          <tbody>
            {INPUTS.map((input) => {
              const out = apply(gate.U, input.psi)
              const same = name(out) === input.label
              const [p0] = probs(out)
              return (
                <tr key={input.label} className={same ? 'is-same' : ''}>
                  <th scope="row">{input.label}</th>
                  <td>{name(out) ?? ket(out)}</td>
                  <td>{p0.toFixed(2)}</td>
                  <td>{same ? 'no' : 'yes'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>

        <p className="fig-zoo-line">{gate.line}</p>
      </div>
    </div>
  )
}
