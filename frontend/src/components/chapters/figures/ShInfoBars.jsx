import { bits } from './shShared.js'

/**
 * The information diagram of two variables, drawn as one bar instead of two
 * circles so that lengths are exact. The bar is H(X, Y) long and splits into
 * H(X | Y), I(X:Y) and H(Y | X). H(X) is the bracket above its first two
 * pieces, H(Y) the bracket below its last two. Shared by Figs. ShChain and
 * ShVenn and the lab. `summary` is infoSummary() from lib/info/shannon.js.
 */

const W = 300
const H = 96
const L = 20
const R = 280
const MAX = 2

export default function ShInfoBars({ summary }) {
  const { hxGivenY, mutual, hyGivenX, hx, hy, hxy } = summary
  const sx = (v) => L + ((R - L) * v) / MAX
  const a = sx(0)
  const b = sx(Math.max(0, hxGivenY))
  const c = sx(Math.max(0, hxGivenY) + Math.max(0, mutual))
  const d = sx(hxy)
  const y = 40
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '22rem', display: 'block', margin: '0 auto', width: '100%' }} role="img"
      aria-label={`H(X|Y) ${bits(hxGivenY)}, I(X:Y) ${bits(mutual)}, H(Y|X) ${bits(hyGivenX)}; H(X,Y) ${bits(hxy)} bits.`}>
      <rect x={a} y={y} width={b - a} height="16" fill="var(--ch-accent)" opacity="0.35" />
      <rect x={b} y={y} width={c - b} height="16" fill="var(--signal)" opacity="0.8" />
      <rect x={c} y={y} width={d - c} height="16" fill="var(--ch-accent)" opacity="0.6" />
      <rect x={L} y={y} width={R - L} height="16" fill="none" stroke="var(--border)" strokeDasharray="2 3" />
      <path d={`M${a} ${y - 4} V${y - 10} H${c} V${y - 4}`} fill="none" stroke="var(--text-secondary)" />
      <text x={(a + c) / 2} y={y - 14} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">H(X) = {bits(hx)}</text>
      <path d={`M${b} ${y + 20} V${y + 26} H${d} V${y + 20}`} fill="none" stroke="var(--text-secondary)" />
      <text x={(b + d) / 2} y={y + 37} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">H(Y) = {bits(hy)}</text>
      {[0, 1, 2].map((t) => (
        <text key={t} x={sx(t)} y={H - 4} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t} bit{t === 1 ? '' : 's'}</text>
      ))}
    </svg>
  )
}
