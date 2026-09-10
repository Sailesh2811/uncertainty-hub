export default function PredictionCurve({ curve, points, labels, title, valueLabel }) {
  const width = 420
  const height = 200
  const padding = 26

  // x runs over one period, y is <Z>(x) in [-1, 1].
  const xMax = 2 * Math.PI
  const getX = (x) => padding + (x / xMax) * (width - 2 * padding)
  const getY = (z) => height / 2 - (z * (height / 2 - padding))

  const pathD = curve.map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(p.x).toFixed(1)} ${getY(p.z).toFixed(1)}`).join(' ')

  return (
    <div className="vqa-chart-shell">
      <div className="vqa-chart-header">
        <span className="vqa-chart-label">{title}</span>
        {valueLabel && <span className="vqa-chart-value">{valueLabel}</span>}
      </div>

      <div className="vqa-chart-frame">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label={title}>
          <line x1={padding} y1={height / 2} x2={width - padding} y2={height / 2} stroke="var(--rule)" strokeWidth="1" strokeDasharray="3 4" />
          <line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke="var(--rule)" strokeWidth="1" />
          <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="var(--rule)" strokeWidth="1" />

          <path d={pathD} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

          {points && points.map((x, i) => (
            <circle
              key={i}
              cx={getX(x)}
              cy={getY(labels[i])}
              r="3.4"
              fill={labels[i] > 0 ? 'var(--accent-strong)' : 'var(--danger)'}
              stroke="var(--bg-card)"
              strokeWidth="1"
            />
          ))}
        </svg>
      </div>
    </div>
  )
}
