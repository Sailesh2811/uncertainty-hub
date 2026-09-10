import { createElement } from 'react'

/**
 * Section.Shell — Standard container for major UI sections.
 */
export function SectionShell({ children, className = '', style, ...props }) {
  return (
    <section className={`section-shell ${className}`} style={style} {...props}>
      {children}
    </section>
  )
}

/**
 * Section.Intro — Standard header with icon, label, title, and optional subtitle.
 */
export function SectionIntro({ icon, label, title, subtitle, accentColor, className = '', ...props }) {
  const color = accentColor || 'var(--accent)'

  return (
    <header className={`section-intro ${className}`} {...props}>
      <div className="section-intro-row">
        {icon && (
          <div
            className="section-intro-icon"
            style={{
              background: `color-mix(in srgb, ${color} 10%, transparent)`,
              border: `1px solid color-mix(in srgb, ${color} 25%, transparent)`,
            }}
          >
            {createElement(icon, { size: 18, color })}
          </div>
        )}
        <div className="section-intro-content">
          <p className="section-intro-label" style={{ color }}>{label}</p>
          <h2 className="section-intro-title">{title}</h2>
          {subtitle && (
            <p className="section-intro-subtitle">{subtitle}</p>
          )}
        </div>
      </div>
      <div className="section-intro-divider" />
    </header>
  )
}

const Section = {
  Shell: SectionShell,
  Intro: SectionIntro,
}

export default Section
