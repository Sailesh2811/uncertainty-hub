import { useState } from 'react'
import { factorDet, fmt, LABELS_2, toVec } from '../../../lib/toolkit/tensorProducts.js'
import { AmpBars, Chips } from './tensorShared.jsx'
import SettledReadout from './SettledReadout'

/**
 * Fig. - two families of two-qubit states, one that always factors and one
 * that almost never does.
 *
 * Family 01: cos θ |00⟩ + sin θ |01⟩ = |0⟩ ⊗ (cos θ, sin θ), a product for
 * every θ. Family 11: cos θ |00⟩ + sin θ |11⟩, whose factor test value is
 * cos θ sin θ = ½ sin 2θ. That is zero only at θ = 0°, 90° and 180°, so the
 * second family is a product at three points and entangled everywhere else.
 */

const W = 280
const H = 120
const PAD = 26
const sx = (d) => PAD + ((W - PAD - 10) * d) / 180
const sy = (v) => H / 2 - 80 * v

const rad = (d) => (d * Math.PI) / 180
const FAMILIES = {
  '|00⟩ and |01⟩': (t) => [Math.cos(rad(t)), Math.sin(rad(t)), 0, 0],
  '|00⟩ and |11⟩': (t) => [Math.cos(rad(t)), 0, 0, Math.sin(rad(t))],
}

export default function TensorFamily() {
  const [fam, setFam] = useState('|00⟩ and |11⟩')
  const [t, setT] = useState(30)
  const f = FAMILIES[fam]
  const amps = toVec(f(t))
  const det = factorDet(amps).re
  const curve = Array.from({ length: 61 }, (_, i) => i * 3).map((d) => `${sx(d)},${sy(factorDet(f(d)).re)}`).join(' ')
  const product = Math.abs(det) < 1e-9

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Mix" options={Object.keys(FAMILIES)} value={fam} onChange={setFam} />
        <label className="fig-dm-slider">
          <span>Angle θ</span>
          <input type="range" min="0" max="180" step="5" value={t} onChange={(e) => setT(Number(e.target.value))}
            aria-label="Angle theta" aria-valuetext={`${t} degrees`} />
          <b>{t}°</b>
        </label>
      </div>

      <AmpBars amps={amps} labels={LABELS_2} />

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: 300, display: 'block', margin: '0 auto' }}
        aria-label={`Factor test value against θ. At ${t} degrees it is ${fmt(det)}.`}>
        <line x1={PAD} y1={sy(0)} x2={W - 10} y2={sy(0)} stroke="var(--border)" />
        <line x1={PAD} y1={sy(0.5)} x2={PAD} y2={sy(-0.5)} stroke="var(--border)" />
        {[0.5, 0, -0.5].map((v) => (
          <text key={v} x={PAD - 4} y={sy(v) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{v < 0 ? '−0.5' : v}</text>
        ))}
        {[0, 90, 180].map((d) => (
          <text key={d} x={sx(d)} y={H - 2} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{d}°</text>
        ))}
        <polyline points={curve} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(t)} cy={sy(det)} r="4" fill={product ? 'var(--signal)' : 'var(--ch-accent)'} />
      </svg>

      <p className="fig-dm-readout">
        <span>α00 α11 − α01 α10: <b>{fmt(det)}</b></span>
        <span>Product state: <b>{product ? 'yes' : 'no'}</b></span>
      </p>
      <SettledReadout text={`At ${t} degrees the factor test gives ${fmt(det)}, so the state ${product ? 'is a product' : 'does not factor'}.`} />
    </div>
  )
}
