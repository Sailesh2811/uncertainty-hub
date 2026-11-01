/** Axes for the Differential Equations figures; scales come from deShared.js. */
export default function Axes({ s, xTicks = [], yTicks = [], xLabel, yLabel, fmtX = String, fmtY = String, y0Line = null }) {
  return (
    <g>
      <line x1={s.left} y1={s.bottom} x2={s.right} y2={s.bottom} stroke="var(--border-strong)" />
      <line x1={s.left} y1={s.top} x2={s.left} y2={s.bottom} stroke="var(--border-strong)" />
      {y0Line != null && <line x1={s.left} y1={s.sy(y0Line)} x2={s.right} y2={s.sy(y0Line)} stroke="var(--border)" />}
      {xTicks.map((t) => (
        <text key={`x${t}`} x={s.sx(t)} y={s.bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{fmtX(t)}</text>
      ))}
      {yTicks.map((t) => (
        <text key={`y${t}`} x={s.left - 4} y={s.sy(t) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{fmtY(t)}</text>
      ))}
      {xLabel && <text x={s.right} y={s.bottom + 21} fontSize="8" textAnchor="end" fill="var(--text-secondary)">{xLabel}</text>}
      {yLabel && <text x={s.left + 3} y={s.top + 7} fontSize="8" fill="var(--text-secondary)">{yLabel}</text>}
    </g>
  )
}
