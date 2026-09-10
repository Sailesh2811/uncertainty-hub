export default function SpectrumChart({ magnitudes, layers }) {
  const width = 420
  const height = 180
  const padding = 26
  const maxMag = Math.max(...magnitudes.map((m) => m.mag), 0.05)
  const barWidth = (width - 2 * padding) / magnitudes.length
  const getBarHeight = (mag) => (mag / maxMag) * (height - 2 * padding - 18)

  return (
    <div className="vqa-chart-shell">
      <div className="vqa-chart-header">
        <span className="vqa-chart-label">Fourier spectrum of the model&apos;s output</span>
        <span className="vqa-chart-value">Reachable up to freq {layers}</span>
      </div>

      <div className="vqa-chart-frame">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label={`Fourier magnitude by frequency, reachable only up to frequency ${layers}`}>
          <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="var(--rule)" strokeWidth="1" />

          {magnitudes.map((entry, index) => {
            const barHeight = getBarHeight(entry.mag)
            const x = padding + index * barWidth + barWidth * 0.18
            const y = height - padding - barHeight
            const reachable = entry.freq <= layers
            return (
              <g key={entry.freq}>
                <rect
                  x={x}
                  y={y}
                  width={barWidth * 0.64}
                  height={Math.max(barHeight, 1)}
                  rx="2"
                  fill={reachable ? 'var(--accent)' : 'var(--text-muted)'}
                  opacity={reachable ? 0.9 : 0.35}
                />
                <text
                  x={padding + index * barWidth + barWidth / 2}
                  y={height - padding + 13}
                  textAnchor="middle"
                  fontSize="9"
                  fontFamily="var(--font-mono)"
                  fill="var(--text-muted)"
                >
                  {entry.freq}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      <p className="vqa-lab-card-copy">
        Every bar past frequency {layers} sits at the simulator&apos;s own floating-point
        noise floor, not approximately zero: {layers} re-uploads of x is an exact ceiling
        on the frequencies this circuit can ever represent, whatever the trainable angles do.
      </p>
    </div>
  )
}
