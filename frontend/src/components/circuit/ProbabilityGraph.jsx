import { useState } from 'react'

// Vertical bar chart with proper X/Y axes and gridlines, over the
// computational basis. Shows every basis state when the count is small,
// otherwise only the populated ones (with a toggle).

const M = { top: 14, right: 16, bottom: 52, left: 42 }
const PLOT_H = 210
const SLOT = 42
const BAR_W = 26
const THRESHOLD = 0.001

export default function ProbabilityGraph({ probs = {}, amplitudes = {}, numQubits = 1 }) {
  const [showAll, setShowAll] = useState(false)
  const total = 1 << numQubits
  const canShowAllBasis = total <= 32

  let labels
  if (canShowAllBasis && (showAll || total <= 16)) {
    labels = Array.from({ length: total }, (_, i) => i.toString(2).padStart(numQubits, '0'))
  } else {
    labels = Object.keys(probs)
      .filter(l => probs[l] > THRESHOLD)
      .sort()
  }
  if (labels.length === 0) {
    labels = Object.keys(probs).sort()
  }

  if (labels.length === 0) {
    return (
      <div className="text-sm text-text-muted py-12 text-center border border-dashed border-border rounded-xl">
        No probability data yet — add gates to simulate.
      </div>
    )
  }

  const values = labels.map(l => probs[l] || 0)
  const maxProb = Math.max(...values, 0.05)
  const maxY = Math.min(1, Math.ceil(maxProb * 4) / 4) || 1

  const plotW = labels.length * SLOT
  const width = M.left + plotW + M.right
  const height = M.top + PLOT_H + M.bottom

  const yOf = p => M.top + PLOT_H * (1 - p / maxY)
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(f => f * maxY)
  const rotate = labels.length > 8

  return (
    <div>
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="block" style={{ minWidth: '100%' }}>
          {/* Y gridlines + labels */}
          {ticks.map((t, i) => (
            <g key={i}>
              <line x1={M.left} y1={yOf(t)} x2={M.left + plotW} y2={yOf(t)} stroke="var(--border)" strokeWidth="1" opacity={i === 0 ? 0.8 : 0.35} />
              <text x={M.left - 8} y={yOf(t) + 3} textAnchor="end" fontSize="11" fill="var(--text-muted)" fontFamily="monospace">
                {(t * 100).toFixed(0)}
              </text>
            </g>
          ))}

          {/* Axes */}
          <line x1={M.left} y1={M.top} x2={M.left} y2={M.top + PLOT_H} stroke="var(--border)" strokeWidth="1.5" />
          {/* Y axis title */}
          <text x={11} y={M.top + PLOT_H / 2} fontSize="11" fill="var(--text-secondary)" fontWeight="700"
            textAnchor="middle" transform={`rotate(-90 11 ${M.top + PLOT_H / 2})`}>
            Probability (%)
          </text>

          {/* Bars */}
          {labels.map((label, i) => {
            const p = probs[label] || 0
            const x = M.left + i * SLOT + (SLOT - BAR_W) / 2
            const y = yOf(p)
            const h = M.top + PLOT_H - y
            const amp = amplitudes[label] || { real: 0, imag: 0 }
            const phaseDeg = ((Math.atan2(amp.imag, amp.real) * 180) / Math.PI).toFixed(0)
            return (
              <g key={label} className="group">
                {/* full-height hover hit area */}
                <rect x={M.left + i * SLOT} y={M.top} width={SLOT} height={PLOT_H} fill="transparent" />
                <title>{`|${label}⟩  ${(p * 100).toFixed(2)}%  ·  amp ${amp.real.toFixed(3)}${amp.imag >= 0 ? '+' : ''}${amp.imag.toFixed(3)}i  ∠${phaseDeg}°`}</title>
                {p > 0 && (
                  <rect x={x} y={y} width={BAR_W} height={Math.max(h, 1.5)} rx="3"
                    fill="url(#barGrad)" stroke="var(--accent)" strokeWidth="0.75" />
                )}
                {p > 0.005 && (
                  <text x={x + BAR_W / 2} y={y - 4} textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--accent)">
                    {(p * 100).toFixed(0)}
                  </text>
                )}
                {/* X label */}
                <text
                  x={M.left + i * SLOT + SLOT / 2}
                  y={M.top + PLOT_H + 14}
                  textAnchor={rotate ? 'end' : 'middle'}
                  fontSize="11"
                  fontFamily="monospace"
                  fill="var(--text-muted)"
                  transform={rotate ? `rotate(-45 ${M.left + i * SLOT + SLOT / 2} ${M.top + PLOT_H + 14})` : undefined}
                >
                  |{label}⟩
                </text>
              </g>
            )
          })}

          {/* X axis baseline */}
          <line x1={M.left} y1={M.top + PLOT_H} x2={M.left + plotW} y2={M.top + PLOT_H} stroke="var(--border)" strokeWidth="1.5" />

          <defs>
            <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.45" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {canShowAllBasis && total > 16 && (
        <button onClick={() => setShowAll(s => !s)} className="text-[11px] font-semibold text-accent hover:underline mt-1">
          {showAll ? 'Show only populated states' : `Show all ${total} basis states`}
        </button>
      )}
      <p className="text-[11px] text-text-muted mt-2">
        X-axis: basis states · Y-axis: measurement probability. Hover a bar for amplitude &amp; phase.
      </p>
    </div>
  )
}
