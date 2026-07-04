/**
 * Ambient quantum illustrations for the About page backdrop.
 *
 * A library of crisp, line-art SVG motifs — quantum circuits, Bloch spheres,
 * photonic chips, Mach-Zehnder interferometers, interference waveforms, and
 * atoms — scattered down the page in the empty side gutters and section gaps.
 *
 * Purely decorative: rendered inside an aria-hidden, pointer-events:none layer.
 * Each motif is kept very faint (see `.qmotif` in index.css) so it textures the
 * empty space without competing with the content. Stroke colour is inherited
 * via `currentColor`, driven per-motif by the `--_c` variable.
 */

const S = { fill: 'none', stroke: 'currentColor', vectorEffect: 'non-scaling-stroke' }

// ── Quantum circuit fragment: wires, an H gate, and a CNOT ──
function Circuit() {
  return (
    <svg viewBox="0 0 140 90" strokeWidth="2">
      <line x1="6" y1="24" x2="134" y2="24" {...S} />
      <line x1="6" y1="66" x2="134" y2="66" {...S} />
      {/* H gate */}
      <rect x="26" y="12" width="24" height="24" rx="3" {...S} />
      <path d="M33 18v12M45 18v12M33 24h12" {...S} strokeWidth="1.6" />
      {/* CNOT */}
      <circle cx="92" cy="24" r="4" fill="currentColor" stroke="none" />
      <line x1="92" y1="24" x2="92" y2="66" {...S} />
      <circle cx="92" cy="66" r="9" {...S} />
      <line x1="92" y1="57" x2="92" y2="75" {...S} strokeWidth="1.6" />
      <line x1="83" y1="66" x2="101" y2="66" {...S} strokeWidth="1.6" />
      {/* second gate on lower wire */}
      <rect x="112" y="54" width="24" height="24" rx="3" {...S} />
    </svg>
  )
}

// ── Bloch sphere with a state vector ──
function Bloch() {
  return (
    <svg viewBox="0 0 92 92" strokeWidth="1.8">
      <circle cx="46" cy="46" r="38" {...S} />
      <ellipse cx="46" cy="46" rx="38" ry="13" {...S} strokeWidth="1.3" />
      <ellipse cx="46" cy="46" rx="13" ry="38" {...S} strokeWidth="1.3" />
      <line x1="46" y1="46" x2="70" y2="24" {...S} />
      <circle cx="70" cy="24" r="3.5" fill="currentColor" stroke="none" />
      <line x1="46" y1="8" x2="46" y2="84" {...S} strokeWidth="1" strokeDasharray="3 4" />
    </svg>
  )
}

// ── Photonic chip: waveguides, ring resonators, coupler ──
function Chip() {
  return (
    <svg viewBox="0 0 150 100" strokeWidth="1.8">
      <rect x="6" y="10" width="138" height="80" rx="8" {...S} />
      {/* I/O pins */}
      <path d="M0 30h6M0 50h6M0 70h6M144 30h6M144 50h6M144 70h6" {...S} strokeWidth="1.4" />
      {/* waveguides */}
      <path d="M14 34c26 0 26 16 52 16s26-16 52-16" {...S} />
      <path d="M14 66c26 0 26-16 52-16" {...S} />
      {/* ring resonators */}
      <circle cx="66" cy="50" r="8" {...S} strokeWidth="1.4" />
      <circle cx="110" cy="60" r="7" {...S} strokeWidth="1.4" />
      <path d="M100 74h36" {...S} />
      {/* contact pads */}
      <rect x="118" y="20" width="18" height="12" rx="2" {...S} strokeWidth="1.2" />
    </svg>
  )
}

// ── Mach-Zehnder interferometer / beam splitters ──
function Interferometer() {
  return (
    <svg viewBox="0 0 150 80" strokeWidth="1.8">
      <path d="M6 22h30l16 18 16-18h30" {...S} />
      <path d="M6 58h30l16-18" {...S} />
      <path d="M68 40l16 18h30" {...S} />
      {/* beam splitters (45°) */}
      <line x1="30" y1="14" x2="42" y2="30" {...S} strokeWidth="2.6" />
      <line x1="108" y1="14" x2="120" y2="30" {...S} strokeWidth="2.6" />
      {/* phase shifter */}
      <rect x="60" y="14" width="16" height="12" rx="2" {...S} strokeWidth="1.4" />
      {/* detector */}
      <path d="M114 52a10 10 0 0 1 10 10h-10z" {...S} strokeWidth="1.4" />
    </svg>
  )
}

