import { useEffect, useState } from 'react'

// Vertical bar chart with proper X/Y axes and gridlines, over the
// computational basis. Shows every basis state when the count is small,
// otherwise only the populated ones (with a toggle).
//
// Two modes. Without `shots` the bars are the exact probabilities. With
// `shots` they are measured frequencies from that many runs, and the exact
// distribution is drawn over them as a dashed reference — so the gap between
// the two (sampling noise, the whole reason shot count matters) is the thing
// the learner is looking at rather than something they have to infer.

const M = { top: 14, right: 16, bottom: 52, left: 42 }
const PLOT_H = 210
// A slot is 42px when there is room and shrinks to fit the panel. When an
// upright |label⟩ no longer fits its slot the labels turn 45 degrees, and
// below MIN_SLOT the chart keeps MIN_SLOT and scrolls instead.
const SLOT = 42
const MIN_SLOT = 24
const BAR_RATIO = 26 / 42
const THRESHOLD = 0.001

export default function ProbabilityGraph({
  probs = {},
  amplitudes = {},
  numQubits = 1,
  counts = null,
  shots = 0,
}) {
  const [showAll, setShowAll] = useState(false)
  // A callback ref, because the scroll box is absent while the chart shows
  // its empty state and must still be measured once it appears.
  const [box, setBox] = useState(null)
  const [boxW, setBoxW] = useState(0)

  useEffect(() => {
    if (!box || typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(([entry]) => setBoxW(entry.contentRect.width))
    ro.observe(box)
    return () => ro.disconnect()
  }, [box])
  const sampling = shots > 0 && counts != null
  const total = 1 << numQubits
  const canShowAllBasis = total <= 32

  // The exact distribution decides which states are worth an axis slot, even
  // while sampling: a state with a real 0.4% probability belongs on the chart
  // whether or not it happened to come up in this particular run.
  const populated = l => (probs[l] || 0) > THRESHOLD || (counts?.[l] || 0) > 0
  const allLabels = () => [...new Set([...Object.keys(probs), ...Object.keys(counts || {})])]

  let labels
  if (canShowAllBasis && (showAll || total <= 16)) {
    labels = Array.from({ length: total }, (_, i) => i.toString(2).padStart(numQubits, '0'))
  } else {
    labels = allLabels().filter(populated).sort()
  }
  if (labels.length === 0) {
    labels = allLabels().sort()
  }

  if (labels.length === 0) {
    return (
      <div className="cs-empty">No probability data yet, add gates to simulate.</div>
    )
  }

  const freqOf = l => (sampling ? (counts[l] || 0) / shots : (probs[l] || 0))
  const values = labels.map(freqOf)
  // The reference line has to fit under the ceiling too, or an unlucky run
  // would push the exact value off the top of the plot.
  const maxProb = Math.max(...values, ...labels.map(l => probs[l] || 0), 0.05)
  // Ceiling from a ladder whose quarters are all whole percentages, so the
  // axis reads 0/5/10/15/20 rather than 0/19/38/56/75.
  const maxY = [0.2, 0.4, 0.6, 0.8, 1].find(t => maxProb <= t) || 1

  // Before the first measurement the full slot is used, as it always was.
  const fit = boxW > 0 ? (boxW - M.left - M.right) / labels.length : SLOT
  const slot = Math.max(MIN_SLOT, Math.min(SLOT, Math.floor(fit)))
  // 11px mono runs about 6.6px a character, plus a little air either side.
  const uprightW = (numQubits + 2) * 6.6 + 4
  const rotate = labels.length > 8 || slot < uprightW
  const barW = Math.round(slot * BAR_RATIO)
  const refW = Math.min(barW + 10, slot - 2)
  const plotW = labels.length * slot
  const width = M.left + plotW + M.right
  const height = M.top + PLOT_H + M.bottom

  const yOf = p => M.top + PLOT_H * (1 - p / maxY)
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(f => f * maxY)

  return (
    <div style={{ minWidth: 0 }}>
      {/* The slots shrink to fit this box, and the chart scrolls inside it
          only when even the narrowest slot cannot fit the register; it must
          never widen the panel itself. */}
      <div ref={setBox} className="overflow-x-auto" style={{ minWidth: 0, maxWidth: '100%', scrollbarWidth: 'thin' }}>
        <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="block" style={{ minWidth: '100%' }}>
          {/* Y gridlines + labels */}
          {ticks.map((t, i) => (
            <g key={i}>
              <line x1={M.left} y1={yOf(t)} x2={M.left + plotW} y2={yOf(t)} stroke="var(--border)" strokeWidth="1" opacity={i === 0 ? 0.8 : 0.35} />
              <text x={M.left - 8} y={yOf(t) + 3} textAnchor="end" fontSize="11" fill="var(--text-muted)" fontFamily="'JetBrains Mono', Consolas, monospace">
                {(t * 100).toFixed(0)}
              </text>
            </g>
          ))}

          {/* Axes */}
          <line x1={M.left} y1={M.top} x2={M.left} y2={M.top + PLOT_H} stroke="var(--border)" strokeWidth="1.5" />
          {/* Y axis title */}
          <text x={11} y={M.top + PLOT_H / 2} fontSize="11" fill="var(--text-secondary)" fontWeight="700"
            textAnchor="middle" transform={`rotate(-90 11 ${M.top + PLOT_H / 2})`}>
            {sampling ? 'Frequency (%)' : 'Probability (%)'}
          </text>

          {/* Bars */}
          {labels.map((label, i) => {
            const p = freqOf(label)
            const exact = probs[label] || 0
            const x = M.left + i * slot + (slot - barW) / 2
            const y = yOf(p)
            const h = M.top + PLOT_H - y
            // In trajectory mode the register is mixed, so there is no
            // statevector and the tooltip drops the amplitude rather than
            // inventing one.
            const amp = amplitudes?.[label]
            const ampText = amp
              ? `  ·  amp ${amp.real.toFixed(3)}${amp.imag >= 0 ? '+' : ''}${amp.imag.toFixed(3)}i  ∠${((Math.atan2(amp.imag, amp.real) * 180) / Math.PI).toFixed(0)}°`
              : ''
            const tip = sampling
              ? `|${label}⟩  ${counts[label] || 0}/${shots} shots  ${(p * 100).toFixed(2)}%  ·  exact ${(exact * 100).toFixed(2)}%${ampText}`
              : `|${label}⟩  ${(p * 100).toFixed(2)}%${ampText}`

            return (
              <g key={label} className="group">
                {/* full-height hover hit area */}
                <rect x={M.left + i * slot} y={M.top} width={slot} height={PLOT_H} fill="transparent" />
                <title>{tip}</title>
                {p > 0 && (
                  <rect x={x} y={y} width={barW} height={Math.max(h, 1.5)} rx="3"
                    fill="var(--accent)" />
                )}
                {/* Exact-probability reference, drawn over the sampled bar. */}
                {sampling && exact > 0 && (
                  <line
                    x1={M.left + i * slot + (slot - refW) / 2}
                    y1={yOf(exact)}
                    x2={M.left + i * slot + (slot + refW) / 2}
                    y2={yOf(exact)}
                    stroke="var(--accent-strong)"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                    strokeLinecap="round"
                  />
                )}
                {p > 0.005 && (
                  <text x={x + barW / 2} y={yOf(Math.max(p, exact)) - 7} textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--accent)">
                    {(p * 100).toFixed(0)}
                  </text>
                )}
                {/* X label */}
                <text
                  x={M.left + i * slot + slot / 2}
                  y={M.top + PLOT_H + 14}
                  textAnchor={rotate ? 'end' : 'middle'}
                  fontSize="11"
                  fontFamily="'JetBrains Mono', Consolas, monospace"
                  fill="var(--text-muted)"
                  transform={rotate ? `rotate(-45 ${M.left + i * slot + slot / 2} ${M.top + PLOT_H + 14})` : undefined}
                >
                  |{label}⟩
                </text>
              </g>
            )
          })}

          {/* X axis baseline */}
          <line x1={M.left} y1={M.top + PLOT_H} x2={M.left + plotW} y2={M.top + PLOT_H} stroke="var(--border)" strokeWidth="1.5" />
        </svg>
      </div>

      {canShowAllBasis && total > 16 && (
        <button onClick={() => setShowAll(s => !s)} className="cs-linkbtn mt-2">
          {showAll ? 'Show only populated states' : `Show all ${total} basis states`}
        </button>
      )}

      <p className="cs-caption">
        {sampling ? (
          <>
            Basis states along x, the share of {shots.toLocaleString()} shots along y. The
            dashed line is the exact probability, bars converge onto it as you raise the
            shot count. Hover a bar for its raw count.
          </>
        ) : (
          <>Basis states along x, measurement probability along y. Hover a bar for its amplitude and phase.</>
        )}
      </p>
    </div>
  )
}
