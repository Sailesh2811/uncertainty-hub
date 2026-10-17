import { useState } from 'react'
import { circuitOf, run, allStates } from './registerMath.js'
import { concurrence } from './twoQubitMath.js'
import { DECODE, MESSAGES, readWires, partialPair, successFor } from './superdense.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — an imperfect pair, and the price of it.
 *
 * Every figure so far has used a perfect Bell pair, which no laboratory has.
 * Real entanglement is distributed over lossy fibre and held in imperfect
 * memories, so the practical question is what a degraded pair is worth.
 *
 * The answer is unusually clean and the chapter states it: the chance Bob gets
 * the message right is (1 + C)/2, where C is how entangled the pair is. There
 * is no threshold and nothing falls off a cliff. Half a pair buys three
 * quarters of a message.
 *
 * The lower end is the part worth pausing on. At C = 0 the success rate is
 * 0.5, not the 0.25 of pure guessing, because a useless pair still leaves the
 * X gate visible on the qubit that travels. That is one bit of two arriving,
 * which is the classical capacity from part 07 turning up again from a
 * completely different direction.
 */

function successAt(theta) {
  const dist = partialPair(theta)
  let total = 0
  for (const m of MESSAGES) {
    const result = run(circuitOf(2, [...dist, ...m.gates, ...DECODE]))
    for (const s of allStates(result, 2)) {
      if (readWires(s.index) === m.bits) total += s.prob / MESSAGES.length
    }
  }
  return total
}

const W = 420
const H = 140

/* Left gutter wide enough for a four character label at the axis font size. */
const PAD_L = 46

export default function PairQuality() {
  const [deg, setDeg] = useState(45)
  const theta = (deg * Math.PI) / 180

  const pair = run(circuitOf(2, partialPair(theta)))
  const conc = concurrence(pair.statevector)
  const measured = successAt(theta)
  const predicted = successFor(conc)

  const curve = []
  for (let d = 0; d <= 45; d += 1) {
    const c = Math.abs(Math.sin((2 * d * Math.PI) / 180))
    curve.push({ c, s: successFor(c) })
  }

  const x = (c) => PAD_L + c * (W - PAD_L - 20)
  const y = (s) => H - 26 - (s - 0.5) * 2 * (H - 46)

  return (
    <div className="fig6-panel fig-qual">
      <label className="fig6-slider">
        <span>Pair quality, at <b>{deg}°</b> of the preparation</span>
        <input type="range" min="0" max="45" step="1" value={deg} onChange={(e) => setDeg(Number(e.target.value))} aria-valuetext={`${deg} degrees`} />
      </label>

      <div className="fig6-chips">
        {[0, 15, 30, 45].map((d) => (
          <button
            key={d}
            type="button"
            className={`fig6-chip${deg === d ? ' is-active' : ''}`}
            onClick={() => setDeg(d)}
          >
            {d === 45 ? 'perfect' : d === 0 ? 'useless' : `${d}°`}
          </button>
        ))}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Success against pair quality, currently ${measured.toFixed(2)}`}>
        {[0.5, 0.75, 1].map((s) => (
          <g key={s}>
            <line className="fig6-axis is-faint" x1={PAD_L} y1={y(s)} x2={W - 20} y2={y(s)} />
            <text className="fig6-axis-label" x={PAD_L - 6} y={y(s) + 4} textAnchor="end">{s.toFixed(2)}</text>
          </g>
        ))}
        <polyline
          className="fig-qual-line"
          points={curve.map((p) => `${x(p.c).toFixed(1)},${y(p.s).toFixed(1)}`).join(' ')}
        />
        <line className="fig-qual-cursor" x1={x(conc)} y1={y(0.5)} x2={x(conc)} y2={y(1)} />
        <circle className="fig-qual-dot" cx={x(conc)} cy={y(measured)} r="5" />
        <text className="fig6-axis-label" x={PAD_L} y={H - 6}>no entanglement</text>
        <text className="fig6-axis-label" x={W - 20} y={H - 6} textAnchor="end">a perfect pair</text>
      </svg>

      <dl className="fig6-readout">
        <div>
          <dt>How entangled the pair is</dt>
          <dd>{conc.toFixed(3)}</dd>
        </div>
        <div>
          <dt>Chance Bob reads the message</dt>
          <dd className="is-key">{(measured * 100).toFixed(1)}%</dd>
        </div>
        <div>
          <dt>Which is (1 + C) / 2</dt>
          <dd>{(predicted * 100).toFixed(1)}%</dd>
        </div>
      </dl>
      <SettledReadout
        text={`Concurrence ${conc.toFixed(3)}, chance Bob reads the message ${(measured * 100).toFixed(1)} percent.`}
      />

      <p className={`fig6-verdict${conc > 0.99 ? ' is-on' : ''}`}>
        {conc > 0.99
          ? 'A perfect pair, and a certain message. This is the only point on the curve where the protocol is exact.'
          : conc < 0.01
            ? 'No entanglement at all, and the success rate settles at 50% rather than the 25% of pure guessing. The X gate is still visible on the qubit that travels, so one bit of the two arrives. One qubit, one bit.'
            : 'A degraded pair degrades the message smoothly. There is no threshold to fall off and no setting where the protocol suddenly stops working: it gets less reliable in exact proportion to how much entanglement is left.'}
      </p>
    </div>
  )
}
