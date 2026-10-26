import { useCallback, useState } from 'react'
import { cx, abs, argDeg, naiveArgDeg, quadrant, fromPolar, fmt, fmtDeg } from '../../../lib/toolkit/complexNumbers.js'
import { CxAxes, CxArrow } from './CxPlaneKit.jsx'
import { useCxDrag, planeScale, snap, svgStyle, SIZE } from './cxPlaneUtils.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - length and angle, and why the angle needs atan2.
 *
 * r = √(a² + b²) is the length of the arrow. The angle θ is measured from the
 * positive real axis, counterclockwise positive. atan(b/a) alone cannot tell
 * (1, 1) from (−1, −1), because b/a is the same; atan2 looks at the signs of
 * a and b and puts the angle in the right quadrant. The readout shows both,
 * and turns them back into a and b with r cos θ and r sin θ.
 */

const R = 4

function arcPath(thetaDeg, rad) {
  const { x, y } = planeScale(R)
  const end = fromPolar(rad, thetaDeg)
  const large = Math.abs(thetaDeg) > 180 ? 1 : 0
  const sweep = thetaDeg >= 0 ? 0 : 1
  return `M ${x(rad)} ${y(0)} A ${rad * planeScale(R).u} ${rad * planeScale(R).u} 0 ${large} ${sweep} ${x(end.re)} ${y(end.im)}`
}

export default function CxAngle() {
  const [z, setZ] = useState(cx(-1, -1))
  const onPoint = useCallback((p) => setZ(cx(snap(p.re, 1), snap(p.im, 1))), [])
  const { ref, handlers } = useCxDrag(R, onPoint)
  const r = abs(z)
  const th = argDeg(z)
  const naive = naiveArgDeg(z)
  const q = quadrant(z)
  const back = fromPolar(r, th)
  const wrong = r > 0 && Math.abs(naive - th) > 1e-9

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        {[['Real part a', 're'], ['Imaginary part b', 'im']].map(([label, key]) => (
          <label key={key} className="fig-dm-slider">
            <span>{label}</span>
            <input type="range" min={-3} max={3} step="1" value={z[key]}
              onChange={(e) => setZ({ ...z, [key]: Number(e.target.value) })}
              aria-label={label} aria-valuetext={fmt(z[key], 0)} />
            <b>{fmt(z[key], 0)}</b>
          </label>
        ))}
      </div>

      <svg ref={ref} viewBox={`0 0 ${SIZE} ${SIZE}`} style={svgStyle('17rem', true)} role="img" {...handlers}
        aria-label={`The arrow to (${fmt(z.re, 0)}, ${fmt(z.im, 0)}): length ${fmt(r, 3)}, angle ${r ? fmtDeg(th) : 'undefined'}.`}>
        <CxAxes R={R} />
        {r > 0 && Math.abs(th) > 0.5 && (
          <path d={arcPath(th, Math.min(1, r))} fill="none" stroke="var(--ch-accent)" strokeWidth="1.5" />
        )}
        {r > 0 && <CxArrow R={R} to={z} dot />}
        {q > 0 && (
          <text x={planeScale(R).x(Math.sign(z.re) * 3.3)} y={planeScale(R).y(Math.sign(z.im) * 3.3)} fontSize="10"
            textAnchor="middle" fill="var(--text-muted)">Q{q}</text>
        )}
      </svg>

      <p className="fig-dm-readout">
        <span>r = √(a² + b²) = <b>{fmt(r, 3)}</b></span>
        <span>θ by atan2 = <b>{r ? fmtDeg(th) : 'undefined'}</b></span>
        <span>atan(b/a) = <b>{r ? fmtDeg(naive) : 'undefined'}</b>{wrong ? ', wrong quadrant' : ''}</span>
        <span>r cos θ, r sin θ = <b>{fmt(back.re, 3)}</b>, <b>{fmt(back.im, 3)}</b></span>
      </p>
      <SettledReadout text={`Length ${fmt(r, 3)}, angle ${r ? fmtDeg(th) : 'undefined'}${wrong ? `. atan of b over a alone gives ${fmtDeg(naive)}, which is wrong.` : '.'}`} />
    </div>
  )
}
