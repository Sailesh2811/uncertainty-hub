import { useState } from 'react'
import { coneEnergy, nearK, V_TB } from '../../../lib/materials/twoD.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - The Dirac cone up close.
 *
 * The exact tight-binding energy a distance q from K, heading towards Γ
 * and towards M, against the straight line ħvq of the cone, with v from
 * t = 2.7 eV. Near K the three agree; further out the band bends up towards
 * Γ and down towards M (trigonal warping).
 */

const W = 280
const H = 180
const QMAX = 2

export default function TdCone() {
  const [q, setQ] = useState(1)
  const s = scales({ W, H, padL: 28, padR: 8, padT: 8, padB: 26, x0: 0, x1: QMAX, y0: 0, y1: 1.3 })
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Distance q from K" value={q} min={0.25} max={2} step={0.25} onChange={setQ} aria="Distance from K in inverse nanometres" show={(v) => `${num(v, 2)} per nm`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(19)} role="img"
        aria-label={`Energy near K: the straight cone and the exact band towards gamma and towards M, compared at ${q} per nanometre.`}>
        <Axes s={s} xTicks={[0, 0.5, 1, 1.5, 2]} yTicks={[0, 0.5, 1]} xLabel="q (per nm)" yLabel="E (eV)" />
        <path d={path((x) => coneEnergy(x), 0, QMAX, s.sx, s.sy, 60)} fill="none" stroke="var(--text-secondary)" strokeDasharray="4 3" strokeWidth="1.4" />
        <path d={path((x) => nearK(x, 0), 0, QMAX, s.sx, s.sy, 60)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
        <path d={path((x) => nearK(x, Math.PI / 3), 0, QMAX, s.sx, s.sy, 60)} fill="none" stroke="var(--text-primary)" strokeWidth="1.8" />
        <line x1={s.sx(q)} y1={s.top} x2={s.sx(q)} y2={s.bottom} stroke="var(--signal)" strokeDasharray="2 2" />
        <text x={s.sx(1.5)} y={s.sy(nearK(1.5, 0)) - 6} fontSize="8" textAnchor="end" fill="var(--ch-accent, var(--accent))">towards Γ</text>
        <text x={s.sx(1.95)} y={s.sy(nearK(1.95, Math.PI / 3)) + 12} fontSize="8" textAnchor="end" fill="var(--text-primary)">towards M</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Cone ħvq: <b>{num(coneEnergy(q), 3)} eV</b></span>
        <span>Towards Γ: <b>{num(nearK(q, 0), 3)} eV</b></span>
        <span>Towards M: <b>{num(nearK(q, Math.PI / 3), 3)} eV</b></span>
        <span>v from t: <b>{num(V_TB * 1e-5, 2)} × 10⁵ m/s</b></span>
      </p>
    </div>
  )
}
