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
 * Section.Intro — the heading of one part of the lesson page: a short running
 * head naming the kind of material (lab, knowledge check), the title, and an
 * optional one-line instruction.
 *
 * `icon` and `accentColor` are still accepted so older callers keep working,
 * but neither is drawn. The tinted icon tile and the per-section hue were
 * decoration: hue means difficulty or state in this system, never category,
 * and the running head already says which kind of section this is.
 */
// eslint-disable-next-line no-unused-vars
export function SectionIntro({ icon, label, title, subtitle, accentColor, className = '', headingId, ...props }) {
  return (
    <header className={`section-intro ${className}`} {...props}>
      <div className="section-intro-row">
        <div className="section-intro-content">
          {label && <p className="section-intro-label">{label}</p>}
          <h2 className="section-intro-title" id={headingId}>{title}</h2>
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
