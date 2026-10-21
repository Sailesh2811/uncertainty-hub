import { useEffect, useRef } from 'react'
import { animate } from 'animejs'
import { prefersReducedMotion } from '../prefersReducedMotion.js'

/**
 * The 2D companion to the 3D cryostat replica (HardwareStackBuilder.jsx) —
 * one horizontal band per slot, read like a simulation tool's own
 * field/monitor plot rather than a generic progress bar.
 *
 * Band width/opacity/color transition via plain CSS (see Runner.css) rather
 * than an imperative tween — a CSS transition on an SVG geometry attribute
 * animates correctly in the SVG's own user-space regardless of how the
 * <svg> itself is scaled by its container, which a CSS-pixel transform
 * would not.
 */

// Same four role tints regardless of which 3D view is paired with this
// plot — kept local now that only this file reads them.
const ROLE_COLOR = {
  // Chart series tokens, so the bands keep their contrast in both themes.
  cooling: 'var(--viz-1)',
  qubit: 'var(--viz-5)',
  control: 'var(--viz-4)',
  readout: 'var(--viz-3)',
}

const BAND_H = 30
const GAP = 12
const PLOT_W = 420
const LABEL_W = 108

export default function StackFieldPlot({ slots, placements }) {
  const svgRef = useRef(null)
  const wasAllCorrect = useRef(false)

  const allCorrect = slots.length > 0 && slots.every(s => placements[s.id] === s.correctComponent)

  useEffect(() => {
    if (allCorrect && !wasAllCorrect.current && svgRef.current && !prefersReducedMotion()) {
      animate(svgRef.current, { opacity: [0.55, 1], duration: 380, ease: 'outQuad' })
    }
    wasAllCorrect.current = allCorrect
  }, [allCorrect])

  const height = slots.length * (BAND_H + GAP) - GAP + 20

  return (
    <svg
      ref={svgRef}
      className="qr-hardware-plot"
      viewBox={`0 0 ${LABEL_W + PLOT_W + 56} ${height}`}
      role="img"
      aria-label="Live readout of the stack's placement confidence, one band per slot"
    >
      <text x="0" y="12" className="qr-hardware-plot-axis">Placement confidence</text>
      {slots.map((slot, i) => {
        const placedId = placements[slot.id]
        const correct = placedId === slot.correctComponent
        const wrong = Boolean(placedId) && !correct
        const y = 20 + i * (BAND_H + GAP)
        const base = ROLE_COLOR[slot.id] || 'var(--viz-6)'
        const fillColor = wrong ? 'var(--danger)' : base
        const fillWidth = placedId ? PLOT_W : PLOT_W * 0.14
        const state = correct ? 'MATCH' : wrong ? 'MISMATCH' : placedId ? '' : '·'
        return (
          <g key={slot.id}>
            <text x="0" y={y + BAND_H / 2 + 4} className="qr-hardware-plot-tick">{slot.label}</text>
            <rect x={LABEL_W} y={y} width={PLOT_W} height={BAND_H} rx="4" className="qr-hardware-plot-track" />
            <rect
              x={LABEL_W}
              y={y}
              width={fillWidth}
              height={BAND_H}
              rx="4"
              fill={fillColor}
              opacity={placedId ? (correct ? 0.85 : 0.55) : 0.22}
              className="qr-hardware-plot-fill"
            />
            <text
              x={LABEL_W + PLOT_W - 8}
              y={y + BAND_H / 2 + 4}
              textAnchor="end"
              className={`qr-hardware-plot-value${correct ? ' is-correct' : wrong ? ' is-wrong' : ''}`}
            >
              {state}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
