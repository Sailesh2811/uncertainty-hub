import { useState } from 'react'
import { codeById, singleError, syndromeOf } from './qec.js'

/**
 * Fig. - the nine qubit code, and where each kind of error shows up.
 *
 * Shor's construction looks arbitrary until it is drawn as what it is: the
 * phase flip code with each of its three qubits replaced by a bit flip code.
 * Three blocks of three. The inner checks compare qubits inside a block and
 * catch bit flips. The outer checks compare whole blocks and catch phase
 * flips. Nesting is the entire idea, and every code since is a cleverer way of
 * doing the same two jobs at once.
 *
 * The syndrome bits here are not looked up. They come from Pauli commutation
 * against the code's eight stabiliser generators, which is the same function
 * part 08 uses for every other code in the chapter. So the reader can pick any
 * of the twenty seven single qubit errors and watch which checks move, and the
 * answer is computed from the code's definition rather than typed in.
 *
 * The row worth trying is Z on any qubit. The three inner checks stay quiet,
 * because a Z inside a block is invisible to a parity check made of Zs, and an
 * outer check fires instead. That is the nesting doing its job.
 */

const BLOCKS = [[0, 1, 2], [3, 4, 5], [6, 7, 8]]
const PAULIS = ['X', 'Y', 'Z']

export default function ShorNine() {
  const [qubit, setQubit] = useState(4)
  const [pauli, setPauli] = useState('Z')

  const code = codeById('shor')
  const syndrome = syndromeOf(code, singleError(9, qubit, pauli))
  const inner = syndrome.slice(0, 6)
  const outer = syndrome.slice(6)
  const innerFired = inner.some(Boolean)
  const outerFired = outer.some(Boolean)

  return (
    <div className="fig12-panel fig-qec-shor">
      <div className="fig12-chips" role="group" aria-label="Which Pauli error">
        {PAULIS.map((p) => (
          <button
            key={p}
            type="button"
            className={`fig12-chip${p === pauli ? ' is-active' : ''}`}
            onClick={() => setPauli(p)}
          >
            {p} error
          </button>
        ))}
      </div>

      <p className="fig12-label">Select the qubit it lands on.</p>

      <div className="fig-qec-blocks">
        {BLOCKS.map((block, b) => (
          <div key={b} className={`fig-qec-block${block.includes(qubit) ? ' is-hit' : ''}`}>
            <p className="fig-qec-block-head">block {b + 1}</p>
            <div className="fig-qec-block-qubits">
              {block.map((q) => (
                <button
                  key={q}
                  type="button"
                  className={`fig-qec-qubit${q === qubit ? ' is-active' : ''}`}
                  onClick={() => setQubit(q)}
                >
                  q{q}
                </button>
              ))}
            </div>
            <p className={`fig-qec-block-check${inner[b * 2] || inner[b * 2 + 1] ? ' is-on' : ''}`}>
              inner {inner[b * 2]}{inner[b * 2 + 1]}
            </p>
          </div>
        ))}
      </div>

      <div className="fig-qec-outer">
        <span className={`fig-qec-outer-check${outer[0] ? ' is-on' : ''}`}>
          outer check, blocks 1 and 2: <b>{outer[0]}</b>
        </span>
        <span className={`fig-qec-outer-check${outer[1] ? ' is-on' : ''}`}>
          outer check, blocks 2 and 3: <b>{outer[1]}</b>
        </span>
      </div>

      <dl className="fig12-readout">
        <div>
          <dt>Error</dt>
          <dd className="is-key">{pauli} on q{qubit}</dd>
        </div>
        <div>
          <dt>Inner checks, six Z parities</dt>
          <dd className={innerFired ? 'is-key' : ''}>{inner.join('')}</dd>
        </div>
        <div>
          <dt>Outer checks, two X parities</dt>
          <dd className={outerFired ? 'is-key' : ''}>{outer.join('')}</dd>
        </div>
        <div>
          <dt>Seen at all</dt>
          <dd className={innerFired || outerFired ? 'is-key' : 'is-bad'}>
            {innerFired || outerFired ? 'yes' : 'no'}
          </dd>
        </div>
      </dl>

      <p className="fig12-verdict is-on">
        {pauli === 'X'
          ? 'A bit flip moves an inner check inside its own block and leaves the outer checks alone. The block it is in is named by which inner bits fired.'
          : pauli === 'Z'
            ? 'A phase flip is invisible to every inner check, because a Z commutes with a parity made of Zs. The outer checks catch it instead, and they name the block rather than the qubit. That is enough: a Z anywhere in a block does the same damage, so any one of them can be corrected.'
            : 'A Y is both errors at once, so an inner check and an outer check fire together. The code reads them as two independent problems and fixes them as two.'}
      </p>

      <p className="fig12-note">
        Every one of the twenty seven single qubit errors moves at least one
        check, which is what makes this the first complete quantum code. It
        costs nine qubits to protect one, and the reason is written on the
        screen: three qubits to survive a bit flip, times three to survive a
        phase flip.
      </p>
    </div>
  )
}
