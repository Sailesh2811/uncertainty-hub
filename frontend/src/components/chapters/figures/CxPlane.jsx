import { useCallback, useState } from 'react'
import { cx, abs, argDeg, fmt, fmtC, fmtDeg } from '../../../lib/toolkit/complexNumbers.js'
import { CxAxes, CxArrow } from './CxPlaneKit.jsx'
import { useCxDrag, planeScale, snap, svgStyle, SIZE } from './cxPlaneUtils.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the complex plane.
 *
 * Drag the point, or set a and b with the sliders. The point (a, b) is the
 * number a + bi: a is the real part, read along the horizontal axis, and b
 * the imaginary part, read up the vertical one. The readout also gives the
 * length r and the angle θ, which part 03 explains.
 */

const R = 4

export default function CxPlane() {
  const [z, setZ] = useState(cx(3, 2))
  const onPoint = useCallback((p) => setZ(cx(snap(p.re, 0.5), snap(p.im, 0.5))), [])
  const { ref, handlers } = useCxDrag(R, onPoint)
  const { x, y } = planeScale(R)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Real part a</span>
          <input type="range" min={-R} max={R} step="0.5" value={z.re} onChange={(e) => setZ(cx(Number(e.target.value), z.im))}
            aria-label="Real part a" aria-valuetext={fmt(z.re, 1)} />
          <b>{fmt(z.re, 1)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>Imaginary part b</span>
          <input type="range" min={-R} max={R} step="0.5" value={z.im} onChange={(e) => setZ(cx(z.re, Number(e.target.value)))}
            aria-label="Imaginary part b" aria-valuetext={fmt(z.im, 1)} />
          <b>{fmt(z.im, 1)}</b>
        </label>
      </div>

      <svg ref={ref} viewBox={`0 0 ${SIZE} ${SIZE}`} style={svgStyle('17rem', true)} role="img" {...handlers}
        aria-label={`The point ${fmtC(z, 1)} on the complex plane, ${fmt(z.re, 1)} along the real axis and ${fmt(z.im, 1)} up the imaginary axis.`}>
        <CxAxes R={R} />
        <line x1={x(z.re)} y1={y(0)} x2={x(z.re)} y2={y(z.im)} stroke="var(--text-muted)" strokeDasharray="2 3" />
        <line x1={x(0)} y1={y(z.im)} x2={x(z.re)} y2={y(z.im)} stroke="var(--text-muted)" strokeDasharray="2 3" />
        <text x={x(z.re)} y={y(0) + (z.im >= 0 ? 12 : -5)} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">a</text>
        <text x={x(0) + (z.re >= 0 ? -6 : 6)} y={y(z.im) + 3} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">b</text>
        <CxArrow R={R} to={z} dot />
        <text x={x(z.re) + 7} y={y(z.im) - 7} fontSize="10" fill="var(--ch-accent-text)" fontFamily="var(--font-mono)">{fmtC(z, 1)}</text>
      </svg>

      <p className="fig-dm-readout">
        <span>z = <b>{fmtC(z, 1)}</b></span>
        <span>Point (<b>{fmt(z.re, 1)}</b>, <b>{fmt(z.im, 1)}</b>)</span>
        <span>r = |z| = <b>{fmt(abs(z), 3)}</b></span>
        <span>θ = <b>{abs(z) === 0 ? 'undefined' : fmtDeg(argDeg(z))}</b></span>
      </p>
      <SettledReadout text={`z is ${fmtC(z, 1)}, length ${fmt(abs(z), 3)}.`} />
    </div>
  )
}
