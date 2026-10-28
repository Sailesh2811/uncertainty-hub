/**
 * The shared RB plot: per-sequence survivals (faint), their means (dots) and
 * the fitted curve A p^m + B. `runs` is a list of { result, color, label }
 * from simulateRB. Used by the RB and interleaved figures and by the lab.
 */

const W = 300
const H = 170
const PAD = 34

export default function BenchRbPlot({ runs, label, showEach = true }) {
  const mMax = Math.max(...runs.flatMap((r) => r.result.points.map((p) => p.m)))
  const sx = (m) => PAD + (W - 2 * PAD) * (m / mMax)
  const sy = (y) => H - PAD - (H - 2 * PAD) * ((y - 0.3) / 0.7)
  const ticks = [0, Math.round(mMax / 2), mMax]

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img" aria-label={label}
      style={{ maxWidth: 380, display: 'block', margin: '0 auto' }}>
      <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
      <line x1={PAD} y1={PAD - 8} x2={PAD} y2={H - PAD} stroke="var(--border)" />
      <line x1={PAD} y1={sy(0.5)} x2={W - PAD} y2={sy(0.5)} stroke="var(--border-strong)" strokeDasharray="4 3" />
      {ticks.map((m) => (
        <text key={m} x={sx(m)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{m}</text>
      ))}
      {[0.5, 0.75, 1].map((y) => (
        <text key={y} x={PAD - 4} y={sy(y) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{y}</text>
      ))}
      <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">sequence length m</text>
      <text x={10} y={PAD - 12} fontSize="10" fill="var(--text-secondary)">survival</text>
      {runs.map(({ result, color, name }, k) => {
        const { fit, points } = result
        const pts = []
        for (let i = 0; i <= 60; i++) {
          const m = (mMax * i) / 60
          pts.push(`${sx(m).toFixed(1)},${sy(fit.A * fit.p ** m + fit.B).toFixed(1)}`)
        }
        return (
          <g key={name || k}>
            {showEach && points.flatMap((p) => p.each.map((y, j) => (
              <circle key={`${p.m}-${j}`} cx={sx(p.m)} cy={sy(Math.max(0.3, y))} r="1.2" fill={color} fillOpacity="0.18" />
            )))}
            <path d={`M${pts.join('L')}`} fill="none" stroke={color} strokeWidth="1.8" />
            {points.map((p) => <circle key={p.m} cx={sx(p.m)} cy={sy(p.survival)} r="3" fill={color} />)}
            {name && <text x={W - PAD} y={PAD - 10 + 11 * k} fontSize="9" textAnchor="end" fill={color}>{name}</text>}
          </g>
        )
      })}
    </svg>
  )
}
