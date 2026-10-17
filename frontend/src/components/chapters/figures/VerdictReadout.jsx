import { useState } from 'react'
import { circuitOf, run, labelOf, bitOf } from './registerMath.js'
import { oraclesFor, stepsFor, classify } from './deutsch.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the whole algorithm, end to end, and what the register says.
 *
 * The previous figures took the protocol apart. This one puts it back
 * together and runs it, so the reader sees the claim in its final form: one
 * oracle call, one readout, and a verdict that is right every time rather than
 * usually.
 *
 * It also does the thing the lesson lab does not have room to explain. The
 * verdict is only whether the register read all zeros, which is one bit, but
 * the register is n bits and the other outcomes are not noise. For an oracle
 * of the form f(x) = a.x the register reads back a exactly, so the measured
 * string names the input bits the function actually depends on. That is
 * Bernstein-Vazirani, it costs nothing extra, and a reader who has just
 * watched the interference figure can see why: the amplitude concentrates
 * wherever the sign pattern matches, and the sign pattern is a.
 *
 * Probabilities are drawn as bars over every basis state, empty ones included,
 * because "one bar at full height and the rest at zero" is the result and it
 * cannot be read off a chart that omits the zeros.
 */
export default function VerdictReadout() {
  const [n, setN] = useState(3)
  const [pick, setPick] = useState('balanced_second')

  const options = oraclesFor(n).filter((o) => o.steps)
  const oracle = options.find((o) => o.id === pick) ?? options[0]
  const size = 2 ** n

  const result = run(circuitOf(n + 1, stepsFor(oracle, n)))

  // Marginal over the input register: sum the target's two branches.
  const probs = Array.from({ length: size }, (_, y) => {
    let total = 0
    for (const bit of [0, 1]) {
      const amp = result.statevector[y + bit * size]
      total += amp.re * amp.re + amp.im * amp.im
    }
    return total
  })

  const best = probs.indexOf(Math.max(...probs))
  const allZero = probs[0] > 1 - 1e-9
  const kind = classify(oracle, n)
  const dependsOn = Array.from({ length: n }, (_, q) => q).filter((q) => bitOf(best, q))

  return (
    <div className="fig9-panel fig-dj-verdict">
      <div className="fig9-chips" role="group" aria-label="Oracle">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            className={`fig9-chip${o.id === oracle.id ? ' is-active' : ''}`}
            aria-pressed={o.id === oracle.id}
            onClick={() => setPick(o.id)}
          >
            {o.label}
          </button>
        ))}
      </div>

      <label className="fig9-slider">
        <span>Input bits n = <b>{n}</b></span>
        <input
          type="range"
          min="1"
          max="4"
          value={n}
          onChange={(e) => {
            const next = Number(e.target.value)
            setN(next)
            if (!oraclesFor(next).some((o) => o.id === pick && o.steps)) setPick('balanced_first')
          }}
          aria-valuetext={`n ${n} input ${n === 1 ? 'bit' : 'bits'}`}
        />
      </label>

      <div className="fig-dj-prob" role="img" aria-label="Probability of each register outcome">
        {probs.map((p, y) => (
          <div className={`fig-dj-prob-col${y === 0 ? ' is-zero' : ''}`} key={y}>
            <div className="fig-dj-prob-track">
              <span className="fig-dj-prob-fill" style={{ height: `${p * 100}%` }} />
            </div>
            <span className="fig-dj-prob-tick">{labelOf(y, n)}</span>
          </div>
        ))}
      </div>
      <p className="fig9-label">
        Every outcome the register could give, including the ones with no
        probability at all. Highest numbered qubit on the left, so q0 is the
        last character.
      </p>

      <dl className="fig9-readout">
        <div>
          <dt>Oracle calls</dt>
          <dd className="is-key">1</dd>
        </div>
        <div>
          <dt>Register reads</dt>
          <dd className="is-key">{labelOf(best, n)}</dd>
        </div>
        <div>
          <dt>With probability</dt>
          <dd>{(probs[best] * 100).toFixed(1)}%</dd>
        </div>
        <div>
          <dt>Verdict</dt>
          <dd className="is-key">{allZero ? 'constant' : 'balanced'}</dd>
        </div>
      </dl>
      <SettledReadout text={`${oracle.label}: register reads ${labelOf(best, n)} with probability ${(probs[best] * 100).toFixed(1)} percent. Verdict ${allZero ? 'constant' : 'balanced'}.`} />

      <p className={`fig9-verdict${allZero === (kind === 'constant') ? ' is-on' : ' is-warn'}`}>
        {allZero
          ? 'All zeros, so the verdict is constant, and it came out at 100 percent rather than most of the time. There is no shot count to raise and no error bar: a single run settles it.'
          : `Not all zeros, so the verdict is balanced. The register read ${labelOf(best, n)}, and the 1s in it sit on ${dependsOn.length === 1 ? `qubit q${dependsOn[0]}` : `qubits ${dependsOn.map((q) => `q${q}`).join(' and ')}`}, which ${dependsOn.length === 1 ? 'is' : 'are'} exactly the input bit${dependsOn.length === 1 ? '' : 's'} this oracle depends on.`}
      </p>

      <p className="fig9-note">
        The verdict uses one bit of the answer: was it all zeros or not. The
        rest of the register is free information about which bits f reads, and
        turning that into an algorithm of its own gives Bernstein-Vazirani,
        which recovers a whole n bit secret in one query.
      </p>
    </div>
  )
}