// ── Interference waveform (superposed sines) ──
function Wave() {
  return (
    <svg viewBox="0 0 150 60" strokeWidth="1.8">
      <path d="M4 30q9-22 18 0t18 0 18 0 18 0 18 0 18 0 18 0" {...S} />
      <path d="M4 30q13 20 26 0t26 0 26 0 26 0" {...S} strokeWidth="1.3" strokeDasharray="4 4" />
    </svg>
  )
}

// ── Atom with electron orbits ──
function Atom() {
  return (
    <svg viewBox="0 0 88 88" strokeWidth="1.6">
      <circle cx="44" cy="44" r="5" fill="currentColor" stroke="none" />
      <ellipse cx="44" cy="44" rx="38" ry="15" {...S} />
      <ellipse cx="44" cy="44" rx="38" ry="15" {...S} transform="rotate(60 44 44)" />
      <ellipse cx="44" cy="44" rx="38" ry="15" {...S} transform="rotate(120 44 44)" />
      <circle cx="82" cy="44" r="3" fill="currentColor" stroke="none" />
      <circle cx="25" cy="14" r="3" fill="currentColor" stroke="none" />
    </svg>
  )
}

// ── Braket / measurement meter ──
function Meter() {
  return (
    <svg viewBox="0 0 80 70" strokeWidth="1.8">
      <rect x="8" y="10" width="64" height="50" rx="6" {...S} />
      <path d="M20 46a20 20 0 0 1 40 0" {...S} strokeWidth="1.5" />
      <line x1="40" y1="46" x2="56" y2="24" {...S} strokeWidth="2.2" />
      <circle cx="40" cy="46" r="3" fill="currentColor" stroke="none" />
    </svg>
  )
}

// ── Photon: a wavepacket squiggle ending in an arrowhead ──
function Photon() {
  return (
    <svg viewBox="0 0 150 50" strokeWidth="2">
      <path d="M6 25q9-15 18 0t18 0 18 0 18 0 18 0 18 0" {...S} />
      <path d="M124 18l12 7-12 7" {...S} strokeWidth="1.8" />
    </svg>
  )
}

// ── Electron orbiting a nucleus ──
function Electron() {
  return (
    <svg viewBox="0 0 92 92" strokeWidth="1.6">
      <circle cx="46" cy="46" r="4" fill="currentColor" stroke="none" />
      <ellipse cx="46" cy="46" rx="40" ry="16" {...S} transform="rotate(-25 46 46)" />
      <circle cx="80" cy="30" r="4.5" fill="currentColor" stroke="none" />
      <circle cx="80" cy="30" r="9" {...S} strokeWidth="1.1" strokeDasharray="2 3" />
    </svg>
  )
}

// ── Entangled pair: two particles joined by a wavy correlation link ──
function Entangle() {
  return (
    <svg viewBox="0 0 150 60" strokeWidth="1.8">
      <circle cx="20" cy="30" r="11" {...S} />
      <circle cx="130" cy="30" r="11" {...S} />
      <circle cx="20" cy="30" r="3.5" fill="currentColor" stroke="none" />
      <circle cx="130" cy="30" r="3.5" fill="currentColor" stroke="none" />
      <path d="M33 30q10-12 21 0t21 0 21 0 21 0" {...S} strokeWidth="1.4" strokeDasharray="1 4" />
    </svg>
  )
}

// ── Graduation cap — the "learning" motif ──
function GradCap() {
  return (
    <svg viewBox="0 0 120 92" strokeWidth="1.8">
      <path d="M60 16 112 38 60 60 8 38z" {...S} />
      <path d="M30 47v20c0 6 60 6 60 0V47" {...S} strokeWidth="1.5" />
      <path d="M112 38v22" {...S} strokeWidth="1.5" />
      <circle cx="112" cy="64" r="3.5" fill="currentColor" stroke="none" />
    </svg>
  )
}

// ── Atomic energy levels with an absorption/emission transition ──
function EnergyLevels() {
  return (
    <svg viewBox="0 0 120 104" strokeWidth="1.8">
      <line x1="16" y1="88" x2="104" y2="88" {...S} />
      <line x1="16" y1="60" x2="104" y2="60" {...S} strokeWidth="1.5" />
      <line x1="16" y1="38" x2="104" y2="38" {...S} strokeWidth="1.3" />
      <line x1="16" y1="22" x2="104" y2="22" {...S} strokeWidth="1.1" />
      <line x1="44" y1="88" x2="44" y2="38" {...S} strokeWidth="1.6" />
      <path d="M38 46l6-8 6 8" {...S} strokeWidth="1.6" />
      <line x1="78" y1="38" x2="78" y2="88" {...S} strokeWidth="1.6" strokeDasharray="3 3" />
      <path d="M72 80l6 8 6-8" {...S} strokeWidth="1.6" />
    </svg>
  )
}

