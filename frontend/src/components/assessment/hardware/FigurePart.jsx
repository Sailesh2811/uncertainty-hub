/**
 * A real, clickable/focusable part of a hand-drawn SVG figure — shared by
 * QpuStackFigure.jsx and TransmonFigure.jsx so the interactive-part
 * mechanics (state classes, the hit target, the numbered badge, keyboard
 * activation, and — the thing that actually matters — `key={state}` on the
 * inner group so its CSS `animation` restarts on every answer change
 * instead of running once and going stale) live in one place rather than
 * being copied per figure.
 */
export default function FigurePart({
  role, slotLabel, state, hover, armable, hitBox, badge, num, label, onClick, onHover, children,
}) {
  const className = [
    'qh-part',
    `is-${state}`,
    hover ? 'is-hover' : '',
    armable && state === 'empty' ? 'is-armable' : '',
  ].filter(Boolean).join(' ')

  function handleKeyDown(e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onClick()
    }
  }

  return (
    <g
      className={className}
      onClick={onClick}
      onMouseEnter={() => onHover(role)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(role)}
      onBlur={() => onHover(null)}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-label={`${slotLabel || label} — ${state === 'empty' ? 'empty' : state}`}
    >
      <rect className="qh-hit" x={hitBox.x} y={hitBox.y} width={hitBox.w} height={hitBox.h} />
      <g className="qh-glow" key={state}>{children}</g>
      <circle className="qh-label-badge" cx={badge.x} cy={badge.y} r="7" />
      <text className="qh-label-num" x={badge.x} y={badge.y + 0.5}>{num}</text>
      <text className="qh-label-text" x={badge.x + 12} y={badge.y + 3}>{label}</text>
    </g>
  )
}
