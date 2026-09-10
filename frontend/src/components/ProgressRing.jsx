/**
 * A circular progress meter.
 *
 * A ring rather than a bar wherever the figure is the object rather than a
 * strip under one: the dashboard's rank and its four tracks are each a whole
 * thing at a glance, and five stacked bars read as a settings page.
 *
 * The arc is one stroked circle with a dash offset, not two arcs or a path, so
 * there is no seam at 0% and nothing to recompute per frame. It starts at
 * twelve o'clock because a meter that begins at three reads as already part
 * way along.
 *
 * Colour comes from the caller through `--_ring`, so a track passes its own
 * token and the ring stays theme-agnostic — no colour value is written here.
 */
// The class is `meter-ring`, not `ring`: Tailwind owns `ring` as a utility and
// paints a 1px box shadow around whatever carries it, which framed every ring on
// the page in a square.
export default function ProgressRing({
  value = 0,
  size = 64,
  thickness = 5,
  className = '',
  label,
  children,
}) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0))
  const r = (size - thickness) / 2
  const circumference = 2 * Math.PI * r

  return (
    <div
      className={`meter-ring ${className}`.trim()}
      style={{ '--_ring-size': `${size}px` }}
      role={label ? 'img' : undefined}
      aria-label={label}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          className="meter-ring-track"
          cx={size / 2} cy={size / 2} r={r}
          fill="none" strokeWidth={thickness}
        />
        <circle
          className="meter-ring-arc"
          cx={size / 2} cy={size / 2} r={r}
          fill="none" strokeWidth={thickness} strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct / 100)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      {children != null && <span className="meter-ring-face">{children}</span>}
    </div>
  )
}
