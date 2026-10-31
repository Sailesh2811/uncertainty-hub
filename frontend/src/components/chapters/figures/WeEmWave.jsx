import { useState } from 'react'
import { bFromE, intensity } from '../../../lib/toolkit/waveEquation.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - a plane electromagnetic wave travelling along z.
 *
 * Drawn in an oblique view: E oscillates up and down (x), B oscillates in and
 * out (y, drawn on a slant), both along the direction of travel z, in phase,
 * at right angles to each other and to z. The slider sets the field
 * amplitude E0; the readout gives B0 = E0/c and the intensity ½cε0E0².
 */

const W = 300
const H = 160
const Z0 = 30
const Z1 = 280
const MID = 85
const svgStyle = { maxWidth: '22rem', display: 'block', margin: '0 auto', width: '100%' }
const zs = Array.from({ length: 121 }, (_, i) => Z0 + ((Z1 - Z0) * i) / 120)
const phase = (z) => (2 * Math.PI * 2 * (z - Z0)) / (Z1 - Z0)

function sig(v, unit) {
  if (v >= 1e3) return `${(v / 1e3).toFixed(2)} k${unit}`
  if (v >= 1) return `${v.toFixed(2)} ${unit}`
  if (v >= 1e-3) return `${(v * 1e3).toFixed(2)} m${unit}`
  return `${(v * 1e6).toFixed(3)} µ${unit}`
}

export default function WeEmWave() {
  const [E0, setE0] = useState(100)
  const B0 = bFromE(E0)
  const I = intensity(E0)
  const ePath = zs.map((z, i) => `${i ? 'L' : 'M'} ${z.toFixed(1)} ${(MID - 45 * Math.cos(phase(z))).toFixed(1)}`).join(' ')
  // B along y, drawn on a 30 degree slant: (cos 30°, sin 30°) per unit.
  const bPath = zs.map((z, i) => {
    const b = 34 * Math.cos(phase(z))
    return `${i ? 'L' : 'M'} ${(z - b * 0.866 * 0.5).toFixed(1)} ${(MID + b * 0.5).toFixed(1)}`
  }).join(' ')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>E0 (V/m)</span>
          <input type="range" min="10" max="1000" step="10" value={E0} onChange={(e) => setE0(Number(e.target.value))}
            aria-label="Electric field amplitude in volts per metre" aria-valuetext={`${E0} V/m`} />
          <b>{E0}</b>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle} role="img"
        aria-label="A plane wave along z: the electric field oscillates vertically, the magnetic field horizontally across, in phase and at right angles.">
        <line x1={Z0 - 10} y1={MID} x2={Z1 + 8} y2={MID} stroke="var(--border-strong)" />
        <text x={Z1 + 10} y={MID + 3} fontSize="10" fill="var(--text-secondary)">z</text>
        <path d={ePath} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={bPath} fill="none" stroke="var(--signal)" strokeWidth="1.6" strokeDasharray="5 3" />
        <text x={Z0} y={MID - 50} fontSize="10" fill="var(--ch-accent-text)">E</text>
        <text x={Z0 - 22} y={MID + 26} fontSize="10" fill="var(--signal)">B</text>
        <text x={W - 6} y={H - 8} fontSize="9" textAnchor="end" fill="var(--text-muted)">E ⟂ B ⟂ z, in phase</text>
      </svg>
      <p className="fig-dm-readout">
        <span>B0 = E0/c: <b>{sig(B0, 'T')}</b></span>
        <span>Intensity ½cε0E0²: <b>{sig(I, 'W/m²')}</b></span>
      </p>
      <SettledReadout text={`E0 ${E0} volts per metre: B0 ${sig(B0, 'tesla')}, intensity ${sig(I, 'watts per square metre')}.`} />
    </div>
  )
}
