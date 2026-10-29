/**
 * Fig. - Newton's law on a small piece of string.
 *
 * A curved piece between x and x + Δx. The tension T pulls along the string
 * at each end. The ends have different slopes, so the two vertical pulls,
 * T times each slope, do not cancel; what is left accelerates the piece's
 * mass μΔx. Static on purpose: the derivation is the content.
 */

const W = 300
const H = 170
const svgStyle = { maxWidth: '22rem', display: 'block', margin: '0 auto', width: '100%' }

// The piece is part of a parabola that opens upward (in screen space it sags
// down toward the middle), so the net pull is toward the curve's inside.
const y = (x) => 70 + 0.0035 * (x - 150) ** 2
const slope = (x) => 0.007 * (x - 150)
const XS = Array.from({ length: 33 }, (_, i) => 60 + i * 5.625)
const XA = 95
const XB = 205

function tensionEnd(x, dir) {
  const s = slope(x)
  const len = 52
  const n = Math.sqrt(1 + s * s)
  return { x2: x + (dir * len) / n, y2: y(x) + (dir * len * s) / n }
}

const line = (xs) => xs.map((x, i) => `${i ? 'L' : 'M'} ${x.toFixed(1)} ${y(x).toFixed(1)}`).join(' ')

export default function WeStringElement() {
  const a = tensionEnd(XA, -1)
  const b = tensionEnd(XB, 1)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle} role="img"
      aria-label="A curved piece of string between x and x plus delta x. Tension T pulls along the string at each end, at different angles, so a net vertical force remains.">
      <defs>
        <marker id="we-el-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--ch-accent)" />
        </marker>
      </defs>
      <path d={line(XS)} fill="none" stroke="var(--border-strong)" strokeWidth="1.5" />
      <path d={line(XS.filter((x) => x >= XA && x <= XB))} fill="none" stroke="var(--text-primary)" strokeWidth="3" />
      <line x1={XA} y1={y(XA)} x2={a.x2} y2={a.y2} stroke="var(--ch-accent)" strokeWidth="2" markerEnd="url(#we-el-arrow)" />
      <line x1={XB} y1={y(XB)} x2={b.x2} y2={b.y2} stroke="var(--ch-accent)" strokeWidth="2" markerEnd="url(#we-el-arrow)" />
      <text x={a.x2 - 4} y={a.y2 + 12} fontSize="10" textAnchor="end" fill="var(--ch-accent-text)">T</text>
      <text x={b.x2 + 4} y={b.y2 + 12} fontSize="10" fill="var(--ch-accent-text)">T</text>
      <text x={150} y={y(150) - 8} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">mass μΔx</text>
      <text x={150} y={130} fontSize="9" textAnchor="middle" fill="var(--text-muted)">vertical pull at each end: T × slope</text>
      <line x1={XA} y1={140} x2={XA} y2={150} stroke="var(--text-muted)" />
      <line x1={XB} y1={140} x2={XB} y2={150} stroke="var(--text-muted)" />
      <line x1={XA} y1={145} x2={XB} y2={145} stroke="var(--text-muted)" strokeDasharray="2 2" />
      <text x={XA} y={162} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">x</text>
      <text x={XB} y={162} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">x + Δx</text>
    </svg>
  )
}
