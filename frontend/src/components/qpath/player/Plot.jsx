// A small plot of one or two curves against a slider's value, the chapter
// 3 fringe generalised: `xs` and one or more `series` ({ ys, dashed, name }),
// a `here` marker at the current x, `visited` dots where the reader has
// been, optional vertical `marks`, `errorBars` and a shaded `band`. Axis
// labels are plain words. It is a figure of computed values, so it is ink;
// a measured count never goes through it.

const W = 320
const H = 150
const PAD = { l: 38, r: 10, t: 10, b: 26 }

function ticks(min, max, count = 4) {
  const out = []
  for (let i = 0; i <= count; i++) out.push(min + ((max - min) * i) / count)
  return out
}

export default function Plot({
  xs,
  ys = null,
  series = null,
  here = null,
  visited = null,
  xLabel = '',
  yLabel = '',
  yMin = null,
  yMax = null,
  yFormat = (v) => (Math.abs(v) >= 100 ? Math.round(v) : v.toFixed(2).replace(/\.?0+$/, '')),
  xFormat = (v) => String(Math.round(v * 100) / 100),
  marks = [],
  errorBars = [],
  band = null,
  label = 'Plot',
  logY = false,
  xTicks = null,
}) {
  const all = series ?? [{ ys }]
  const values = all.flatMap((s) => s.ys).filter((v) => Number.isFinite(v))
  const tr = (v) => (logY ? Math.log10(Math.max(v, 1e-300)) : v)
  let lo = yMin ?? Math.min(...values)
  let hi = yMax ?? Math.max(...values)
  if (logY) {
    lo = yMin !== null ? Math.log10(yMin) : Math.floor(Math.log10(Math.max(Math.min(...values), 1e-300)))
    hi = yMax !== null ? Math.log10(yMax) : Math.ceil(Math.log10(Math.max(...values)))
  }
  if (hi === lo) hi = lo + 1
  const xmin = Math.min(...xs)
  const xmax = Math.max(...xs)
  const x = (v) => PAD.l + ((v - xmin) / (xmax - xmin || 1)) * (W - PAD.l - PAD.r)
  const y = (v) => PAD.t + (1 - (tr(v) - lo) / (hi - lo)) * (H - PAD.t - PAD.b)
  const path = (s) => xs.map((v, i) => (Number.isFinite(s.ys[i]) ? `${i && Number.isFinite(s.ys[i - 1]) ? 'L' : 'M'} ${x(v)} ${y(s.ys[i])}` : '')).join(' ')
  const hereIndex = here === null ? -1 : xs.findIndex((v) => Math.abs(v - here) < 1e-9)
  const hereY = hereIndex >= 0 ? all[0].ys[hereIndex] : null
  const said = hereY !== null ? `${yFormat(hereY)} at ${xFormat(here)}` : 'no point chosen'
  const yTickValues = logY ? ticks(lo, hi, Math.min(4, Math.round(hi - lo) || 1)).map((v) => 10 ** v) : ticks(lo, hi, 2)
  const xTickValues = xTicks ?? [xmin, (xmin + xmax) / 2, xmax]
  return (
    <div className="qpc-plot" role="img" aria-label={`${label}: ${yLabel || 'value'} against ${xLabel || 'the setting'}, ${said}`}>
      <svg viewBox={`0 0 ${W} ${H}`}>
        {band && <rect className="band" x={x(band.x0)} y={PAD.t} width={Math.max(0, x(band.x1) - x(band.x0))} height={H - PAD.t - PAD.b} />}
        <line className="axis" x1={PAD.l} y1={y(logY ? 10 ** lo : lo)} x2={W - PAD.r} y2={y(logY ? 10 ** lo : lo)} />
        <line className="axis" x1={PAD.l} y1={PAD.t} x2={PAD.l} y2={H - PAD.b} />
        {yTickValues.map((v) => (
          <text key={`y${v}`} x={PAD.l - 6} y={y(v) + 4} textAnchor="end">{yFormat(v)}</text>
        ))}
        {xTickValues.map((v, i) => (
          <text key={`x${v}`} x={x(v)} y={H - 6} textAnchor={i === 0 ? 'start' : i === xTickValues.length - 1 ? 'end' : 'middle'}>
            {xFormat(v)}{i === xTickValues.length - 1 && xLabel ? ` ${xLabel}` : ''}
          </text>
        ))}
        {yLabel && <text x={PAD.l + 4} y={PAD.t + 10} textAnchor="start">{yLabel}</text>}
        {marks.map((m) => (
          <g key={`m${m.x}`} className="mark">
            <line x1={x(m.x)} y1={PAD.t} x2={x(m.x)} y2={H - PAD.b} />
            {m.label && <text x={x(m.x) + 4} y={PAD.t + 22} textAnchor="start">{m.label}</text>}
          </g>
        ))}
        {all.map((s, i) => (
          <path key={i} className={`curve${s.dashed ? ' is-dashed' : ''}${i > 0 ? ' is-second' : ''}`} d={path(s)} />
        ))}
        {errorBars.map((e, i) => (
          <g key={`e${i}`} className="err">
            <line x1={x(e.x)} y1={y(e.y - e.dy)} x2={x(e.x)} y2={y(e.y + e.dy)} />
            {e.dx && <line x1={x(e.x - e.dx)} y1={y(e.y)} x2={x(e.x + e.dx)} y2={y(e.y)} />}
          </g>
        ))}
        {visited && xs.filter((v) => visited.has(v)).map((v, i) => {
          const k = xs.indexOf(v)
          return Number.isFinite(all[0].ys[k]) ? <circle key={`v${i}`} className="traced" cx={x(v)} cy={y(all[0].ys[k])} r="4" /> : null
        })}
        {hereY !== null && Number.isFinite(hereY) && <circle className="here" cx={x(here)} cy={y(hereY)} r="6" />}
      </svg>
    </div>
  )
}
