/**
 * Photon-number bars for the States of Light figures and lab: p(n) for
 * n = 0 … nShow, with an optional second distribution drawn as outlines on
 * top (to compare two states with the same mean).
 */
export default function SlBars({ dist, compare = null, nShow = 15, label, maxRem = 24, accent = 'var(--ch-accent)' }) {
  const W = 300
  const H = 130
  const L = 26
  const B = 22
  const bw = (W - L - 8) / (nShow + 1)
  const shown = dist.slice(0, nShow + 1)
  const cmp = compare ? compare.slice(0, nShow + 1) : []
  const top = Math.max(0.2, ...shown, ...cmp) * 1.1
  const sy = (p) => H - B - ((H - B - 10) * p) / top
  const ticks = nShow <= 10 ? [0, 2, 4, 6, 8, 10].filter((k) => k <= nShow) : [0, 5, 10, 15, 20, 25, 30].filter((k) => k <= nShow)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: `${maxRem}rem`, display: 'block', margin: '0 auto', width: '100%' }} role="img" aria-label={label}>
      <line x1={L} y1={H - B} x2={W - 8} y2={H - B} stroke="var(--border-strong)" />
      <line x1={L} y1={10} x2={L} y2={H - B} stroke="var(--border-strong)" />
      <text x={L - 4} y={H - B + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">0</text>
      <text x={L - 4} y={sy(top / 1.1) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{(top / 1.1).toFixed(2)}</text>
      {shown.map((p, k) => (
        <rect key={k} x={L + k * bw + 1} y={sy(p)} width={Math.max(1, bw - 2)} height={H - B - sy(p)} fill={accent} opacity="0.85" />
      ))}
      {cmp.map((p, k) => (
        <rect key={`c${k}`} x={L + k * bw + 1} y={sy(p)} width={Math.max(1, bw - 2)} height={H - B - sy(p)} fill="none" stroke="var(--signal)" strokeWidth="1.4" />
      ))}
      {ticks.map((k) => (
        <text key={k} x={L + k * bw + bw / 2} y={H - B + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{k}</text>
      ))}
      <text x={W - 8} y={H - 2} fontSize="8" textAnchor="end" fill="var(--text-secondary)">photon number n</text>
      <text x={L + 4} y={16} fontSize="8" fill="var(--text-secondary)">p(n)</text>
    </svg>
  )
}
