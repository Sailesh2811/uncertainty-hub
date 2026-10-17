import { useState } from 'react'
import { labelOf } from './registerMath.js'
import { oraclesFor, signPattern, outcome, classify } from './deutsch.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — the closing Hadamards, done as a running total.
 *
 * The last step of the algorithm is usually written as one line of algebra and
 * then asserted. That line is where every reader is lost, because it does two
 * things at once: it applies n Hadamards, and it evaluates a sum over 2^n
 * terms. Neither is hard, together they are opaque.
 *
 * So the figure does only the part that matters and does it one term at a
 * time. The amplitude of the all zeros outcome is the plain average of the
 * signs, with no dot product and no interference to keep track of, because
 * x.0 is 0 for every x. Adding the terms up in front of the reader is enough:
 * a constant function walks the total steadily out to plus or minus one, and a
 * balanced one walks it out and back to exactly zero.
 *
 * The cancellation is the thing to watch, and it is why the running total is
 * drawn as a line rather than reported as a number. Half the terms push one
 * way and half push the other, and the final zero is not an absence of
 * amplitude but a collision of it.
 */
export default function InterferenceSum() {
  const [n, setN] = useState(3)
  const [pick, setPick] = useState('balanced_first')
  const [upto, setUpto] = useState(2 ** 3)

  const options = oraclesFor(n).filter((o) => o.steps)
  const oracle = options.find((o) => o.id === pick) ?? options[0]
  const size = 2 ** n
  const signs = signPattern(oracle, n)
  const shown = Math.min(upto, size)

  // The running total, normalised the way the amplitude is: divided by 2^n.
  const partials = []
  let total = 0
  for (let x = 0; x < size; x += 1) {
    total += signs[x]
    partials.push(total / size)
  }
  const current = shown === 0 ? 0 : partials[shown - 1]
  const final = partials[size - 1]
  const kind = classify(oracle, n)
  const p0 = outcome(oracle, n)[0].prob

  const W = 360
  const H = 90
  const mid = H / 2
  const px = (i) => 10 + (i / Math.max(1, size)) * (W - 20)
  const py = (v) => mid - v * (mid - 10)
  const path = partials
    .slice(0, shown)
    .map((v, i) => `${i === 0 ? 'M' : 'L'} ${px(i + 1).toFixed(1)} ${py(v).toFixed(1)}`)
    .join(' ')

  const reset = (next) => {
    setN(next)
    setUpto(2 ** next)
    if (!oraclesFor(next).some((o) => o.id === pick && o.steps)) setPick('balanced_first')
  }

  return (
    <div className="fig9-panel fig-dj-sum">
      <div className="fig9-chips" role="group" aria-label="Oracle">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            className={`fig9-chip${o.id === oracle.id ? ' is-active' : ''}`}
            onClick={() => { setPick(o.id); setUpto(2 ** n) }}
          >
            {o.label}
          </button>
        ))}
      </div>

      <label className="fig9-slider">
        <span>Input bits n = <b>{n}</b></span>
        <input type="range" min="1" max="4" value={n} onChange={(e) => reset(Number(e.target.value))} aria-valuetext={`n ${n} input ${n === 1 ? 'bit' : 'bits'}`} />
      </label>

      <label className="fig9-slider">
        <span>Terms added: <b>{shown}</b> of {size}</span>
        <input
          type="range"
          min="0"
          max={size}
          value={shown}
          onChange={(e) => setUpto(Number(e.target.value))}
          aria-valuetext={`${shown} of ${size} terms added`}
        />
      </label>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-dj-sum-plot" role="img" aria-label="Running total of the signs">
        <line className="fig9-axis" x1="10" y1={mid} x2={W - 10} y2={mid} />
        <line className="fig9-axis is-faint" x1="10" y1={py(1)} x2={W - 10} y2={py(1)} />
        <line className="fig9-axis is-faint" x1="10" y1={py(-1)} x2={W - 10} y2={py(-1)} />
        <text className="fig9-axis-label" x="2" y={py(1) + 3}>+1</text>
        <text className="fig9-axis-label" x="2" y={mid + 3}>0</text>
        <text className="fig9-axis-label" x="2" y={py(-1) + 3}>-1</text>
        {path && <path className="fig-dj-sum-line" d={path} />}
        {shown > 0 && <circle className="fig-dj-sum-dot" cx={px(shown)} cy={py(current)} r="3.5" />}
      </svg>

      <ul className="fig-dj-terms">
        {signs.slice(0, size).map((s, x) => (
          <li key={x} className={`fig-dj-term${x < shown ? ' is-added' : ''}${s < 0 ? ' is-neg' : ''}`}>
            <span className="fig-dj-term-x">{labelOf(x, n)}</span>
            <span className="fig-dj-term-s">{s < 0 ? '-1' : '+1'}</span>
          </li>
        ))}
      </ul>

      <dl className="fig9-readout">
        <div>
          <dt>Running total / {size}</dt>
          <dd>{current.toFixed(3)}</dd>
        </div>
        <div>
          <dt>Final amplitude of |{'0'.repeat(n)}⟩</dt>
          <dd className="is-key">{final.toFixed(3)}</dd>
        </div>
        <div>
          <dt>Its probability</dt>
          <dd className="is-key">{(p0 * 100).toFixed(1)}%</dd>
        </div>
      </dl>
      <SettledReadout text={`${shown} of ${size} terms added: running total ${current.toFixed(3)}. Final amplitude ${final.toFixed(3)}, probability ${(p0 * 100).toFixed(1)} percent.`} />

      <p className="fig9-verdict is-on">
        {kind === 'constant'
          ? `Every term pushes the same way, so the total runs straight out to ${final > 0 ? '+1' : '-1'}. The all zeros outcome takes the entire probability and nothing is left for anything else.`
          : 'Half the terms push up and half push down, so the total returns to exactly zero. The all zeros outcome is not unlikely here, it is impossible: the amplitude that would have gone there has cancelled itself out.'}
      </p>

      <p className="fig9-note">
        The amplitude of the all zeros outcome is the average of the signs, and
        the promise leaves it only two possible values. Plus or minus one when
        the function is constant, zero when it is balanced. There is nothing in
        between to be uncertain about, which is why one query is enough and why
        the answer is exact rather than probable.
      </p>
    </div>
  )
}
