// A single headline metric: accent icon tile + large value + caption label.
export default function StatCard({ icon: Icon, value, label, accent, highlight, highlightColor, highlightSoft, highlightRing, wide }) {
  return (
    <div
      className="flex items-center gap-3 rounded-2xl border border-border/70 bg-surface-soft px-4 py-3.5 transition-colors hover:border-border-hover"
      style={highlight ? { background: highlightSoft, boxShadow: `inset 0 0 0 1px ${highlightRing}` } : undefined}
    >
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        style={{ background: `${accent}1a`, boxShadow: `inset 0 0 0 1px ${accent}33` }}
      >
        <Icon size={18} style={{ color: accent }} />
      </span>

      <div className="min-w-0">
        <div
          className={`font-extrabold text-text-primary leading-none truncate tabular-nums ${wide ? 'text-lg' : 'text-2xl'}`}
          title={typeof value === 'string' ? value : undefined}
          style={highlight ? { color: highlightColor } : undefined}
        >
          {value}
        </div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mt-1.5">{label}</div>
      </div>
    </div>
  )
}
