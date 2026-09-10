import { useState } from 'react'
import { GATES, KETP, apply, probs, carg, ket, name } from './gateMath.js'

/**
 * Fig. — T, eight times, all the way round and back.
 *
 * S and T are where a reader who has been coping so far tends to give up,
 * because they are introduced as matrices with an i and a 45 degree phase in
 * them and there is nothing to hold on to. The hand on a dial is something to
 * hold on to. Each T advances it by an eighth of a turn, and after eight
 * presses the state is exactly what it was.
 *
 * The probability bars sit underneath and never move, at any setting. That is
 * not a decoration: it is the reason these gates exist. A gate that changed
 * the probabilities could not be used to set up interference without also
 * disturbing what you were about to measure.
 */

const TURN = 2 * Math.PI

export default function PhaseDial() {
  const [n, setN] = useState(0)

  let psi = KETP
  for (let i = 0; i < n; i += 1) psi = apply(GATES.T, psi)

  const [p0, p1] = probs(psi)
  const phase = (carg(psi[1]) - carg(psi[0]) + TURN) % TURN
  const deg = Math.round((phase * 180) / Math.PI)
  const alias = name(psi)

  const cx = 70
  const cy = 70
  const r = 46
  const hand = { x: cx + r * Math.cos(phase), y: cy - r * Math.sin(phase) }

  // The eight stops a chain of T gates visits, drawn as ticks so the reader
  // can see the destination before arriving at it.
  const ticks = Array.from({ length: 8 }, (_, i) => {
    const a = (i * TURN) / 8
    return {
      x1: cx + (r - 6) * Math.cos(a),
      y1: cy - (r - 6) * Math.sin(a),
      x2: cx + r * Math.cos(a),
      y2: cy - r * Math.sin(a),
    }
  })

  const home = n > 0 && n % 8 === 0

  return (
    <div className="fig-pd">
      <div className="fig-pd-dial">
        <svg viewBox="0 0 140 140" role="img" aria-label={`Relative phase at ${deg} degrees`}>
          <circle className="fig-pd-ring" cx={cx} cy={cy} r={r} />
          {ticks.map((t, i) => (
            <line key={i} className="fig-pd-tick" x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} />
          ))}
          <line className="fig-pd-ax" x1={cx - r - 8} y1={cy} x2={cx + r + 8} y2={cy} />
          <line className="fig-pd-ax" x1={cx} y1={cy - r - 8} x2={cx} y2={cy + r + 8} />
          <line className="fig-pd-hand" x1={cx} y1={cy} x2={hand.x} y2={hand.y} />
          <circle className="fig-pd-dot" cx={hand.x} cy={hand.y} r="5" />
        </svg>
        <p className="fig-pd-angle">
          Relative phase <b>{deg}°</b>
        </p>
      </div>

      <div className="fig-pd-panel">
        <div className="fig-pd-actions">
          <button type="button" className="fig-pd-apply" onClick={() => setN((v) => v + 1)}>
            Apply T
          </button>
          <button type="button" className="fig-pd-reset" onClick={() => setN(0)} disabled={n === 0}>
            Reset
          </button>
        </div>

        <p className="fig-pd-count">
          Starting from |+⟩, T applied <b>{n}</b> {n === 1 ? 'time' : 'times'}
        </p>
        <p className="fig-pd-ket">
          {ket(psi)}
          {alias && <span className="fig-pd-alias">{alias}</span>}
        </p>

        <div className="fig-pd-bars">
          {[p0, p1].map((p, i) => (
            <div className="fig-pd-bar-row" key={i}>
              <span className="fig-pd-bar-key">{i}</span>
              <span className="fig-pd-bar-track">
                <span className="fig-pd-bar-fill" style={{ width: `${p * 100}%` }} />
              </span>
              <span className="fig-pd-bar-val">{p.toFixed(2)}</span>
            </div>
          ))}
        </div>

        <p className="fig-pd-ladder">
          <span>T twice is S</span>
          <span>S twice is Z</span>
          <span>T eight times is nothing at all</span>
        </p>

        <p className={`fig-pd-verdict${home ? ' is-home' : ''}`}>
          {home
            ? `${n / 8 === 1 ? 'Eight eighths of a turn, which is one full turn' : `${n} eighths of a turn, which is ${n / 8} full turns`}. After ${n} gates the state is exactly |+⟩ again.`
            : 'The bars have not moved and they will not. Every gate on this dial leaves the measurement alone and changes only what the next gate will do.'}
        </p>
      </div>
    </div>
  )
}
