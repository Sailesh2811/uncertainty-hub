// Glassmorphism surface card used across the app. Optional accent-tinted header
// with a title/subtitle and an accent bar on the left.
//
//   <Panel accent="#B4C6D4" title="Circuit Composer" subtitle="Drag to place">
//     ...
//   </Panel>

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
    <div className={`soft-panel p-5 ${className}`}>
      {hasHeader && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          {title && (
            <div style={accent ? { borderLeft: `3px solid ${accent}`, paddingLeft: 12 } : undefined}>
              <h3 className="font-bold text-text-primary text-base leading-tight">{title}</h3>
              {subtitle && <p className="text-xs text-text-muted mt-0.5">{subtitle}</p>}
            </div>
          )}
          {actions}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </div>
  )
}
