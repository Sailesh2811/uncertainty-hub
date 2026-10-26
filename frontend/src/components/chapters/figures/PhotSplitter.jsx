import { useState } from 'react'
import { beamSplitter, phaseShifter, matMul, reflectivity, abs2 } from '../../../lib/quantum/photonics.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - one beam splitter and one phase shifter acting on two modes.
 *
 * One photon enters mode a. The splitter B(θ) sends it to a with amplitude
 * cos θ and to b with amplitude sin θ; a phase shifter on b then multiplies
 * that amplitude by e^{iφ}. The figure prints the 2 by 2 matrix and the
 * detection probabilities, which the phase does not change.
 */

const fmt = (z) => {
  const re = Math.abs(z[0]) < 5e-4 ? 0 : z[0]
  const im = Math.abs(z[1]) < 5e-4 ? 0 : z[1]
  const s = (v) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}`
  if (im === 0) return s(re)
  if (re === 0) return `${s(im)}i`
  return `${s(re)} ${im < 0 ? '−' : '+'} ${Math.abs(im).toFixed(2)}i`
}

export default function PhotSplitter() {
  const [deg, setDeg] = useState(45)
  const [phiDeg, setPhiDeg] = useState(0)
  const theta = (deg * Math.PI) / 180
  const phi = (phiDeg * Math.PI) / 180
  const U = matMul(phaseShifter(phi), beamSplitter(theta))
  const R = reflectivity(theta)
  const pa = abs2(U[0][0])
  const pb = abs2(U[1][0])

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Splitter θ</span>
          <input type="range" min="0" max="90" step="1" value={deg} onChange={(e) => setDeg(Number(e.target.value))}
            aria-label="Beam splitter angle theta" aria-valuetext={`${deg} degrees`} />
          <b>{deg}°</b>
        </label>
        <label className="fig-dm-slider">
          <span>Phase φ</span>
          <input type="range" min="0" max="360" step="5" value={phiDeg} onChange={(e) => setPhiDeg(Number(e.target.value))}
            aria-label="Phase phi on mode b" aria-valuetext={`${phiDeg} degrees`} />
          <b>{phiDeg}°</b>
        </label>
      </div>

      <svg viewBox="0 0 300 150" style={{ maxWidth: '24rem', display: 'block', marginInline: 'auto' }} role="img"
        aria-label={`A photon enters mode a. Reflectivity ${R.toFixed(2)}. It leaves in a with probability ${pa.toFixed(2)} and in b with probability ${pb.toFixed(2)}.`}>
        <line x1="20" y1="40" x2="130" y2="40" stroke="var(--ch-accent)" strokeWidth={2} />
        <line x1="20" y1="110" x2="130" y2="110" stroke="var(--border)" strokeWidth={2} />
        <text x="20" y="32" fontSize="10" fill="var(--text-secondary)">a: one photon</text>
        <text x="20" y="128" fontSize="10" fill="var(--text-muted)">b: empty</text>
        <path d="M130,40 C150,40 150,75 160,75 C170,75 170,40 190,40" fill="none" stroke="var(--ch-accent)" strokeWidth={1 + 3 * pa} opacity={0.35 + 0.65 * pa} />
        <path d="M130,40 C150,40 150,75 160,75 C170,75 170,110 190,110" fill="none" stroke="var(--ch-accent)" strokeWidth={1 + 3 * pb} opacity={0.35 + 0.65 * pb} />
        <rect x="150" y="55" width="20" height="40" fill="var(--surface-soft)" stroke="var(--text-secondary)" />
        <text x="160" y="50" fontSize="9" textAnchor="middle" fill="var(--text-muted)">B(θ)</text>
        <rect x="205" y="98" width="24" height="24" fill="var(--surface-soft)" stroke="var(--text-secondary)" />
        <text x="217" y="114" fontSize="9" textAnchor="middle" fill="var(--text-secondary)">φ</text>
        <line x1="190" y1="40" x2="260" y2="40" stroke="var(--ch-accent)" strokeWidth={1 + 3 * pa} opacity={0.35 + 0.65 * pa} />
        <line x1="190" y1="110" x2="205" y2="110" stroke="var(--ch-accent)" strokeWidth={1 + 3 * pb} opacity={0.35 + 0.65 * pb} />
        <line x1="229" y1="110" x2="260" y2="110" stroke="var(--ch-accent)" strokeWidth={1 + 3 * pb} opacity={0.35 + 0.65 * pb} />
        <circle cx="268" cy="40" r="8" fill="var(--signal)" opacity={0.2 + 0.8 * pa} />
        <circle cx="268" cy="110" r="8" fill="var(--signal)" opacity={0.2 + 0.8 * pb} />
        <text x="268" y="62" fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{pa.toFixed(2)}</text>
        <text x="268" y="138" fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{pb.toFixed(2)}</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Reflectivity R = sin²θ: <b>{R.toFixed(3)}</b></span>
        <span>Matrix: <b>[{fmt(U[0][0])}, {fmt(U[0][1])}; {fmt(U[1][0])}, {fmt(U[1][1])}]</b></span>
        <span>P(a), P(b): <b>{pa.toFixed(3)}, {pb.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`Reflectivity ${R.toFixed(2)}, phase ${phiDeg} degrees: the photon leaves in a with probability ${pa.toFixed(2)} and in b with ${pb.toFixed(2)}.`} />
    </div>
  )
}
