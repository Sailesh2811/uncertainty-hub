import { useCallback, useState } from 'react'
import { cx, conj, mul, abs, abs2, argDeg, fmt, fmtC, fmtDeg } from '../../../lib/toolkit/complexNumbers.js'
import { CxAxes, CxArrow } from './CxPlaneKit.jsx'
import { useCxDrag, planeScale, snap, svgStyle, SIZE } from './cxPlaneUtils.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the conjugate is a reflection.
 *
 * z̄ = a − bi is z mirrored in the real axis: same length, opposite angle.
 * Multiplying z by z̄ adds the two angles, θ + (−θ) = 0, and multiplies the
 * lengths, r × r, so z z̄ lands on the positive real axis at |z|².
 */

const R = 4

export default function CxConjugate() {
  const [z, setZ] = useState(cx(3, 2))
  const onPoint = useCallback((p) => setZ(cx(snap(p.re, 0.5), snap(p.im, 0.5))), [])
  const { ref, handlers } = useCxDrag(R, onPoint)
  const zb = conj(z)
  const prod = mul(z, zb)
  const { x, y } = planeScale(R)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        {[['Real part a', 're'], ['Imaginary part b', 'im']].map(([label, key]) => (
          <label key={key} className="fig-dm-slider">
            <span>{label}</span>
            <input type="range" min={-3} max={3} step="0.5" value={z[key]}
              onChange={(e) => setZ({ ...z, [key]: Number(e.target.value) })}
              aria-label={label} aria-valuetext={fmt(z[key], 1)} />
            <b>{fmt(z[key], 1)}</b>
          </label>
        ))}
      </div>

      <svg ref={ref} viewBox={`0 0 ${SIZE} ${SIZE}`} style={svgStyle('17rem', true)} role="img" {...handlers}
        aria-label={`z is ${fmtC(z, 1)} and its conjugate ${fmtC(zb, 1)} is its mirror image in the real axis.`}>
        <CxAxes R={R} />
        <line x1={x(z.re)} y1={y(z.im)} x2={x(zb.re)} y2={y(zb.im)} stroke="var(--text-muted)" strokeDasharray="2 3" />
        <CxArrow R={R} to={z} dot label="z" />
        <CxArrow R={R} to={zb} color="var(--text-secondary)" dashed dot label="z̄" />
      </svg>

      <p className="fig-dm-readout">
        <span>z = <b>{fmtC(z, 1)}</b></span>
        <span>z̄ = <b>{fmtC(zb, 1)}</b></span>
        <span>angles <b>{abs(z) ? fmtDeg(argDeg(z)) : 'undefined'}</b> and <b>{abs(z) ? fmtDeg(argDeg(zb)) : 'undefined'}</b></span>
        <span>z z̄ = <b>{fmtC(prod, 2)}</b> = |z|² = <b>{fmt(abs2(z), 2)}</b></span>
      </p>
      <SettledReadout text={`z is ${fmtC(z, 1)}, conjugate ${fmtC(zb, 1)}, z times its conjugate is ${fmt(abs2(z), 2)}.`} />
    </div>
  )
}
