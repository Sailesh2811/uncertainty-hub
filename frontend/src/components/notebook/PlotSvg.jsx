// The data-plot drawing, shared by the editor block, the report view and
// print, so a plot looks the same wherever a note is read. Input is the
// parsed form from lib/notebook/plotData.js.
//
// Series are told apart by stroke and mark, not by new hues: the first is the
// accent, the second ink with a dashed line, the third muted and dotted, which
// keeps to the palette's colour budget and survives a black and white print.

const W = 460
const H = 240
const PAD_L = 44
const PAD_R = 12
const PAD_T = 18
const PAD_B = 34

const SERIES_STYLE = [
  { cls: 'is-s0', dash: undefined },
  { cls: 'is-s1', dash: '5 3' },
  { cls: 'is-s2', dash: '1.5 3' },
]

function niceStep(range) {
  if (!Number.isFinite(range) || range <= 0) return 1
  const pow = Math.pow(10, Math.floor(Math.log10(range)))
  const norm = range / pow
  const step = norm < 1.5 ? 0.2 : norm < 3 ? 0.5 : norm < 7 ? 1 : 2
  return step * pow
}

function ticks(min, max) {
  const step = niceStep((max - min) / 5)
  const out = []
  const start = Math.ceil(min / step) * step
  for (let v = start; v <= max + step * 1e-6; v += step) out.push(Number(v.toFixed(6)))
  return out
}

