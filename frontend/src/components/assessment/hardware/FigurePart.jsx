/**
 * A clickable part of a hand-drawn SVG figure — shared by QpuStackFigure.jsx
 * and TransmonFigure.jsx so the part mechanics (state classes, the hit
 * target, the numbered badge, and `key={state}` on the inner group so its CSS
 * `animation` restarts on every answer change instead of running once and
 * going stale) live in one place rather than being copied per figure.
 *
 * The figure is a pointer shortcut, not the keyboard path. Its root is
 * role="img" (which makes every child presentational), and the slot list
 * beside it offers the same actions as real, named buttons, so the parts are
 * not focusable: tab stops a screen reader cannot name are worse than none.
 */
export default function FigurePart({
  role, state, hover, armable, hitBox, badge, num, label, onClick, onHover, children,
}) {
  const className = [
    'qh-part',
    `is-${state}`,
    hover ? 'is-hover' : '',
    armable && state === 'empty' ? 'is-armable' : '',
  ].filter(Boolean).join(' ')

  return (
    <g
      className={className}
      onClick={onClick}
      onMouseEnter={() => onHover(role)}
      onMouseLeave={() => onHover(null)}
    >
      <rect className="qh-hit" x={hitBox.x} y={hitBox.y} width={hitBox.w} height={hitBox.h} />
      <g className="qh-glow" key={state}>{children}</g>
      <circle className="qh-label-badge" cx={badge.x} cy={badge.y} r="7" />
      <text className="qh-label-num" x={badge.x} y={badge.y + 0.5}>{num}</text>
      <text className="qh-label-text" x={badge.x + 12} y={badge.y + 3}>{label}</text>
    </g>
  )
}
