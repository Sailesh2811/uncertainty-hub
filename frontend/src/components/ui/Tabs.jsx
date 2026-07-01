// Segmented tab bar used across the app. Pass a section accent ({accent, soft,
// ring}) so the active tab is tinted consistently. Comfortable padding keeps the
// label clear of the pill border.
//
//   <Tabs tabs={[{key:'a',label:'A',icon:Foo}]} value={v} onChange={setV} accent={SECTION.viz} />

export default function Tabs({ tabs, value, onChange, accent, className = '' }) {
  return (
    <div className={`inline-flex flex-wrap items-center gap-1 rounded-xl border border-border bg-surface-soft p-1 ${className}`}>
      {tabs.map(t => {
        const active = t.key === value
        const Icon = t.icon
        return (
          <button
            key={t.key}
            onClick={() => onChange(t.key)}
            aria-pressed={active}
            className={`inline-flex items-center gap-2 h-9 px-4 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
              active ? '' : 'text-text-secondary hover:bg-surface-muted hover:text-text-primary'
            }`}
            style={active && accent
              ? { background: accent.soft, color: accent.accent, boxShadow: `inset 0 0 0 1px ${accent.ring}` }
              : undefined}
          >
            {Icon && <Icon size={15} className="shrink-0" />}
            {t.label}
          </button>
        )
      })}
    </div>
  )
}
