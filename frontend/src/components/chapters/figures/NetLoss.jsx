import { useState } from 'react'
import {
  CHANNEL_OPTIONS,
  linkRates,
  darkCountWall,
  secondsPerPhoton,
  transmission,
  SOURCE_RATE,
  DARK_RATE,
} from './quantumNetworking.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - what a fibre does to a single photon, over distance.
 *
 * The whole chapter turns on this figure, so it is built to be moved rather
 * than read. Drag out to a thousand kilometres and the readout says one photon
 * every three hundred years, from a source firing ten billion times a second.
 * Then switch to the best fibre ever drawn and watch the answer barely change,
 * which is the point: the problem is in the exponent, and a better constant
 * does not touch an exponent.
 *
 * The dark count line is the second half of the story. Below it the detector
 * was going to click anyway, so arriving photons stop being distinguishable
 * from noise. The crossing is computed in closed form and lands at 400 km for
 * telecom fibre, which is where the repeaterless experimental records sit.
 */

const W = 230
const H = 130
const MAX_KM = 1200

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

/** A wait, in whatever unit stops it being unreadable. */
function wait(seconds) {
  if (seconds < 1e-6) return `${sci(seconds * 1e9)} ns`
  if (seconds < 1) return `${sci(seconds * 1e3)} ms`
  if (seconds < 3600) return `${seconds.toPrecision(3)} s`
  if (seconds < 86400) return `${(seconds / 3600).toPrecision(3)} hours`
  const years = seconds / 3.156e7
  if (years < 1) return `${(seconds / 86400).toPrecision(3)} days`
  return `${sci(years)} years`
}

export default function NetLoss() {
  const [channelId, setChannelId] = useState('telecom')
  const [km, setKm] = useState(200)

  const channel = CHANNEL_OPTIONS.find((c) => c.id === channelId)
  const rates = linkRates(km, channel.db)
  const wall = darkCountWall(channel.db)

  // A log scale on the rate axis, from the source rate down to well below the
  // dark floor, so the crossing is visible rather than crushed into the axis.
  const topLog = Math.log10(SOURCE_RATE)
  const bottomLog = -6
  const xOf = (d) => (d / MAX_KM) * W
  const yOf = (r) => {
    const l = Math.log10(Math.max(r, 10 ** bottomLog))
    return H - ((l - bottomLog) / (topLog - bottomLog)) * H
  }

  // Sixty points, rebuilt on every render on purpose: memoizing it would have
  // to close over the two scale helpers, which are themselves rebuilt here.
  const curvePoints = []
  for (let i = 0; i <= 60; i += 1) {
    const d = (MAX_KM * i) / 60
    curvePoints.push(`${xOf(d)},${yOf(SOURCE_RATE * transmission(d, channel.db))}`)
  }
  const curve = curvePoints.join(' ')

  return (
    <div className="fig12-panel fig-net-loss">
      <div className="fig12-chips">
        {CHANNEL_OPTIONS.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`fig12-chip${c.id === channelId ? ' is-active' : ''}`}
            onClick={() => setChannelId(c.id)}
          >
            {c.label} <em>{c.db} dB/km</em>
          </button>
        ))}
      </div>

      <label className="fig12-slider">
        <span>Fibre length = <b>{km} km</b></span>
        <input
          type="range"
          min={10}
          max={MAX_KM}
          step={10}
          value={km}
          onChange={(e) => setKm(Number(e.target.value))}
          aria-valuetext={`${km} kilometres`}
        />
      </label>

      <svg
        className="fig-net-loss-svg"
        viewBox={`0 0 ${W + 24} ${H + 26}`}
        role="img"
        aria-label="Photon arrival rate falling exponentially with fibre length, crossing the detector dark count rate"
      >
        <g transform="translate(16,4)">
          <line x1={0} y1={yOf(DARK_RATE)} x2={W} y2={yOf(DARK_RATE)} className="fig12-axis is-faint" strokeDasharray="3,3" />
          <polyline className="fig-net-loss-line" points={curve} fill="none" />
          <line x1={0} y1={H} x2={W} y2={H} className="fig12-axis" />
          <line x1={0} y1={0} x2={0} y2={H} className="fig12-axis" />
          <line
            className="fig-net-loss-mark"
            x1={xOf(km)}
            y1={0}
            x2={xOf(km)}
            y2={H}
          />
          <circle cx={xOf(km)} cy={yOf(rates.signal)} r="3" className="fig-net-loss-dot" />
        </g>
        <text className="fig12-axis-label" x={16} y={H + 20}>0 km</text>
        <text className="fig12-axis-label" x={W + 10} y={H + 20} textAnchor="end">{MAX_KM} km</text>
        <text className="fig12-axis-label" x={20} y={yOf(DARK_RATE) - 2}>dark counts</text>
      </svg>

      <dl className="fig12-readout">
        <div>
          <dt>Fraction that survives</dt>
          <dd className={rates.usable ? 'is-key' : 'is-bad'}>{sci(rates.eta)}</dd>
        </div>
        <div>
          <dt>Photons arriving per second</dt>
          <dd className={rates.usable ? 'is-key' : 'is-bad'}>{sci(rates.signal)}</dd>
        </div>
        <div>
          <dt>Wait for one photon</dt>
          <dd>{wait(secondsPerPhoton(km, channel.db))}</dd>
        </div>
      </dl>
      <SettledReadout
        text={`At ${km} km: fraction surviving ${sci(rates.eta)}, ${sci(rates.signal)} photons per second, one photon every ${wait(secondsPerPhoton(km, channel.db))}. ${rates.usable ? 'Above' : 'Below'} the dark count rate.`}
      />

      <p className={`fig12-verdict${rates.usable ? ' is-on' : ' is-warn'}`}>
        {rates.usable
          ? `At ${km} km the signal is still above the detector's own dark count rate of ${DARK_RATE} per second, so an arriving click is more likely to be a photon than noise. That stops being true past ${wall.toFixed(0)} km on this fibre.`
          : `At ${km} km the signal has fallen below the dark count rate. Most clicks are now the detector talking to itself, and running the experiment for longer does not help, because the noise accumulates at the same rate as the signal.`}
      </p>

      <p className="fig12-note">
        <b>{channel.note}</b> Compare the three fibres at 1000 km. The best
        fibre ever made and the ordinary one differ by a factor of about a
        million in arrival rate, and both answers are still hopeless, because
        the difference between them is a constant and the thing beating them is
        an exponent. A classical link solves exactly this problem with an
        amplifier every 80 km or so, which turns a fading pulse into a strong
        copy of it. Amplifying is copying, and no-cloning forbids it, so that
        repair is not available here.
      </p>
    </div>
  )
}
