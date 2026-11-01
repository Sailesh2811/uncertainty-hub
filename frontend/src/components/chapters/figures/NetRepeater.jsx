import { useMemo, useState } from 'react'
import { repeaterLadder, SWAP_OPTIONS, FIBRE_C } from './quantumNetworking.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - cutting the link into segments, and the optimum that appears.
 *
 * With a deterministic swap the answer is boring and encouraging: more
 * segments is always better, and a link that would have taken three hundred
 * years produces pairs every second. Switch to a linear optics Bell
 * measurement, which succeeds half the time at best, and the table grows a
 * maximum. Every extra segment shortens the exponent in the transmission and
 * multiplies in another factor of one half, and past the crossing point the
 * second term wins.
 *
 * That optimum is the reason a repeater is an engineering problem rather than
 * a solved one, and it is computed rather than asserted: the highlighted row
 * is whichever the arithmetic picks.
 */

// Superscript digits, so a power of ten reads 10⁻²⁰ rather than printing a
// literal caret (chapterLayout.test.jsx fails on raw ^ in chapter text).
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
const sup = (n) => String(n).split('').map((c) => SUP[c] ?? c).join('')

function sci(value) {
  if (value === 0) return '0'
  if (value >= 0.01 && value < 10000) return value.toPrecision(3)
  const exponent = Math.floor(Math.log10(value))
  const mantissa = value / 10 ** exponent
  return `${mantissa.toFixed(1)} × 10${sup(exponent)}`
}

function interval(rate) {
  if (rate <= 0) return 'never'
  const seconds = 1 / rate
  if (seconds < 1e-3) return `${sci(rate)} per second`
  if (seconds < 120) return `one every ${seconds.toPrecision(3)} s`
  if (seconds < 86400) return `one every ${(seconds / 3600).toPrecision(3)} hours`
  const years = seconds / 3.156e7
  if (years < 1) return `one every ${(seconds / 86400).toPrecision(3)} days`
  return `one every ${sci(years)} years`
}

export default function NetRepeater() {
  const [km, setKm] = useState(1000)
  const [swapId, setSwapId] = useState('linear')

  const swap = SWAP_OPTIONS.find((s) => s.id === swapId)
  const { rows, best } = useMemo(
    () => repeaterLadder(km, { swapP: swap.p }),
    [km, swap.p],
  )
  const direct = rows[0]
  const gain = direct.rate > 0 ? best.rate / direct.rate : Infinity

  return (
    <div className="fig12-panel fig-net-repeater">
      <div className="fig12-chips">
        {SWAP_OPTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`fig12-chip${s.id === swapId ? ' is-active' : ''}`}
            onClick={() => setSwapId(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <label className="fig12-slider">
        <span>End to end distance = <b>{km} km</b></span>
        <input
          type="range"
          min={100}
          max={2000}
          step={50}
          value={km}
          onChange={(e) => setKm(Number(e.target.value))}
          aria-valuetext={`${km} kilometres`}
        />
      </label>

      <table className="fig12-table fig-net-repeater-table">
        <thead>
          <tr>
            <th>Segments</th>
            <th>Each</th>
            <th>Survives</th>
            <th>Pairs per second</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.segments} className={row.segments === best.segments ? 'is-current' : ''}>
              <th scope="row">{row.segments}</th>
              <td>{row.segmentKm.toFixed(0)} km</td>
              <td>{sci(row.pSegment)}</td>
              <td className={row.rate >= 1 ? 'is-key' : ''}>{sci(row.rate)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="fig12-readout">
        <div>
          <dt>One link, end to end</dt>
          <dd className="is-bad">{interval(direct.rate)}</dd>
        </div>
        <div>
          <dt>Best chain, {best.segments} segments</dt>
          <dd className="is-key">{interval(best.rate)}</dd>
        </div>
        <div>
          <dt>Improvement</dt>
          <dd>{sci(gain)} times</dd>
        </div>
      </dl>
      <SettledReadout
        text={`At ${km} km: one link gives ${interval(direct.rate)}. Best chain is ${best.segments} segments, ${interval(best.rate)}, ${sci(gain)} times better.`}
      />

      <p className={`fig12-verdict${swap.p === 1 ? ' is-on' : ' is-warn'}`}>
        {swap.p === 1
          ? `With a swap that always works, more segments is always better and the table has no maximum. This is the encouraging version of the story, and no hardware built today delivers it.`
          : `The best row is ${best.segments} segments, and the table falls off on both sides of it. Fewer segments leaves too much fibre in each one; more segments means more swaps, each of which succeeds only ${(swap.p * 100).toFixed(0)} percent of the time, and ${best.segments - 1} of them have to succeed in a row.`}
      </p>

      <p className="fig12-note">
        <b>{swap.note}</b> The rate is the transmission of one segment, divided
        by the time a classical heralding signal needs to cross that segment at{' '}
        {(FIBRE_C / 1e8).toFixed(1)} × 10⁸ metres per second, divided again by
        the harmonic number of the segment count, which is the price of waiting
        for the slowest segment to succeed. That last term is why the scaling is
        polynomial in distance rather than exponential, and the whole reason a
        repeater helps. Note what the rate is limited by even in the best case:
        not the physics of the fibre, but how long a classical message takes to
        say whether the attempt worked.
      </p>
    </div>
  )
}
