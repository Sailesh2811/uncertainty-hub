import { lin, logScale } from './snScales.js'
import { Pow10 } from './snShared.jsx'

/**
 * The three noise plots the Statistics and Noise figures and NoiseLab share:
 * a time trace, a power spectral density on log axes, and an Allan
 * deviation on log axes. Each is an <svg> drawn at a fixed viewBox.
 */

const W = 300

/** The first `show` samples of a trace, scaled to its own range. */
export function TracePlot({ y, show = 512, label, unit = '' }) {
  const H = 90
  const part = y.slice(0, show)
  const m = Math.max(...part.map(Math.abs)) || 1
  const sx = lin(0, part.length - 1, 30, W - 8)
  const sy = lin(-m, m, H - 14, 8)
  const pts = part.map((v, i) => `${sx(i).toFixed(1)},${sy(v).toFixed(1)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '22rem', display: 'block', margin: '0 auto', width: '100%' }} role="img" aria-label={label}>
      <line x1={30} y1={sy(0)} x2={W - 8} y2={sy(0)} stroke="var(--border-strong)" />
      <polyline points={pts} fill="none" stroke="var(--ch-accent)" strokeWidth="0.9" />
      <text x={W / 2} y={H - 2} fontSize="8" textAnchor="middle" fill="var(--text-muted)">time, {part.length} s</text>
      {unit && <text x={4} y={10} fontSize="8" fill="var(--text-secondary)">{unit}</text>}
    </svg>
  )
}

const decades = (lo, hi) => {
  const out = []
  for (let e = Math.ceil(Math.log10(lo) - 1e-9); e <= Math.floor(Math.log10(hi) + 1e-9); e += 1) out.push(e)
  return out
}

/** A log-log plot of one or more series, each { xs, ys, dashed }. */
function LogLog({ series, xLabel, yLabel, label, mark }) {
  const H = 150
  const all = series.flatMap((s) => s.ys).filter((v) => v > 0)
  const xsAll = series.flatMap((s) => s.xs)
  const x0 = Math.min(...xsAll)
  const x1 = Math.max(...xsAll)
  const y0 = 10 ** Math.floor(Math.log10(Math.min(...all)))
  const y1 = 10 ** Math.ceil(Math.log10(Math.max(...all)))
  const sx = logScale(x0, x1, 36, W - 10)
  const sy = logScale(y0, y1, H - 26, 10)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '22rem', display: 'block', margin: '0 auto', width: '100%' }} role="img" aria-label={label}>
      <line x1={36} y1={H - 26} x2={W - 10} y2={H - 26} stroke="var(--border-strong)" />
      <line x1={36} y1={10} x2={36} y2={H - 26} stroke="var(--border-strong)" />
      {decades(x0, x1).map((e) => <Pow10 key={`x${e}`} x={sx(10 ** e)} y={H - 14} e={e} />)}
      {decades(y0, y1).map((e) => <Pow10 key={`y${e}`} x={32} y={sy(10 ** e) + 3} e={e} anchor="end" />)}
      {series.map((s, k) => (
        <polyline key={k} fill="none" stroke={s.dashed ? 'var(--text-secondary)' : 'var(--ch-accent)'} strokeWidth={s.dashed ? 1 : 1.6}
          strokeDasharray={s.dashed ? '3 3' : undefined}
          points={s.xs.map((x, i) => (s.ys[i] > 0 ? `${sx(x).toFixed(1)},${sy(s.ys[i]).toFixed(1)}` : null)).filter(Boolean).join(' ')} />
      ))}
      {mark && <circle cx={sx(mark.x)} cy={sy(mark.y)} r="4" fill="var(--signal)" />}
      <text x={(36 + W) / 2} y={H - 2} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{xLabel}</text>
      <text x={40} y={18} fontSize="9" fill="var(--text-secondary)">{yLabel}</text>
    </svg>
  )
}

/** The spectrum from psd(), with a dashed line of the fitted slope. */
export function PsdPlot({ spectrum, slope, label }) {
  const { f, p } = spectrum
  // A guide of the fitted slope through the spectrum's geometric centre.
  const lf = f.map(Math.log10)
  const lp = p.map(Math.log10)
  const cx = lf.reduce((s, x) => s + x, 0) / lf.length
  const cy = lp.reduce((s, x) => s + x, 0) / lp.length
  const guide = [f[0], f[f.length - 1]]
  return (
    <LogLog label={label} xLabel="frequency (Hz, log)" yLabel="power spectral density (log)"
      series={[
        { xs: f, ys: p },
        { xs: guide, ys: guide.map((x) => 10 ** (cy + slope * (Math.log10(x) - cx))), dashed: true },
      ]} />
  )
}

/** The Allan deviation curve from allanCurve(), optionally marking a point. */
export function AllanPlot({ curve, label, mark, guides = [] }) {
  return (
    <LogLog label={label} xLabel="averaging time τ (s, log)" yLabel="Allan deviation (log)" mark={mark}
      series={[{ xs: curve.map((c) => c.tau), ys: curve.map((c) => c.adev) }, ...guides.map((g) => ({ ...g, dashed: true }))]} />
  )
}
