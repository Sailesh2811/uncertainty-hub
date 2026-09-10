// Small pill label. `tone` picks a semantic color; pass a raw `color` to tint
// with any hex (used for per-gate/section accents).
const TONES = {
  accent: 'bg-accent/15 text-accent',
  muted: 'bg-surface-muted text-text-muted',
}

export default function Badge({ tone = 'accent', color, className = '', children }) {
  const style = color ? { background: `${color}26`, color } : undefined
  return (
    <span
      className={`inline-flex items-center text-[10px] font-bold px-2 py-1 rounded-md uppercase tracking-wider ${color ? '' : TONES[tone] || TONES.accent} ${className}`}
      style={style}
    >
      {children}
    </span>
  )
}