// ── Spin: a precessing spin arrow with a circulation ring ──
function Spin() {
  return (
    <svg viewBox="0 0 92 92" strokeWidth="1.8">
      <ellipse cx="46" cy="52" rx="30" ry="11" {...S} strokeWidth="1.4" />
      <path d="M70 46a30 11 0 0 1-6 12" {...S} strokeWidth="1.6" />
      <path d="M62 54l2 8 7-4" {...S} strokeWidth="1.6" />
      <line x1="46" y1="78" x2="46" y2="14" {...S} />
      <path d="M39 26l7-12 7 12" {...S} />
    </svg>
  )
}

const MOTIF = {
  Circuit, Bloch, Chip, Interferometer, Wave, Atom, Meter,
  Photon, Electron, Entangle, GradCap, EnergyLevels, Spin,
}

/** Render a single named motif — reused as a faint watermark inside cards. */
export function MotifIcon({ name }) {
  const M = MOTIF[name]
  return M ? <M /> : null
}

// teal / orange / violet, matching the drifting orbs
const C = {
  teal: '#14b8a6',
  orange: '#fb923c',
  violet: '#a855f7',
}

// Scattered layout down the full height of the page. Positions favour the
// empty side gutters (content is a centered column) plus a few in section
// gaps. `hideSm` drops a motif on narrow screens where gutters vanish.
const LAYOUT = [
  { t: 'Chip', top: '4%', left: '3%', size: 168, rot: -8, c: 'teal', dur: 15, hideSm: true },
  { t: 'Bloch', top: '11%', left: '90%', size: 96, rot: 10, c: 'orange', dur: 13 },
  { t: 'Wave', top: '20%', left: '6%', size: 150, rot: 0, c: 'violet', dur: 17, hideSm: true },
  { t: 'Circuit', top: '27%', left: '86%', size: 158, rot: 6, c: 'teal', dur: 16, hideSm: true },
  { t: 'Atom', top: '35%', left: '4%', size: 104, rot: 0, c: 'orange', dur: 19 },
  { t: 'Interferometer', top: '44%', left: '88%', size: 168, rot: -6, c: 'violet', dur: 15, hideSm: true },
  { t: 'Meter', top: '52%', left: '8%', size: 92, rot: -10, c: 'teal', dur: 14 },
  { t: 'Bloch', top: '60%', left: '91%', size: 100, rot: -12, c: 'violet', dur: 18 },
  { t: 'Circuit', top: '68%', left: '3%', size: 160, rot: -5, c: 'orange', dur: 16, hideSm: true },
  { t: 'Chip', top: '77%', left: '87%', size: 160, rot: 7, c: 'teal', dur: 15, hideSm: true },
  { t: 'Wave', top: '85%', left: '5%', size: 140, rot: 0, c: 'orange', dur: 17, hideSm: true },
  { t: 'Atom', top: '92%', left: '89%', size: 108, rot: 0, c: 'teal', dur: 20 },
  { t: 'Interferometer', top: '15%', left: '46%', size: 150, rot: 3, c: 'teal', dur: 21, hideSm: true },
  { t: 'Meter', top: '73%', left: '48%', size: 88, rot: 8, c: 'violet', dur: 19, hideSm: true },

  // ── Edge motifs: pinned to the very edges so they peek in from off-page ──
  { t: 'Circuit', top: '8%', left: '0%', size: 150, rot: -14, c: 'violet', dur: 18, hideSm: true },
  { t: 'Chip', top: '31%', left: '100%', size: 172, rot: 12, c: 'orange', dur: 16, hideSm: true },
  { t: 'Interferometer', top: '48%', left: '0%', size: 158, rot: 10, c: 'teal', dur: 20, hideSm: true },
  { t: 'Bloch', top: '64%', left: '100%', size: 112, rot: 0, c: 'orange', dur: 17 },
  { t: 'Wave', top: '82%', left: '100%', size: 150, rot: 0, c: 'violet', dur: 19, hideSm: true },
  { t: 'Atom', top: '2%', left: '100%', size: 100, rot: 0, c: 'teal', dur: 21 },
  { t: 'Meter', top: '96%', left: '2%', size: 92, rot: -8, c: 'orange', dur: 15 },

  // ── A few more in the mid-column gaps for denser texture ──
  { t: 'Bloch', top: '40%', left: '52%', size: 92, rot: -6, c: 'orange', dur: 22, hideSm: true },
  { t: 'Wave', top: '58%', left: '44%', size: 132, rot: 0, c: 'teal', dur: 18, hideSm: true },
  { t: 'Circuit', top: '89%', left: '50%', size: 150, rot: 4, c: 'violet', dur: 17, hideSm: true },

  // ── New learning / electron / photon motifs woven in ──
  { t: 'Electron', top: '6%', left: '48%', size: 96, rot: 0, c: 'teal', dur: 20, hideSm: true },
  { t: 'Photon', top: '24%', left: '2%', size: 140, rot: -6, c: 'orange', dur: 15, hideSm: true },
  { t: 'Entangle', top: '38%', left: '92%', size: 150, rot: 8, c: 'violet', dur: 18, hideSm: true },
  { t: 'GradCap', top: '55%', left: '2%', size: 112, rot: -7, c: 'orange', dur: 21, hideSm: true },
  { t: 'EnergyLevels', top: '70%', left: '94%', size: 104, rot: 5, c: 'teal', dur: 19, hideSm: true },
  { t: 'Spin', top: '86%', left: '46%', size: 92, rot: 0, c: 'violet', dur: 17, hideSm: true },
  { t: 'Photon', top: '92%', left: '54%', size: 132, rot: 4, c: 'teal', dur: 16, hideSm: true },
]

