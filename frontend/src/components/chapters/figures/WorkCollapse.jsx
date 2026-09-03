import { useState } from 'react'
import { combAfterWorkMeasurement, multiplicativeOrder, orbit } from './shor.js'

/**
 * Fig. - what one measurement of the work register leaves behind.
 *
 * This is the step where most accounts wave a hand. The register holds every
 * exponent at once and the work register holds a^x for each of them, and the
 * usual next sentence is "so we have computed the function everywhere". That
 * sentence is true and useless: measuring the counting register at this point
 * returns one uniformly random exponent, which is exactly what a coin would
 * have given.
 *
 * Measuring the work register instead is the move. It returns some residue y,
 * chosen at random, and the counting register is left holding an even
 * superposition of every exponent that maps to that y. Those exponents are r
 * apart. The period is now written into the state as a spacing, and the offset
 * where the comb starts is random and unknown.
 *
 * The offset is the thing to watch across several measurements. It moves every
 * time. Part 05 is the argument that it does not matter, and this figure is
 * where a reader should first notice that it would be a problem for any method
 * that read positions rather than spacings.
 */

const N = 21
const A = 2
const COUNTING = 5

export default function WorkCollapse() {
  const [y, setY] = useState(null)
  const size = 2 ** COUNTING
  const values = orbit(A, N, size)
  const r = multiplicativeOrder(A, N)

  const residues = [...new Set(values)].sort((p, q) => p - q)
  const comb = y === null ? null : combAfterWorkMeasurement(N, A, COUNTING, y)

  return (
    <div className="fig12-panel fig-shor-collapse">
      <p className="fig12-label">
        N = <b>{N}</b>, a = <b>{A}</b>, counting register of <b>{COUNTING}</b> qubits,
        so <b>{size}</b> exponents at once
      </p>

      <div className="fig12-chips">
        <button
          type="button"
          className="fig12-btn"
          onClick={() => {
            const roll = values[Math.floor(Math.random() * values.length)]
            setY(roll)
          }}
        >
          Measure the work register
        </button>
        <button type="button" className="fig12-btn" onClick={() => setY(null)} disabled={y === null}>
          Put it back
        </button>
      </div>

      <div className="fig-shor-strip" role="img" aria-label="Exponents surviving the measurement">
        {values.map((value, x) => {
          const alive = y === null || value === y
          return (
            <span
              key={x}
              className={`fig-shor-tooth${alive ? ' is-alive' : ''}${y !== null && alive ? ' is-tooth' : ''}`}
              title={`x = ${x}, a^x mod N = ${value}`}
            />
          )
        })}
      </div>
      <p className="fig12-label">
        {y === null
          ? 'Every exponent from 0 to 31 is present, with equal amplitude.'
          : `Only the exponents with a^x = ${y} survive. They are the teeth of a comb.`}
      </p>

      <div className="fig12-chips" role="group" aria-label="Possible residues">
        {residues.map((value) => (
          <button
            key={value}
            type="button"
            className={`fig12-chip${value === y ? ' is-active' : ''}`}
            onClick={() => setY(value)}
          >
            {value}
          </button>
        ))}
      </div>
      <p className="fig12-label">
        The measurement returns one of these, at random. Selecting one by hand
        is the same state, chosen rather than drawn.
      </p>

      <dl className="fig12-readout">
        <div>
          <dt>Residue measured</dt>
          <dd className="is-key">{y === null ? 'not yet' : y}</dd>
        </div>
        <div>
          <dt>Exponents left</dt>
          <dd>{comb ? comb.teeth.join(', ') : `all ${size}`}</dd>
        </div>
        <div>
          <dt>Offset of the first tooth</dt>
          <dd className="is-bad">{comb ? comb.offset : 'undefined'}</dd>
        </div>
        <div>
          <dt>Spacing between teeth</dt>
          <dd className="is-key">{r}</dd>
        </div>
      </dl>

      <p className={`fig12-verdict${y === null ? '' : ' is-on'}`}>
        {y === null
          ? 'Measure the counting register now and you get one random exponent. That is a coin flip with extra steps, and it is the state of the algorithm before the interesting part.'
          : `The spacing is ${r} whatever residue came back, and the offset is ${comb.offset}, which is random. Measuring this register directly would return one tooth and tell you nothing about the spacing.`}
      </p>

      <p className="fig12-note">
        Nothing here needs the work register to be measured in practice. Leaving
        it entangled and untouched gives the counting register the same
        distribution, because the two are correlated and the work register is
        never looked at again. The measurement is put in because it makes the
        comb visible.
      </p>
    </div>
  )
}
