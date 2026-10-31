import { useMemo } from 'react'
import { angleKernel, zzKernel } from '../../../lib/ml/quantumKernels.js'
import { svgStyle } from './deShared.js'
import { gridPoints } from './kqShared.js'

/**
 * Fig. - what each feature map makes "similar".
 *
 * Two maps of k(x₀, y) over the input square [0, 2π]², for one fixed point
 * x₀ = (π/2, π), marked with a ring. Left: the angle map, a smooth bump that
 * is a product of two cosines. Right: the ZZ map, whose entangling block
 * mixes the two coordinates and draws a pattern no product of one-input
 * terms could.
 */

const G = 22
const SIDE = 120
const X0 = [Math.PI / 2, Math.PI]

function Map({ fn, x0, title, offset }) {
  const cell = SIDE / G
  const cells = useMemo(() => gridPoints(G).map((p) => ({ ...p, v: fn(x0, p.x) })), [fn, x0])
  return (
    <g transform={`translate(${offset} 18)`}>
      <text x={SIDE / 2} y={-6} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{title}</text>
      <rect width={SIDE} height={SIDE} fill="var(--surface-soft)" stroke="var(--border-strong)" />
      {cells.map((c) => (
        <rect key={`${c.i}-${c.j}`} x={c.j * cell} y={c.i * cell} width={cell + 0.3} height={cell + 0.3}
          fill="var(--ch-accent)" fillOpacity={Math.min(1, c.v).toFixed(3)} />
      ))}
      <circle cx={(x0[0] / (2 * Math.PI)) * SIDE} cy={SIDE - (x0[1] / (2 * Math.PI)) * SIDE} r="4" fill="none" stroke="var(--text-primary)" strokeWidth="1.5" />
      <text x={0} y={SIDE + 11} fontSize="8" fill="var(--text-muted)">0</text>
      <text x={SIDE} y={SIDE + 11} fontSize="8" textAnchor="end" fill="var(--text-muted)">2π</text>
    </g>
  )
}

const zz = (a, b) => zzKernel(a, b)

export default function KqMaps() {
  return (
    <div className="fig-dm-panel">
      <svg viewBox="0 0 300 160" style={svgStyle(24)} role="img"
        aria-label="Two kernel maps around the point x0 = (π/2, π). The angle map is one smooth bump. The ZZ map is a striped pattern that couples the two inputs.">
        <Map fn={angleKernel} x0={X0} title="Angle map" offset={20} />
        <Map fn={zz} x0={X0} title="ZZ map" offset={160} />
      </svg>
      <p className="fig-dm-readout">
        <span>Dark: k near 1, similar to x₀. Light: k near 0.</span>
      </p>
    </div>
  )
}
