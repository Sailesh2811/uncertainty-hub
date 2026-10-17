// A labelled surface for a group of lab controls or readouts: an inset sheet
// with a hairline, the 4px academic radius, and an optional title row.
//
//   <Panel title="Circuit Composer" subtitle="Drag to place" actions={...}>
//     ...
//   </Panel>
//
// `accent` (a colour) draws a thin rule beside the title. Pass a token, e.g.
// accent="var(--signal)", rather than a hex, so it follows the theme.

export default function Panel({
  accent,
  title,
  subtitle,
  actions,
  bodyClassName = '',
  className = '',
  children,
}) {
  const hasHeader = title || actions
  return (
    <section className={`soft-panel p-5 ${className}`}>
      {hasHeader && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          {title && (
            <div style={accent ? { borderLeft: `3px solid ${accent}`, paddingLeft: 12 } : undefined}>
              <h3 className="font-bold text-text-primary text-base leading-tight">{title}</h3>
              {subtitle && <p className="text-sm text-text-muted mt-0.5">{subtitle}</p>}
            </div>
          )}
          {actions}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  )
}
