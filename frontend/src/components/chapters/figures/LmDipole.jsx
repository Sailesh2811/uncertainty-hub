import { useState } from 'react'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout.jsx'
import { svgStyle } from './deShared.js'
import { rabiFromField, intensityOfField, TAU, fmt } from '../../../lib/optics/lightMatter.js'

/**
 * Fig. the dipole coupling. A two-level atom (ground g, excited e, split by
 * ω0) in a light field of amplitude E0. The coupling is d·E0, and the Rabi
 * frequency Ω = dE0/ħ. The worked dipole is one electron charge times one
 * Bohr radius, d = e a0 = 8.48 × 10⁻³⁰ C m. The slider sets E0 on a
 * logarithmic scale; the readout gives Ω/2π and the intensity.
 */

const EA0 = 1.602176634e-19 * 5.29177210903e-11
const W = 260
const H = 130

export default function LmDipole() {
  const [logE, setLogE] = useState(3)
  const E0 = 10 ** logE
  const fR = rabiFromField(EA0, E0) / TAU
  const I = intensityOfField(E0)
  const fText = fR >= 1e9 ? `${fmt(fR / 1e9, 2)} GHz` : fR >= 1e6 ? `${fmt(fR / 1e6, 2)} MHz` : `${fmt(fR / 1e3, 2)} kHz`
  const iText = I >= 10 ? `${fmt(I / 10, 1)} mW/cm²` : `${fmt(I * 100, 2)} µW/cm²`
  const eText = E0 >= 1e3 ? `${fmt(E0 / 1e3, E0 >= 1e4 ? 0 : 1)} kV/m` : `${fmt(E0, 0)} V/m`
  const arrow = 18 + 10 * (logE - 1)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="E0" value={logE} min={1} max={5} step={0.5} onChange={setLogE} aria="Field amplitude, as a power of ten in volts per metre" show={() => eText} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(18)} role="img"
        aria-label={`A two-level atom in a field of ${eText}. With d = e a0 the Rabi frequency over 2 pi is ${fText}.`}>
        <line x1="40" y1="30" x2="120" y2="30" stroke="var(--text-primary)" strokeWidth="2" />
        <line x1="40" y1="100" x2="120" y2="100" stroke="var(--text-primary)" strokeWidth="2" />
        <text x="128" y="33" fontSize="10" fill="var(--text-primary)">|e⟩</text>
        <text x="128" y="103" fontSize="10" fill="var(--text-primary)">|g⟩</text>
        <line x1="60" y1="96" x2="60" y2="34" stroke="var(--text-muted)" strokeDasharray="3 3" />
        <text x="44" y="68" fontSize="9" fill="var(--text-muted)" textAnchor="end">ω0</text>
        <line x1="95" y1="96" x2="95" y2="36" stroke="var(--ch-accent)" strokeWidth="2.5" markerEnd="url(#lm-dip-arrow)" />
        <text x="100" y="68" fontSize="9" fill="var(--ch-accent)">Ω</text>
        <defs>
          <marker id="lm-dip-arrow" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
            <path d="M0 0 L6 3 L0 6 z" fill="var(--ch-accent)" />
          </marker>
        </defs>
        <rect x="170" y={65 - arrow / 2} width="60" height={arrow} rx="3" fill="var(--ch-accent)" opacity="0.15" stroke="var(--ch-accent)" />
        <text x="200" y="20" fontSize="9" textAnchor="middle" fill="var(--text-secondary)">field E0</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Ω/2π: <b>{fText}</b></span>
        <span>Intensity: <b>{iText}</b></span>
      </p>
      <SettledReadout text={`Field ${eText}: Rabi frequency over 2 pi ${fText}, intensity ${iText}.`} />
    </div>
  )
}
