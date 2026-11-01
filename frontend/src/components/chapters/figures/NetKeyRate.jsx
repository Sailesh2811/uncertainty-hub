import { useState } from 'react'
import {
  keyRateAt,
  qkdRange,
  QBER_LIMIT,
  OPTICAL_ERROR,
  SOURCE_RATE,
} from './quantumNetworking.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the secret key rate, and the ceiling nothing without a repeater gets
 * past.
 *
 * Two curves. The lower one is what a real BB84 link delivers: the sifted rate
 * multiplied by the fraction of each bit that survives error correction and
 * privacy amplification. It falls off a cliff near 320 km, and the cliff is
 * not the fibre running out. It is the quantum bit error rate climbing past 11
 * percent as dark counts overtake the signal, at which point an eavesdropper
 * could hold as much information as the receiver and there is no secret left
 * to extract.
 *
 * The upper one is the repeaterless bound. It is a property of a lossy channel
 * rather than of any protocol, so it cannot be beaten by a better source, a
 * better detector, or cleverer post-processing. The only thing that beats it is
 * not using one channel, which is the repeater from two parts ago. That is why
 * this figure belongs at the end of the chapter rather than at the start.
 */

const W = 230
const H = 130
const MAX_KM = 500

/** Where the model says a one-way link stops producing a key. A constant. */
const RANGE_KM = qkdRange()

// Superscript digits, so a power of ten reads 10⁴ rather than printing a
// literal caret (chapterLayout.test.jsx fails on raw ^ in chapter text).
// `spoken` keeps the words form for the screen reader readout.
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
const sup = (n) => String(n).split('').map((c) => SUP[c] ?? c).join('')

function sci(value, spoken = false) {
  if (value === 0) return '0'
  if (value >= 0.01 && value < 10000) return value.toPrecision(3)
  const exponent = Math.floor(Math.log10(value))
  const mantissa = value / 10 ** exponent
  return spoken
    ? `${mantissa.toFixed(1)} times 10 to the ${exponent}`
    : `${mantissa.toFixed(1)} × 10${sup(exponent)}`
}

export default function NetKeyRate() {
  const [km, setKm] = useState(200)

  const here = keyRateAt(km)

  const topLog = Math.log10(SOURCE_RATE)
  const bottomLog = -3
  const xOf = (d) => (d / MAX_KM) * W
  const yOf = (r) => {
    const l = Math.log10(Math.max(r, 10 ** bottomLog))
    return H - ((l - bottomLog) / (topLog - bottomLog)) * H
  }

  // Built on every render rather than memoized: the scale helpers above are
  // rebuilt here too, so a memo would close over values it cannot depend on.
  const key = []
  const bound = []
  for (let i = 1; i <= 100; i += 1) {
    const d = (MAX_KM * i) / 100
    const point = keyRateAt(d)
    bound.push(`${xOf(d)},${yOf(point.ceiling)}`)
    if (point.rate > 10 ** bottomLog) key.push(`${xOf(d)},${yOf(point.rate)}`)
  }
  const keyCurve = key.join(' ')
  const boundCurve = bound.join(' ')

  return (
    <div className="fig12-panel fig-net-key">
      <label className="fig12-slider">
        <span>Fibre length = <b>{km} km</b></span>
        <input
          type="range"
          min={10}
          max={MAX_KM}
          step={5}
          value={km}
          onChange={(e) => setKm(Number(e.target.value))}
          aria-valuetext={`${km} kilometres`}
        />
      </label>

      <svg
        className="fig-net-key-svg"
        viewBox={`0 0 ${W + 24} ${H + 26}`}
        role="img"
        aria-label="Secret key rate against distance, under the repeaterless bound, collapsing near 320 kilometres"
      >
        <g transform="translate(16,4)">
          <polyline className="fig-net-key-line is-bound" points={boundCurve} fill="none" />
          <polyline className="fig-net-key-line is-key" points={keyCurve} fill="none" />
          <line x1={xOf(RANGE_KM)} y1={0} x2={xOf(RANGE_KM)} y2={H} className="fig12-axis is-faint" strokeDasharray="3,3" />
          <line x1={0} y1={H} x2={W} y2={H} className="fig12-axis" />
          <line x1={0} y1={0} x2={0} y2={H} className="fig12-axis" />
          {here.rate > 10 ** bottomLog && (
            <circle cx={xOf(km)} cy={yOf(here.rate)} r="3" className="fig-net-key-dot" />
          )}
        </g>
        <text className="fig12-axis-label" x={16} y={H + 20}>0 km</text>
        <text className="fig12-axis-label" x={W + 10} y={H + 20} textAnchor="end">{MAX_KM} km</text>
        <text className="fig12-axis-label" x={xOf(RANGE_KM) - 8} y={14} textAnchor="end">limit</text>
      </svg>

      <dl className="fig12-readout">
        <div>
          <dt>Error rate at {km} km</dt>
          <dd className={here.qber < QBER_LIMIT ? 'is-key' : 'is-bad'}>
            {(here.qber * 100).toFixed(2)}%
          </dd>
        </div>
        <div>
          <dt>Secret bits per second</dt>
          <dd className={here.rate > 1 ? 'is-key' : 'is-bad'}>{sci(here.rate)}</dd>
        </div>
        <div>
          <dt>Repeaterless ceiling</dt>
          <dd>{sci(here.ceiling)}</dd>
        </div>
      </dl>
      <SettledReadout text={`${km} kilometres: error rate ${(here.qber * 100).toFixed(2)} percent, ${sci(here.rate, true)} secret bits per second. ${here.qber < QBER_LIMIT ? 'A key can be extracted.' : 'No key left.'}`} />

      <p className={`fig12-verdict${here.qber < QBER_LIMIT ? ' is-on' : ' is-warn'}`}>
        {here.qber < QBER_LIMIT
          ? `At ${km} km the error rate is ${(here.qber * 100).toFixed(2)} percent, under the ${(QBER_LIMIT * 100).toFixed(0)} percent limit, so a secret key can still be extracted. The link stops working entirely at about ${RANGE_KM.toFixed(0)} km.`
          : `At ${km} km the error rate has passed ${(QBER_LIMIT * 100).toFixed(0)} percent. Every error has to be attributed to an eavesdropper, and at this point that leaves nothing to extract. The fibre still carries photons; there is simply no secrecy left in them.`}
      </p>

      <p className="fig12-note">
        The error rate is built rather than assumed: real photons land in the
        wrong detector {(OPTICAL_ERROR * 100).toFixed(0)} percent of the time
        from misalignment, which is flat with distance, and dark counts arrive
        with no photon at all and are right only half the time, which takes over
        once the signal has faded. Near the source the first term sets the
        error rate and it barely moves. Past 250 km the second term runs away.
        Note that the ceiling curve is not a limit on this apparatus. It is the
        secret key capacity of the channel itself, so no engineering gets past
        it, and the only way over it is to stop using one channel.
      </p>
    </div>
  )
}
