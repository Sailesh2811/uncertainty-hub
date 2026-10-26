import { useState } from 'react'
import { factorDet, factorise, normalise, fmt, LABELS_2, FACTOR_TOL } from '../../../lib/toolkit/tensorProducts.js'
import { AmpBars, Chips } from './tensorShared.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the factor test on four amplitudes you set.
 *
 * Set α00, α01, α10, α11 (real, normalised for you). The readout gives
 * α00 α11 − α01 α10. When it is zero, within 0.001, the figure splits the
 * state into its two factors by the method of the proof: the nonzero row
 * (α_x0, α_x1) is the second qubit, and the multiples of it are the first.
 */

const PRESETS = {
  'Bell Φ+': [Math.SQRT1_2, 0, 0, Math.SQRT1_2],
  '|+⟩|+⟩': [0.5, 0.5, 0.5, 0.5],
  '0.36, 0.48, 0.48, 0.64': [0.36, 0.48, 0.48, 0.64],
  '½, ½, ½, −½': [0.5, 0.5, 0.5, -0.5],
}

export default function TensorFactor() {
  const [raw, setRaw] = useState(PRESETS['0.36, 0.48, 0.48, 0.64'])
  const [preset, setPreset] = useState('0.36, 0.48, 0.48, 0.64')
  const amps = normalise(raw)
  const det = factorDet(amps)
  const split = factorise(amps)
  const pick = (k) => { setPreset(k); setRaw(PRESETS[k]) }
  const set = (i, v) => { setPreset(null); setRaw((r) => r.map((x, j) => (j === i ? v : x))) }
  const zero = raw.every((x) => x === 0)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Preset" options={Object.keys(PRESETS)} value={preset} onChange={pick} />
        {LABELS_2.map((l, i) => (
          <label key={l} className="fig-dm-slider">
            <span>α{l}</span>
            <input type="range" min="-1" max="1" step="0.01" value={raw[i]} onChange={(e) => set(i, Number(e.target.value))}
              aria-label={`Amplitude of ${l}`} aria-valuetext={raw[i].toFixed(2)} />
            <b>{fmt(raw[i], 2)}</b>
          </label>
        ))}
      </div>

      <AmpBars amps={amps} labels={LABELS_2} title="Normalised amplitudes" />

      <p className="fig-dm-readout">
        <span>α00 α11 − α01 α10: <b>{zero ? '·' : fmt(det)}</b></span>
        <span>Verdict: <b>{zero ? 'set a nonzero amplitude' : split ? 'factors' : 'does not factor'}</b></span>
        {split && !zero && (
          <span>Factors: <b>({fmt(split.first[0])}, {fmt(split.first[1])}) ⊗ ({fmt(split.second[0])}, {fmt(split.second[1])})</b></span>
        )}
      </p>
      <p className="fig-dm-note">A value within {FACTOR_TOL} of zero counts as zero.</p>
      <SettledReadout text={zero ? 'All amplitudes are zero.' : `The factor test gives ${fmt(det)}. The state ${split ? 'factors' : 'does not factor'}.`} />
    </div>
  )
}
