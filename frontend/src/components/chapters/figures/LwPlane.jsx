import { latticePoints } from '../../../lib/pqc/lattice.js'
import { svgStyle } from './deShared.js'

/**
 * A 2D lattice drawn as dots in the shared window (lwShared.js), with the
 * axes through the origin and, optionally, the two basis vectors as arrows
 * from the origin. `children(p)` draws on top, given the plane's scales.
 */
export default function LwPlane({ p, B, arrows = true, label, rem = 18, children }) {
  const pts = latticePoints(B, 14).filter((q) => p.inside(q.p))
  const id = arrows ? `lw-arrow-${B[0].join('-')}-${B[1].join('-')}` : null
  return (
    <svg viewBox={`0 0 ${p.W} ${p.H}`} style={svgStyle(rem)} role="img" aria-label={label}>
      {id && (
        <defs>
          <marker id={id} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0 L8 4 L0 8 z" fill="var(--ch-accent)" />
          </marker>
        </defs>
      )}
      <line x1={p.sx(p.win.x0)} y1={p.sy(0)} x2={p.sx(p.win.x1)} y2={p.sy(0)} stroke="var(--border)" />
      <line x1={p.sx(0)} y1={p.sy(p.win.y0)} x2={p.sx(0)} y2={p.sy(p.win.y1)} stroke="var(--border)" />
      {pts.map((q) => (
        <circle key={q.c.join(',')} cx={p.sx(q.p[0])} cy={p.sy(q.p[1])} r="1.8" fill="var(--text-muted)" />
      ))}
      {arrows && B.map((b, i) => (
        <g key={i}>
          <line x1={p.sx(0)} y1={p.sy(0)} x2={p.sx(b[0])} y2={p.sy(b[1])} stroke="var(--ch-accent)" strokeWidth="1.8" markerEnd={`url(#${id})`} />
          <text x={p.sx(b[0]) + 4} y={p.sy(b[1]) - 4} fontSize="9" fill="var(--ch-accent)">{i ? 'b₂' : 'b₁'}</text>
        </g>
      ))}
      {children && children(p)}
    </svg>
  )
}
