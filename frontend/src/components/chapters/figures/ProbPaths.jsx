import { useState } from 'react'
import { twoPaths, deg } from '../../../lib/toolkit/probability.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - amplitudes add, then square; probabilities do not simply add.
 *
 * Two paths lead to one outcome, each with amplitude of size ½. The first
 * points along the real axis; the second is turned by the relative phase φ.
 * Drawn head to tail, their sum is the arrow from the origin to the tip, and
 * the probability is its length squared. The classical bar adds the two
 * probabilities ¼ + ¼ and never moves.
 */

const M = 0.5
const S = 70
const OX = 90
const OY = 85
const svgStyle = { maxWidth: '24rem', display: 'block', margin: '0 auto', width: '100%' }
const f3 = (x) => (Math.abs(x) < 5e-4 ? 0 : x).toFixed(3)

export default function ProbPaths() {
  const [phi, setPhi] = useState(0)
  const r = twoPaths(M, M, deg(phi))
  const x1 = OX + S * M
  const tipX = OX + S * r.re
  const tipY = OY - S * r.im
  const by = (p) => 140 - 110 * p

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Phase φ</span>
          <input type="range" min="0" max="360" step="5" value={phi} onChange={(e) => setPhi(Number(e.target.value))}
            aria-label="Relative phase phi in degrees" aria-valuetext={`${phi} degrees`} />
          <b>{phi}°</b>
        </label>
      </div>

      <svg viewBox="0 0 300 160" style={svgStyle} role="img"
        aria-label={`Relative phase ${phi} degrees. Amplitudes add to size ${Math.hypot(r.re, r.im).toFixed(3)}, probability ${f3(r.quantum)}. Adding probabilities would give 0.500.`}>
        <defs>
          <marker id="prob-paths-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--text-secondary)" />
          </marker>
        </defs>
        <line x1={OX - S * 1.1} y1={OY} x2={OX + S * 1.1} y2={OY} stroke="var(--border)" />
        <line x1={OX} y1={OY - S * 1.1} x2={OX} y2={OY + S * 1.1 > 158 ? 158 : OY + S * 1.1} stroke="var(--border)" />
        <circle cx={OX} cy={OY} r={S} fill="none" stroke="var(--border)" strokeDasharray="2 3" />
        <line x1={OX} y1={OY} x2={x1} y2={OY} stroke="var(--ch-accent)" strokeWidth="2" markerEnd="url(#prob-paths-head)" />
        <line x1={x1} y1={OY} x2={tipX} y2={tipY} stroke="var(--ch-accent)" strokeWidth="2" strokeDasharray="4 2" markerEnd="url(#prob-paths-head)" />
        {Math.hypot(r.re, r.im) > 0.02 && (
          <line x1={OX} y1={OY} x2={tipX} y2={tipY} stroke="var(--signal)" strokeWidth="2.5" markerEnd="url(#prob-paths-head)" />
        )}
        <text x={OX + S * 1.1} y={OY - 4} fontSize="8" textAnchor="end" fill="var(--text-muted)">real</text>

        <line x1="200" y1={by(0)} x2="290" y2={by(0)} stroke="var(--border-strong)" />
        <line x1="200" y1={by(1)} x2="290" y2={by(1)} stroke="var(--border)" strokeDasharray="2 3" />
        <text x="196" y={by(1) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">1</text>
        <text x="196" y={by(0) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">0</text>
        <rect x="210" y={by(r.quantum)} width="28" height={by(0) - by(r.quantum)} fill="var(--signal)" />
        <rect x="254" y={by(r.classical)} width="28" height={by(0) - by(r.classical)} fill="var(--ch-accent)" opacity="0.5" />
        <text x="224" y={by(0) + 12} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">quantum</text>
        <text x="268" y={by(0) + 12} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">classical</text>
      </svg>

      <p className="fig-dm-readout">
        <span>|a1 + a2|²: <b>{f3(r.quantum)}</b></span>
        <span>|a1|² + |a2|²: <b>{f3(r.classical)}</b></span>
        <span>Difference: <b>{f3(r.cross)}</b></span>
      </p>
      <SettledReadout text={`Phase ${phi} degrees: quantum probability ${f3(r.quantum)}, classical ${f3(r.classical)}.`} />
    </div>
  )
}
