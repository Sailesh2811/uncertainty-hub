import { TIMELINE } from '../../../lib/pqc/standards.js'
import { svgStyle } from './deShared.js'

/**
 * Fig. - the NIST process on one time axis, 2016 to 2025.
 *
 * Each milestone is a tick with its label; where a round ended with a count
 * of candidates left, the count is drawn as a bar above the axis. The two
 * breaks during the process, Rainbow and SIKE, are marked below the axis in
 * grey, because they are results of the process, not errors in the figure.
 */

const W = 320
const H = 170
const X0 = 2016.5
const X1 = 2025.6
const L = 18
const R = 10
const AXIS = 110
const sx = (y) => L + ((W - L - R) * (y - X0)) / (X1 - X0)
const sh = (n) => (n == null ? 0 : (70 * Math.log10(n + 1)) / Math.log10(70))

export default function NsTimeline() {
  const counted = TIMELINE.filter((t) => t.count)
  const breaks = TIMELINE.filter((t) => t.broken)
  const others = TIMELINE.filter((t) => !t.count && !t.broken)
  return (
    <div className="fig-dm-panel">
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(24)} role="img"
        aria-label={`The NIST process: ${counted.map((t) => `${t.label}, ${t.count} candidates`).join('; ')}. Broken during the process: ${breaks.map((b) => b.broken).join(' and ')}.`}>
        <line x1={L} y1={AXIS} x2={W - R} y2={AXIS} stroke="var(--border-strong)" />
        {[2017, 2019, 2021, 2023, 2025].map((y) => (
          <text key={y} x={sx(y)} y={AXIS + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{y}</text>
        ))}
        {counted.map((t) => (
          <g key={t.label}>
            <rect x={sx(t.year) - 7} y={AXIS - sh(t.count)} width="14" height={sh(t.count)} fill="var(--ch-accent)" opacity="0.85" />
            <text x={sx(t.year)} y={AXIS - sh(t.count) - 4} fontSize="8" textAnchor="middle" fill="var(--text-primary)">{t.count}</text>
          </g>
        ))}
        {others.map((t) => (
          <g key={t.label}>
            <line x1={sx(t.year)} y1={AXIS - 6} x2={sx(t.year)} y2={AXIS} stroke="var(--text-secondary)" />
          </g>
        ))}
        {breaks.map((t, i) => (
          <g key={t.label}>
            <line x1={sx(t.year)} y1={AXIS} x2={sx(t.year)} y2={AXIS + 22 + i * 14} stroke="var(--text-secondary)" strokeDasharray="2 2" />
            <text x={sx(t.year) + 3} y={AXIS + 26 + i * 14} fontSize="8" fill="var(--text-secondary)">{t.label}</text>
          </g>
        ))}
        <text x={sx(2016.9)} y={AXIS - 10} fontSize="7.5" textAnchor="start" fill="var(--text-secondary)">call, Dec 2016</text>
        <text x={sx(2025.2)} y={AXIS - 10} fontSize="7.5" textAnchor="end" fill="var(--text-secondary)">HQC, Mar 2025</text>
        <text x={L} y={12} fontSize="8" fill="var(--text-secondary)">candidates left (log scale)</text>
      </svg>
      <p className="fig-dm-readout">
        {counted.map((t) => <span key={t.label}>{t.label}: <b>{t.count}</b></span>)}
      </p>
    </div>
  )
}
