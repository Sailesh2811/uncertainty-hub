export default function VisualizationPanel({ history, isOptimizing, theoreticalMin }) {
  if (history.length === 0) {
    return (
      <div className="vqa-lab-empty">
        Run the optimizer to plot the cost trajectory across iterations.
      </div>
    )
  }

  const padding = 22
  const width = 420
  const height = 220

  // The axis has to fit both the run's own history and the exact minimum
  // this observable can reach, or a run that never gets close would draw
  // the reference line off the chart entirely.
  const minCost = Math.min(...history, theoreticalMin) - 0.1
  const maxCost = Math.max(...history) + 0.1
  const rangeY = maxCost - minCost || 1
  const rangeX = Math.max(history.length - 1, 1)

  const getX = index => padding + (index / rangeX) * (width - 2 * padding)
  const getY = value => height - padding - ((value - minCost) / rangeY) * (height - 2 * padding)

  const pathD = history
    .map((value, index) => `${index === 0 ? 'M' : 'L'} ${getX(index)} ${getY(value)}`)
    .join(' ')

  const currentCost = history[history.length - 1]
  const referenceLine = getY(theoreticalMin)

  return (
    <div className="vqa-chart-shell">
      <div className="vqa-chart-header">
        <span className="vqa-chart-label">Cost vs Iteration</span>
        <span className="vqa-chart-value" data-running={isOptimizing ? 'true' : 'false'}>
          Cost: {currentCost.toFixed(4)}
        </span>
      </div>

      <div className="vqa-chart-frame">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label="Cost convergence chart">
          <line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke="var(--rule)" strokeWidth="1" />
          <line
            x1={padding}
            y1={height - padding}
            x2={width - padding}
            y2={height - padding}
            stroke="var(--rule)"
            strokeWidth="1"
          />

          <line
            x1={padding}
            y1={referenceLine}
            x2={width - padding}
            y2={referenceLine}
            stroke="var(--success)"
            strokeOpacity="0.45"
            strokeDasharray="4 5"
          />
          <text
            x={padding + 6}
            y={referenceLine - 8}
            fill="var(--success)"
            fontSize="9"
            fontFamily="var(--font-mono)"
          >
            exact minimum ({theoreticalMin.toFixed(2)})
          </text>

          <path
            d={pathD}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {history.map((value, index) => (
            <circle
              key={index}
              cx={getX(index)}
              cy={getY(value)}
              r="2.2"
              fill="var(--text-primary)"
              opacity="0.9"
            />
          ))}

          <circle
            cx={getX(history.length - 1)}
            cy={getY(currentCost)}
            r="4.5"
            fill="var(--accent)"
            fillOpacity="0.18"
            className={isOptimizing ? 'animate-ping' : ''}
          />
          <circle cx={getX(history.length - 1)} cy={getY(currentCost)} r="3.2" fill="var(--accent)" />
        </svg>
      </div>
    </div>
  )
}
