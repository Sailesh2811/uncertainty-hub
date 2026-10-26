/**
 * Grouped probability bars for the running_on_hardware figures and RealRunLab.
 *
 * One group per bitstring label (little-endian, as the simulator and Qiskit
 * print them), one bar per series, an optional error bar of ±1 standard error
 * on each, and an optional two-sigma band per label. Bars below zero are drawn
 * below the axis, because a mitigated estimate can be negative and hiding that
 * would hide the point.
 */
export default function RunBars({ labels, series, bands = null, max = null, height = 170, title }) {
  const W = Math.max(260, 40 + labels.length * (16 + series.length * 16))
  const H = height
  const PAD_L = 34
  const PAD_B = 24
  const PAD_T = 12
  const all = series.flatMap((s) => s.values.map((v, i) => v + (s.errors ? s.errors[i] : 0)))
  const top = max ?? Math.min(1, Math.max(0.1, Math.ceil(Math.max(...all, 0) * 10 + 0.5) / 10))
  const bottom = Math.min(0, ...series.flatMap((s) => s.values)) < -1e-9 ? -0.05 : 0
  const y = (v) => PAD_T + ((top - v) / (top - bottom)) * (H - PAD_T - PAD_B)
  const groupW = (W - PAD_L - 6) / labels.length
  const barW = Math.min(16, (groupW - 8) / series.length)
  const ticks = [0, top / 2, top]

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title}
      style={{ display: 'block', margin: '0 auto', maxWidth: Math.min(W * 1.4, 560), width: '100%' }}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={PAD_L} x2={W - 4} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeDasharray={t ? '2 3' : undefined} />
          <text x={PAD_L - 4} y={y(t) + 3} fontSize="9" textAnchor="end" fill="var(--text-muted)">{t.toFixed(2)}</text>
        </g>
      ))}
      {labels.map((label, i) => {
        const x0 = PAD_L + i * groupW + (groupW - barW * series.length) / 2
        const band = bands?.[i]
        return (
          <g key={label}>
            {band && (
              <rect x={x0 - 3} width={barW * series.length + 6} y={y(band.high)} height={Math.max(1, y(band.low) - y(band.high))}
                fill="var(--signal-soft)" stroke="var(--signal-border)" />
            )}
            {series.map((s, k) => {
              const v = s.values[i]
              const x = x0 + k * barW
              const yTop = y(Math.max(v, 0))
              const h = Math.abs(y(v) - y(0))
              const e = s.errors?.[i]
              return (
                <g key={s.name}>
                  <rect x={x + 1} width={barW - 2} y={yTop} height={Math.max(h, 0.5)}
                    fill={s.outline ? 'none' : s.color} stroke={s.color} strokeWidth={s.outline ? 1.5 : 0} />
                  {e > 0 && (
                    <g stroke="var(--text-primary)" strokeWidth="1">
                      <line x1={x + barW / 2} x2={x + barW / 2} y1={y(v + e)} y2={y(v - e)} />
                      <line x1={x + barW / 2 - 3} x2={x + barW / 2 + 3} y1={y(v + e)} y2={y(v + e)} />
                      <line x1={x + barW / 2 - 3} x2={x + barW / 2 + 3} y1={y(v - e)} y2={y(v - e)} />
                    </g>
                  )}
                </g>
              )
            })}
            <text x={PAD_L + i * groupW + groupW / 2} y={H - 8} fontSize="10" textAnchor="middle"
              fill="var(--text-secondary)" fontFamily="var(--font-mono)">{label}</text>
          </g>
        )
      })}
    </svg>
  )
}

/** The legend under a RunBars chart. */
export function RunLegend({ series }) {
  return (
    <p className="fig-dm-readout" aria-hidden="true">
      {series.map((s) => (
        <span key={s.name} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{
            display: 'inline-block', width: 10, height: 10,
            background: s.outline ? 'transparent' : s.color, border: `1.5px solid ${s.color}`,
          }} />
          {s.name}
        </span>
      ))}
    </p>
  )
}
