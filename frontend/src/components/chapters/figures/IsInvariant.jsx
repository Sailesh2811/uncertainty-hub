import { useMemo, useState } from 'react'
import { ovKeygen, oilInvariance } from '../../../lib/pqc/isogenyMultivariate.js'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - the structure Kipnis and Shamir used against balanced oil and
 * vinegar. O is the 2-dimensional oil space hidden in the public key. Build
 * the symmetric matrices S₁ and S₂ of the two public forms and apply
 * S₁⁻¹S₂ to a basis of O. The bar counts the dimension of O together with
 * its image: 2 means O maps into itself (balanced, v = o = 2), 4 means it
 * spills out (unbalanced, v = 4).
 */

const W = 300

export default function IsInvariant() {
  const [shape, setShape] = useState('balanced')
  const [seed, setSeed] = useState(1)
  const v = shape === 'balanced' ? 2 : 4
  const res = useMemo(() => oilInvariance(ovKeygen({ q: 31, v, o: 2, seed })), [v, seed])
  const n = v + 2

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Key shape" value={shape} onChange={setShape}
          options={[{ value: 'balanced', label: 'Balanced, v = o = 2' }, { value: 'unbalanced', label: 'Unbalanced, v = 4, o = 2' }]} />
        <OsSlider label="Key seed" value={seed} min={1} max={6} step={1} onChange={setSeed} aria="Key seed" />
      </div>
      <svg viewBox={`0 0 ${W} 80`} style={svgStyle(20)} role="img"
        aria-label={`${n} variables. O and its image span ${res.spanRank} dimensions, so O is ${res.invariant ? '' : 'not '}invariant.`}>
        <text x="10" y="14" fontSize="9" fill="var(--text-secondary)">Dimension of O plus its image under S₁⁻¹S₂, out of {n}</text>
        {Array.from({ length: n }, (_, i) => (
          <rect key={i} x={10 + i * 46} y="26" width="42" height="28" rx="3"
            fill={i < 2 ? 'var(--ch-accent)' : i < res.spanRank ? 'var(--signal)' : 'var(--surface-soft)'}
            fillOpacity={i < res.spanRank ? 0.35 : 1} stroke="var(--border-strong)" strokeWidth="0.8" />
        ))}
        <text x="10" y="70" fontSize="8" fill="var(--text-muted)">accent: O itself (2 dimensions); signal: new directions from the image</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Span of O and its image <b>{res.spanRank}</b></span>
        <span>O invariant <b>{res.invariant ? 'yes' : 'no'}</b></span>
        <span>Public forms vanish on O <b>{res.vanishes ? 'yes' : 'no'}</b></span>
      </p>
      <SettledReadout text={`${shape}, seed ${seed}: span ${res.spanRank}, ${res.invariant ? 'invariant' : 'not invariant'}.`} />
    </div>
  )
}
