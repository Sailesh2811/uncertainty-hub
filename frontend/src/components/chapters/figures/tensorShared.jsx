import { fmt, cabs, entryText } from '../../../lib/toolkit/tensorProducts.js'

/**
 * Two drawing pieces the tensor product figures share: a row of labelled
 * amplitude bars, and a small matrix table on the .fig-dm-grid styles.
 *
 * Bars are signed when every amplitude is real (up for +, down for −) and
 * show the magnitude otherwise; the number under each bar is the amplitude
 * itself either way.
 */

export function AmpBars({ amps, labels, highlight = [], title, maxWidth = 300 }) {
  const n = amps.length
  const W = 300
  const H = 130
  const mid = 62
  const scale = 46
  const bw = Math.min(46, (W - 20) / n - 10)
  const step = (W - 20) / n
  const real = amps.every((z) => Math.abs(z.im) < 1e-9)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title || `Amplitudes ${labels.map((l, i) => `${l} ${fmt(amps[i])}`).join(', ')}`}
      style={{ maxWidth, display: 'block', margin: '0 auto' }}>
      <line x1="8" y1={mid} x2={W - 8} y2={mid} stroke="var(--border)" />
      {amps.map((z, i) => {
        const v = real ? z.re : cabs(z)
        const h = Math.abs(v) * scale
        const x = 10 + i * step + (step - bw) / 2
        const on = highlight.includes(i)
        return (
          <g key={labels[i]}>
            <rect x={x} y={v >= 0 ? mid - h : mid} width={bw} height={Math.max(h, 0.5)}
              fill={on ? 'var(--signal)' : 'var(--ch-accent)'} opacity={Math.abs(v) < 5e-4 ? 0.25 : 0.85} rx="2" />
            <text x={x + bw / 2} y={H - 22} fontSize="10" textAnchor="middle" fill="var(--text-primary)" fontFamily="var(--font-mono)">
              |{labels[i]}⟩
            </text>
            <text x={x + bw / 2} y={H - 8} fontSize="9" textAnchor="middle" fill="var(--text-muted)" fontFamily="var(--font-mono)">
              {fmt(z, 3)}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export function MatrixTable({ M, title, rowLabels, colLabels, blocks = false, mark }) {
  return (
    <div className="fig-dm-grid is-compact" style={{ alignItems: 'center' }}>
      {title && <p className="fig-dm-grid-title">{title}</p>}
      <div style={{ overflowX: 'auto', maxWidth: '100%' }}>
        <table aria-label={title}>
          {colLabels && (
            <thead>
              <tr>
                {rowLabels && <th aria-hidden="true" />}
                {colLabels.map((l) => <th key={l} scope="col">{l}</th>)}
              </tr>
            </thead>
          )}
          <tbody>
            {M.map((row, i) => (
              <tr key={i}>
                {rowLabels && <th scope="row">{rowLabels[i]}</th>}
                {row.map((z, j) => {
                  const half = M.length / 2
                  const odd = blocks && ((i < half) !== (j < half))
                  const marked = mark && mark(i, j)
                  return (
                    <td key={j} style={{
                      background: marked ? 'color-mix(in srgb, var(--signal) 18%, transparent)' : odd ? 'var(--surface-muted)' : undefined,
                      color: cabs(z) < 5e-4 ? 'var(--text-muted)' : undefined,
                    }}>
                      <span className="fig-dm-val">{entryText(z)}</span>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function Chips({ label, options, value, onChange, render = (x) => x }) {
  return (
    <div className="fig-dm-row" role="group" aria-label={label} style={{ alignItems: 'center' }}>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-2xs)', color: 'var(--text-secondary)', minWidth: '5.5rem' }}>{label}</span>
      {options.map((o) => (
        <button key={o} type="button" className={`fig-dm-chip${value === o ? ' is-on' : ''}`} aria-pressed={value === o} onClick={() => onChange(o)}>
          {render(o)}
        </button>
      ))}
    </div>
  )
}
