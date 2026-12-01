// A grid of values as shades of ink, with a crosshair at the point the
// reader's two sliders choose and an optional path a helper walked.

export default function Heatmap({ grid, min = null, max = null, point = null, path = [], xLabel = '', yLabel = '', label = 'Landscape' }) {
  const rows = grid.length
  const cols = grid[0]?.length ?? 0
  const flat = grid.flat()
  const lo = min ?? Math.min(...flat)
  const hi = max ?? Math.max(...flat)
  const W = 320
  const H = Math.round((W * rows) / Math.max(cols, 1))
  const cw = W / Math.max(cols, 1)
  const ch = H / Math.max(rows, 1)
  const value = point ? grid[point.row]?.[point.col] : null
  return (
    <div className="qpc-heatmap" role="img" aria-label={`${label}: ${yLabel} against ${xLabel}${value !== null && value !== undefined ? `, ${value.toFixed(2)} at the chosen point` : ''}`}>
      <svg viewBox={`0 0 ${W} ${H + 18}`}>
        {grid.map((row, r) =>
          row.map((v, c) => (
            <rect key={`${r}-${c}`} x={c * cw} y={r * ch} width={cw + 0.5} height={ch + 0.5} fillOpacity={0.08 + 0.8 * Math.max(0, Math.min(1, (v - lo) / (hi - lo || 1)))} />
          )),
        )}
        {path.length > 1 && (
          <polyline className="qpc-heatmap-path" points={path.map((p) => `${(p.col + 0.5) * cw},${(p.row + 0.5) * ch}`).join(' ')} />
        )}
        {point && (
          <g className="qpc-heatmap-cross">
            <line x1={(point.col + 0.5) * cw} y1={0} x2={(point.col + 0.5) * cw} y2={H} />
            <line x1={0} y1={(point.row + 0.5) * ch} x2={W} y2={(point.row + 0.5) * ch} />
          </g>
        )}
        <text x={W - 2} y={H + 14} textAnchor="end">{xLabel}</text>
        <text x={2} y={12} textAnchor="start">{yLabel}</text>
      </svg>
    </div>
  )
}
