import { useMemo, useState } from 'react'
import { NOISE_KINDS, noiseTrace, psd, psdSlope } from '../../../lib/toolkit/statisticsNoise.js'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { TracePlot, PsdPlot } from './snPlots.jsx'

/** Two decimals with a true minus sign. */
const signed = (v) => v.toFixed(2).replace('-', '−')

/**
 * Fig. - three kinds of noise and their spectra.
 *
 * One seeded trace of 4,096 samples, one a second, for white, flicker and
 * random-walk noise. Top: the first 512 samples. Bottom: the power spectral
 * density by Welch's method on log axes, with the fitted slope dashed. White
 * is flat (slope 0), flicker falls as 1/f (slope −1), a random walk as 1/f²
 * (slope −2).
 */

const KINDS = ['white', 'flicker', 'walk']

export default function SnSpectrum() {
  const [kind, setKind] = useState('white')
  const y = useMemo(() => noiseTrace(kind, 4096, 1), [kind])
  const spectrum = useMemo(() => psd(y), [y])
  const slope = psdSlope(spectrum)
  const name = NOISE_KINDS[kind].label

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Noise kind" value={kind} onChange={setKind} options={KINDS.map((k) => ({ value: k, label: NOISE_KINDS[k].label }))} />
      </div>
      <TracePlot y={y} label={`${name} noise, the first 512 samples.`} />
      <PsdPlot spectrum={spectrum} slope={slope} label={`Spectrum of ${name} noise on log axes, fitted slope ${signed(slope)}.`} />
      <p className="fig-dm-readout">
        <span>Fitted slope: <b>{signed(slope)}</b></span>
        <span>Ideal: <b>{NOISE_KINDS[kind].psdSlope === 0 ? '0' : `−${-NOISE_KINDS[kind].psdSlope}`}</b></span>
      </p>
      <SettledReadout text={`${name} noise: spectrum slope ${signed(slope)}.`} />
    </div>
  )
}
