import { useState } from 'react'
import { TARGETS, coprimes, multiplicativeOrder, orbit } from './shor.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the function whose period is the answer.
 *
 * f(x) = a^x mod N is drawn as a strip of values rather than as a curve,
 * because it is not a curve. It jumps around, it never settles, and the only
 * structure in it is that it comes back to 1 and then repeats exactly. The
 * repeat is easy to see here and that is the honest difficulty of the subject:
 * at N = 15 the period is obvious by eye, and at the sizes RSA uses the period
 * can be larger than the number of atoms in the visible universe.
 *
 * The wrap control is what makes the period visible as a shape rather than as
 * a claim. Set the row length to r and every column holds one value. Set it to
 * anything else and the pattern shears. That is exactly the test a classical
 * period finder has to run, and it has to run it for every candidate r.
 */
export default function ModularOrbit() {
  const [N, setN] = useState(21)
  const [a, setA] = useState(2)
  const [wrap, setWrap] = useState(6)

  const bases = coprimes(N)
  const base = bases.includes(a) ? a : bases[0]
  const r = multiplicativeOrder(base, N)
  const values = orbit(base, N, 36)
  const aligned = wrap === r

  return (
    <div className="fig12-panel fig-shor-orbit">
      <div className="fig12-chips" role="group" aria-label="Number to factor">
        {TARGETS.map((value) => (
          <button
            key={value}
            type="button"
            className={`fig12-chip${value === N ? ' is-active' : ''}`}
            onClick={() => { setN(value); setA(coprimes(value)[0]) }}
          >
            N = {value}
          </button>
        ))}
      </div>

      <div className="fig12-chips" role="group" aria-label="Base a">
        {bases.slice(0, 10).map((value) => (
          <button
            key={value}
            type="button"
            className={`fig12-chip${value === base ? ' is-active' : ''}`}
            onClick={() => setA(value)}
          >
            a = {value}
          </button>
        ))}
      </div>

      <label className="fig12-slider">
        <span>Row length <b>{wrap}</b>, the period you are testing for</span>
        <input
          type="range"
          min="2"
          max="12"
          value={wrap}
          onChange={(e) => setWrap(Number(e.target.value))}
          aria-valuetext={`Row length ${wrap}`}
        />
      </label>

      <div
        className="fig-shor-grid"
        style={{ gridTemplateColumns: `repeat(${wrap}, minmax(0, 1fr))` }}
        role="img"
        aria-label={`Values of ${base} to the power x modulo ${N}, wrapped every ${wrap} columns`}
      >
        {values.map((value, x) => (
          <span
            key={x}
            className={`fig-shor-cell${value === 1 ? ' is-one' : ''}${aligned ? ' is-aligned' : ''}`}
          >
            {value}
          </span>
        ))}
      </div>

      <dl className="fig12-readout">
        <div>
          <dt>Sequence starts</dt>
          <dd>{values.slice(0, 8).join(', ')} ...</dd>
        </div>
        <div>
          <dt>Period r</dt>
          <dd className="is-key">{r}</dd>
        </div>
        <div>
          <dt>Row length</dt>
          <dd className={aligned ? 'is-key' : ''}>{wrap}</dd>
        </div>
        <div>
          <dt>Columns constant</dt>
          <dd className={aligned ? 'is-key' : 'is-bad'}>{aligned ? 'yes' : 'no'}</dd>
        </div>
      </dl>
      <SettledReadout text={aligned ? `Row length ${wrap} matches the period: columns constant.` : `Row length ${wrap} does not match the period: columns shear.`} />

      <p className={`fig12-verdict${aligned ? ' is-on' : ' is-warn'}`}>
        {aligned
          ? `Row length ${wrap} matches the period, so every column repeats one value and the block is made of identical rows.`
          : `Row length ${wrap} does not match the period ${r}, so the columns shear. A classical search has to try lengths one at a time, and for a 2048 bit N there are more lengths to try than there is time to try them.`}
      </p>

      <p className="fig12-note">
        Computing any single value is cheap. Repeated squaring gets a<sup>x</sup> mod N
        in about log x multiplications, however large x is. What is expensive
        is that r itself can be nearly as large as N, so walking the sequence
        until it returns to 1 is a walk of exponentially many steps in the
        number of digits.
      </p>
    </div>
  )
}
