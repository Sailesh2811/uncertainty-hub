import { useState } from 'react'
import { rng } from './measureMath.js'

/**
 * Fig. — one shot is noise. The distribution is the measurement.
 *
 * Chapter 1's measurement figure made this point once and moved on. It is
 * worth a part of its own here because it is the practical fact that governs
 * how quantum computers are actually used: you never run a circuit, you run it
 * a few thousand times, and the answer is a histogram.
 *
 * The band is the honest part. An estimate from N shots is wrong by roughly
 * 1/(2 sqrt N), so ten shots on a 0.75 state can easily read 0.6 and a reader
 * who saw that without the band would think the theory had failed. Four times
 * the shots for half the error is also the reason shot counts in real papers
 * are in the thousands rather than the tens.
 */

const TRUE_P = 0.75
const STEPS = [10, 40, 160, 640, 2560]

function estimate(n, seed) {
  const next = rng(seed)
  let ones = 0
  for (let i = 0; i < n; i += 1) if (next() < TRUE_P) ones += 1
  return ones / n
}

export default function ShotNoise() {
  const [seed, setSeed] = useState(23)
  const [shown, setShown] = useState(1)

  const rows = STEPS.slice(0, shown).map((n, i) => {
    const p = estimate(n, seed + i * 6151)
    return { n, p, err: 1 / (2 * Math.sqrt(n)) }
  })
  const last = rows[rows.length - 1]

  return (
    <div className="fig4-panel fig-shot">
      <p className="fig4-note">
        A state prepared so that P(0) is exactly <b>0.750</b>. Nothing about it
        changes below. Only the number of shots does.
      </p>

      <div className="fig-shot-rows">
        {rows.map((r) => (
          <div className="fig-shot-row" key={r.n}>
            <span className="fig-shot-n">{r.n.toLocaleString()} shots</span>
            <span className="fig-shot-track">
              <span
                className="fig-shot-band"
                style={{
                  left: `${Math.max(0, (TRUE_P - r.err) * 100)}%`,
                  width: `${Math.min(100, 2 * r.err * 100)}%`,
                }}
              />
              <span className="fig-shot-truth" style={{ left: `${TRUE_P * 100}%` }} />
              <span className="fig-shot-dot" style={{ left: `${r.p * 100}%` }} />
            </span>
            <span className="fig-shot-val">{r.p.toFixed(3)}</span>
          </div>
        ))}
      </div>

      <p className="fig4-legend">
        <span className="fig4-key is-dot">what this run measured</span>
        <span className="fig4-key is-truth">the true 0.750</span>
        <span className="fig4-key is-band">where an honest estimate should land</span>
      </p>

      <div className="fig4-chips">
        <button
          type="button"
          className="fig4-btn is-primary"
          onClick={() => setShown((s) => Math.min(STEPS.length, s + 1))}
          disabled={shown === STEPS.length}
        >
          Run four times as many
        </button>
        <button type="button" className="fig4-btn" onClick={() => { setShown(1); setSeed((s) => s + 1) }}>
          Start over with new luck
        </button>
      </div>

      <dl className="fig4-readout">
        <div>
          <dt>Shots so far</dt>
          <dd>{last.n.toLocaleString()}</dd>
        </div>
        <div>
          <dt>Off by</dt>
          <dd className="is-key">{Math.abs(last.p - TRUE_P).toFixed(3)}</dd>
        </div>
        <div>
          <dt>Expected error, about</dt>
          <dd>{last.err.toFixed(3)}</dd>
        </div>
      </dl>

      <p className={`fig4-verdict${shown === STEPS.length ? ' is-on' : ''}`}>
        {shown === STEPS.length
          ? 'Two hundred and fifty six times the shots bought sixteen times the accuracy. That square root is why a real experiment quotes thousands of shots and why cutting the error in half costs four times the machine time.'
          : 'Press the button and watch the band shrink. The dot moves too, but the band is the claim: the estimate is only ever good to about one over twice the square root of the shot count.'}
      </p>
    </div>
  )
}
