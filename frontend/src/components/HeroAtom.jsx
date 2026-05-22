/**
 * HeroAtom — Animated quantum atom illustration for the home hero.
 * Pure SVG + CSS animations. No dependencies.
 */
export default function HeroAtom() {
  return (
    <div className="hero-atom-wrapper">
      <svg viewBox="0 0 280 280" className="hero-atom-svg" aria-hidden="true">
        {/* Outer glow */}
        <defs>
          <radialGradient id="atom-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.12" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="140" cy="140" r="130" fill="url(#atom-glow)" />

        {/* Orbit rings */}
        <ellipse cx="140" cy="140" rx="110" ry="40" className="hero-atom-orbit hero-atom-orbit--1" />
        <ellipse cx="140" cy="140" rx="110" ry="40" className="hero-atom-orbit hero-atom-orbit--2" />
        <ellipse cx="140" cy="140" rx="110" ry="40" className="hero-atom-orbit hero-atom-orbit--3" />

        {/* Nucleus */}
        <circle cx="140" cy="140" r="12" className="hero-atom-nucleus" />
        <circle cx="140" cy="140" r="6" className="hero-atom-nucleus-inner" />

        {/* Electrons */}
        <circle r="5" className="hero-atom-electron hero-atom-electron--1">
          <animateMotion dur="4s" repeatCount="indefinite" rotate="auto">
            <mpath href="#orbit-path-1" />
          </animateMotion>
        </circle>
        <circle r="5" className="hero-atom-electron hero-atom-electron--2">
          <animateMotion dur="5s" repeatCount="indefinite" rotate="auto">
            <mpath href="#orbit-path-2" />
          </animateMotion>
        </circle>
        <circle r="4" className="hero-atom-electron hero-atom-electron--3">
          <animateMotion dur="6s" repeatCount="indefinite" rotate="auto">
            <mpath href="#orbit-path-3" />
          </animateMotion>
        </circle>

        {/* Hidden motion paths (matching the visible orbits) */}
        <path id="orbit-path-1" d="M 30,140 A 110,40 0 1,1 30,140.01" fill="none" className="hero-atom-motion-path--1" />
        <path id="orbit-path-2" d="M 30,140 A 110,40 0 1,1 30,140.01" fill="none" className="hero-atom-motion-path--2" />
        <path id="orbit-path-3" d="M 30,140 A 110,40 0 1,1 30,140.01" fill="none" className="hero-atom-motion-path--3" />

        {/* Decorative dots at axis intersections */}
        <circle cx="140" cy="98" r="2" fill="var(--accent)" opacity="0.3" />
        <circle cx="140" cy="182" r="2" fill="var(--accent)" opacity="0.3" />
        <circle cx="60" cy="140" r="1.5" fill="var(--cta)" opacity="0.25" />
        <circle cx="220" cy="140" r="1.5" fill="var(--cta)" opacity="0.25" />
      </svg>
    </div>
  )
}
