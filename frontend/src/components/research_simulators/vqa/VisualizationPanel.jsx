export default function VisualizationPanel({ history, isOptimizing }) {
  if (history.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center text-sm rounded-lg"
        style={{ color: 'var(--text-muted)', background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
        Run optimization to see cost convergence graph
      </div>
    )
  }

  const padding = 20
  const width = 400
  const height = 200

  const minCost = Math.min(...history) - 0.1
  const maxCost = Math.max(...history) + 0.1
  const rangeY = maxCost - minCost || 1
  const rangeX = Math.max(history.length - 1, 1)

  const getX = (index) => padding + (index / rangeX) * (width - 2 * padding)
  const getY = (val) => height - padding - ((val - minCost) / rangeY) * (height - 2 * padding)

  const pathD = history.map((val, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx)} ${getY(val)}`).join(' ')
  const currentCost = history[history.length - 1]

  return (
    <div className="w-full flex flex-col items-center">
      <div className="w-full flex justify-between text-sm mb-2 px-2 items-center">
        <span className="font-semibold text-xs tracking-wider uppercase" style={{ color: 'var(--text-muted)' }}>Cost vs Iteration</span>
        <span className="font-mono text-sm" style={{ color: isOptimizing ? 'var(--cta)' : 'var(--success)' }}>
          Cost: {currentCost.toFixed(4)}
        </span>
      </div>

      <div className="w-full rounded-lg p-2 overflow-hidden"
        style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
         <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
            <line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke="var(--border)" strokeWidth="1" />
            <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="var(--border)" strokeWidth="1" />
            <line x1={padding} y1={getY(minCost + 0.1)} x2={width - padding} y2={getY(minCost + 0.1)} stroke="rgba(var(--success-rgb), 0.2)" strokeDasharray="3 3" />
            <text x={padding + 5} y={getY(minCost + 0.1) - 5} fill="rgba(var(--success-rgb), 0.5)" fontSize="8" fontFamily="monospace">Theoretical Min</text>
            <path d={pathD} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            {history.map((val, idx) => (
              <circle key={idx} cx={getX(idx)} cy={getY(val)} r="1.5" fill="var(--text-primary)" />
            ))}
            <circle cx={getX(history.length - 1)} cy={getY(currentCost)} r="3" fill="var(--accent)" className={isOptimizing ? "animate-ping" : ""} />
            <circle cx={getX(history.length - 1)} cy={getY(currentCost)} r="3" fill="var(--accent)" />
         </svg>
      </div>
    </div>
  )
}
