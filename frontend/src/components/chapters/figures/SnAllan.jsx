import { useMemo, useState } from 'react'
import {
  NOISE_KINDS, DRIFT, noiseTrace, allanCurve, allanSlope, adevWhite, adevWalk,
} from '../../../lib/toolkit/statisticsNoise.js'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { AllanPlot } from './snPlots.jsx'

/** Two decimals with a true minus sign. */
const signed = (v) => v.toFixed(2).replace('-', '−')

/**
 * Fig. - the Allan deviation.
 *
 * The Allan deviation of the same seeded traces as the spectrum figure,
 * against the averaging time τ on log axes. White noise falls as τ to the
 * −½, flicker is flat, a random walk rises as τ to the +½. Qubit drift is
 * a frequency read once a second with 2 kHz of white noise on a random walk
 * of 0.02 kHz a second: its curve falls, bottoms out near 2 to 3 minutes,
 * then rises. The dashed lines are the two pure parts.
 */

const KINDS = ['white', 'flicker', 'walk', 'drift']

export default function SnAllan() {
  const [kind, setKind] = useState('drift')
  const curve = useMemo(() => allanCurve(noiseTrace(kind, 4096, 1)), [kind])
  const isDrift = kind === 'drift'
  const best = curve.reduce((a, b) => (b.adev < a.adev ? b : a))
  const slope = allanSlope(curve, 4, 256)
  const taus = curve.map((c) => c.tau)
  const guides = isDrift
    ? [{ xs: taus, ys: taus.map((t) => adevWhite(DRIFT.white, t)) }, { xs: taus, ys: taus.map((t) => adevWalk(DRIFT.walk, t)) }]
    : []
  const name = NOISE_KINDS[kind].label

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Noise kind" value={kind} onChange={setKind} options={KINDS.map((k) => ({ value: k, label: NOISE_KINDS[k].label }))} />
      </div>
      <AllanPlot curve={curve} guides={guides} mark={isDrift ? { x: best.tau, y: best.adev } : null}
        label={isDrift
          ? `Allan deviation of qubit drift: lowest ${best.adev.toFixed(3)} kHz at ${best.tau} seconds.`
          : `Allan deviation of ${name} noise, slope ${signed(slope)}.`} />
      <p className="fig-dm-readout">
        {isDrift ? (
          <>
            <span>At τ = 1 s: <b>{curve[0].adev.toFixed(2)} kHz</b></span>
            <span>Lowest: <b>{best.adev.toFixed(3)} kHz at {best.tau} s</b></span>
          </>
        ) : (
          <>
            <span>Fitted slope, 4 to 256 s: <b>{signed(slope)}</b></span>
            <span>Ideal: <b>{NOISE_KINDS[kind].adevSlope === 0 ? '0' : NOISE_KINDS[kind].adevSlope > 0 ? '+0.5' : '−0.5'}</b></span>
          </>
        )}
      </p>
      <SettledReadout text={isDrift ? `Qubit drift: lowest Allan deviation ${best.adev.toFixed(3)} kilohertz at ${best.tau} seconds.` : `${name}: Allan slope ${signed(slope)}.`} />
    </div>
  )
}
