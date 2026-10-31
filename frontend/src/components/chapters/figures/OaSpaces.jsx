import { svgStyle } from './deShared.js'
import { Pow10 } from './snShared.jsx'
import { int, spaces } from './oaShared.js'

/**
 * Fig. - how many candidates each problem has, on a log scale.
 *
 * Bars for the problems in this chapter: baskets of 2 from 5 assets, tours
 * of 5, 6 and 20 cities, and capacity plans for 3 sites and 5 customers.
 * The toy sizes are all small enough to check one by one; 20 cities is not.
 */

const W = 300
const H = 170
const PAD_L = 104
const PAD_R = 14
const TOP = 10
const ROW = 24
const MAX_E = 17

const SPACES = spaces()

const sx = (e) => PAD_L + ((W - PAD_L - PAD_R) * e) / MAX_E

export default function OaSpaces() {
  return (
    <div className="fig-dm-panel">
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Candidates on a log scale: ${SPACES.map((s) => `${s.label} ${s.count.toExponential(2)}`).join('; ')}.`}>
        {SPACES.map((s, i) => {
          const y = TOP + i * ROW
          const e = Math.log10(s.count)
          return (
            <g key={s.label}>
              <text x={PAD_L - 6} y={y + 12} fontSize="9" textAnchor="end" fill="var(--text-secondary)">{s.label}</text>
              <rect x={PAD_L} y={y + 3} width={Math.max(2, sx(e) - PAD_L)} height={13}
                fill={s.count > 1e6 ? 'var(--text-secondary)' : 'var(--ch-accent)'} fillOpacity="0.8" />
              <text x={sx(e) + 4} y={y + 13} fontSize="8.5" fill="var(--text-primary)">{s.count > 1e6 ? '6.1 × 10¹⁶' : int(s.count)}</text>
            </g>
          )
        })}
        <line x1={PAD_L} y1={TOP + SPACES.length * ROW + 2} x2={W - PAD_R} y2={TOP + SPACES.length * ROW + 2} stroke="var(--border-strong)" />
        {[0, 4, 8, 12, 16].map((e) => <Pow10 key={e} x={sx(e)} y={TOP + SPACES.length * ROW + 14} e={e} />)}
      </svg>
      <p className="fig-dm-readout">
        <span>Every toy here can be checked one candidate at a time.</span>
        <span>Twenty cities cannot: at a billion tours a second that takes about two years.</span>
      </p>
    </div>
  )
}
