/**
 * The plotting frame the adiabatic chapter's figures share: axes, ticks and
 * labels for one x range and one y range, with the scale functions handed to
 * the children. The SVG carries its own maxWidth, because
 * `.chapter-figure svg { width: 100% }` would otherwise stretch it.
 */

const fmtTick = (t) => {
  const s = Math.abs(t) >= 100 || Number.isInteger(t) ? String(t) : String(Number(t.toFixed(2)))
  return t < 0 ? `−${s.slice(1)}` : s
}

export default function AdiaFrame({
  W = 300, H = 170, x, y, xticks = [], yticks = [], xlabel, ylabel, xlog = false, label, maxWidth = '24rem', children,
}) {
  const L = 36
  const R = 10
  const T = 12
  const B = 30
  const lx = (v) => (xlog ? Math.log10(v) : v)
  const sx = (v) => L + ((W - L - R) * (lx(v) - lx(x[0]))) / (lx(x[1]) - lx(x[0]))
  const sy = (v) => H - B - ((H - T - B) * (v - y[0])) / (y[1] - y[0])
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}
      style={{ display: 'block', width: '100%', maxWidth, margin: '0 auto' }}>
      <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="var(--border-strong)" />
      <line x1={L} y1={T} x2={L} y2={H - B} stroke="var(--border-strong)" />
      {xticks.map((t) => (
        <text key={`x${t}`} x={sx(t)} y={H - B + 12} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{fmtTick(t)}</text>
      ))}
      {yticks.map((t) => (
        <text key={`y${t}`} x={L - 4} y={sy(t) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{fmtTick(t)}</text>
      ))}
      {xlabel && <text x={(L + W - R) / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">{xlabel}</text>}
      {ylabel && <text x={L + 4} y={T + 2} fontSize="9" fill="var(--text-muted)">{ylabel}</text>}
      {children(sx, sy)}
    </svg>
  )
}