export default function PlotSvg({ parsed, kind = 'line', title, xLabel, yLabel, yFrom = 'zero' }) {
  const series = parsed?.series || []
  const points = series.flatMap((s) => s.points)
  if (points.length === 0) {
    return (
      <div className="nb-plot-empty">
        Paste rows of numbers. One number per line for a series, x, y per line for a curve, or a
        header row such as x, ideal, noisy for several series.
      </div>
    )
  }

  const categorical = Boolean(parsed.categorical)
  const labels = parsed.labels || []
  const lows = points.map((p) => p.y - (p.err || 0))
  const highs = points.map((p) => p.y + (p.err || 0))
  let yMin = Math.min(...lows)
  let yMax = Math.max(...highs)
  // From zero is honest for counts and bars; from the data is what a curve
  // that lives between 0.9 and 1.0 needs to be readable at all.
  if (yFrom !== 'data' || kind === 'bar') { yMin = Math.min(0, yMin); yMax = Math.max(0, yMax) }
  else { const pad = (yMax - yMin || Math.abs(yMax) || 1) * 0.08; yMin -= pad; yMax += pad }

  const xs = points.map((p) => p.x)
  const xMin = categorical ? -0.5 : Math.min(...xs)
  const xMax = categorical ? Math.max(labels.length - 1, 0) + 0.5 : Math.max(...xs)
  const xSpan = xMax - xMin || 1
  const ySpan = yMax - yMin || 1
  const sx = (x) => PAD_L + ((x - xMin) / xSpan) * (W - PAD_L - PAD_R)
  const sy = (y) => H - PAD_B - ((y - yMin) / ySpan) * (H - PAD_T - PAD_B)

  const yTicks = ticks(yMin, yMax)
  const xTicks = categorical ? labels.map((_, i) => i) : ticks(xMin, xMax)
  // Every label fits up to a dozen categories; past that, every nth.
  const labelEvery = categorical ? Math.max(1, Math.ceil(labels.length / 12)) : 1

  const groups = Math.max(1, categorical ? labels.length : new Set(xs).size)
  const slot = (W - PAD_L - PAD_R) / groups
  const barW = Math.max(2, (slot - 4) / Math.max(1, series.length))
  const zeroY = sy(Math.max(yMin, Math.min(0, yMax)))

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="nb-plot-svg" role="img" aria-label={title || 'Data plot'}>
      {title && <text x={W / 2} y={12} textAnchor="middle" className="nb-plot-title">{title}</text>}

      <line x1={PAD_L} y1={H - PAD_B} x2={W - PAD_R} y2={H - PAD_B} className="nb-plot-axis" />
      <line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={H - PAD_B} className="nb-plot-axis" />

      {yTicks.map((t) => (
        <g key={`y${t}`}>
          <line x1={PAD_L} y1={sy(t)} x2={W - PAD_R} y2={sy(t)} className="nb-plot-grid" />
          <text x={PAD_L - 6} y={sy(t)} textAnchor="end" dominantBaseline="middle" className="nb-plot-tick">
            {Number(t.toPrecision(3))}
          </text>
        </g>
      ))}

      {xTicks.map((t, i) => (
        (i % labelEvery === 0) && (
          <g key={`x${t}`}>
            <line x1={sx(t)} y1={H - PAD_B} x2={sx(t)} y2={H - PAD_B + 3} className="nb-plot-axis" />
            <text x={sx(t)} y={H - PAD_B + 14} textAnchor="middle" className="nb-plot-tick">
              {categorical ? labels[t] : Number(t.toPrecision(3))}
            </text>
          </g>
        )
      ))}

      {series.map((s, si) => {
        const style = SERIES_STYLE[si % SERIES_STYLE.length]
        const sorted = categorical ? s.points : [...s.points].sort((a, b) => a.x - b.x)
        const d = sorted.map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(' ')
        const offset = kind === 'bar' ? (si - (series.length - 1) / 2) * barW : 0
        return (
          <g key={s.name + si} className={`nb-plot-series ${style.cls}`}>
            {kind === 'bar' && sorted.map((p, i) => (
              <rect
                key={i}
                x={sx(p.x) + offset - barW / 2}
                y={Math.min(sy(p.y), zeroY)}
                width={barW}
                height={Math.abs(sy(p.y) - zeroY)}
                className="nb-plot-bar"
              />
            ))}
            {kind === 'line' && <path d={d} className="nb-plot-line" fill="none" strokeDasharray={style.dash} />}
            {(kind === 'line' || kind === 'scatter') && sorted.map((p, i) => (
              <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={kind === 'scatter' ? 3 : 2} className="nb-plot-point" />
            ))}
            {sorted.filter((p) => p.err).map((p, i) => {
              const cx = sx(p.x) + offset
              return (
                <g key={`e${i}`} className="nb-plot-err">
                  <line x1={cx} x2={cx} y1={sy(p.y - p.err)} y2={sy(p.y + p.err)} />
                  <line x1={cx - 3} x2={cx + 3} y1={sy(p.y - p.err)} y2={sy(p.y - p.err)} />
                  <line x1={cx - 3} x2={cx + 3} y1={sy(p.y + p.err)} y2={sy(p.y + p.err)} />
                </g>
              )
            })}
          </g>
        )
      })}

      {series.length > 1 && (
        <g className="nb-plot-legend" transform={`translate(${W - PAD_R - 4}, ${PAD_T + 4})`}>
          {series.map((s, si) => {
            const style = SERIES_STYLE[si % SERIES_STYLE.length]
            return (
              <g key={s.name + si} transform={`translate(0, ${si * 13})`} className={`nb-plot-series ${style.cls}`}>
                <line x1={-34} x2={-20} y1={0} y2={0} className="nb-plot-line" strokeDasharray={style.dash} />
                <text x={-38} y={0} textAnchor="end" dominantBaseline="middle" className="nb-plot-tick">{s.name}</text>
              </g>
            )
          })}
        </g>
      )}

      {xLabel && (
        <text x={PAD_L + (W - PAD_L - PAD_R) / 2} y={H - 4} textAnchor="middle" className="nb-plot-label">{xLabel}</text>
      )}
      {yLabel && (
        <text x={-(PAD_T + (H - PAD_T - PAD_B) / 2)} y={12} textAnchor="middle" transform="rotate(-90)" className="nb-plot-label">
          {yLabel}
        </text>
      )}
    </svg>
  )
}