// ── Global ambient layer: a lighter scatter that textures every page's
// background. Fixed to the content area so it stays put while the page scrolls.
const AMBIENT = [
  { t: 'Circuit', top: '7%', left: '4%', size: 150, rot: -8, c: 'teal', dur: 20 },
  { t: 'Bloch', top: '16%', left: '88%', size: 92, rot: 8, c: 'orange', dur: 18 },
  { t: 'Photon', top: '30%', left: '2%', size: 140, rot: -5, c: 'violet', dur: 16 },
  { t: 'Electron', top: '44%', left: '92%', size: 96, rot: 0, c: 'teal', dur: 22 },
  { t: 'Chip', top: '58%', left: '3%', size: 160, rot: 7, c: 'orange', dur: 19 },
  { t: 'Entangle', top: '70%', left: '90%', size: 150, rot: -6, c: 'violet', dur: 17 },
  { t: 'EnergyLevels', top: '84%', left: '5%', size: 104, rot: 4, c: 'teal', dur: 21 },
  { t: 'Interferometer', top: '92%', left: '86%', size: 158, rot: -8, c: 'orange', dur: 18 },
  { t: 'Spin', top: '4%', left: '52%', size: 88, rot: 0, c: 'violet', dur: 23, hideSm: true },
  { t: 'Wave', top: '38%', left: '48%', size: 130, rot: 0, c: 'teal', dur: 20, hideSm: true },
  { t: 'GradCap', top: '64%', left: '50%', size: 104, rot: -6, c: 'orange', dur: 19, hideSm: true },
  { t: 'Atom', top: '24%', left: '46%', size: 96, rot: 0, c: 'violet', dur: 24, hideSm: true },
]

/**
 * Ambient quantum-motif backdrop rendered once in the app shell so every page
 * carries the same faint texture. Kept even lighter than the About-page set.
 */
export function AmbientMotifs() {
  return (
    <div className="qmotifs qmotifs--ambient" aria-hidden="true">
      {AMBIENT.map((m, i) => {
        const Motif = MOTIF[m.t]
        return (
          <span
            key={i}
            className={`qmotif${m.hideSm ? ' qmotif--sm-hide' : ''}`}
            style={{
              top: m.top,
              left: m.left,
              width: m.size,
              color: C[m.c],
              '--_rot': `${m.rot}deg`,
              animationDuration: `${m.dur}s`,
              animationDelay: `${-(i * 1.7).toFixed(1)}s`,
            }}
          >
            <Motif />
          </span>
        )
      })}
    </div>
  )
}

export default function QuantumMotifs() {
  return (
    <div className="qmotifs" aria-hidden="true">
      {LAYOUT.map((m, i) => {
        const Motif = MOTIF[m.t]
        return (
          <span
            key={i}
            className={`qmotif${m.hideSm ? ' qmotif--sm-hide' : ''}`}
            style={{
              top: m.top,
              left: m.left,
              width: m.size,
              color: C[m.c],
              '--_rot': `${m.rot}deg`,
              animationDuration: `${m.dur}s`,
              animationDelay: `${-(i * 1.3).toFixed(1)}s`,
            }}
          >
            <Motif />
          </span>
        )
      })}
    </div>
  )
}
