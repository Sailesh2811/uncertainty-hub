import { useState } from 'react'
import { twistedMoments } from '../../../lib/quantum/entangledProbes.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - N spin-½ along x as one collective spin of length N/2.
 *
 * Left: the collective Bloch sphere, radius N/2, with the mean spin along x
 * and its uncertainty disc at the tip. Right: the disc face on, in the plane
 * of Jy and Jz, with radius ΔJ = √(N/4). The disc's angular size is
 * ΔJ/(N/2) = 1/√N, which is the standard quantum limit for the angle.
 */

const SIZES = [4, 16, 100, 400]
const W = 300
const H = 150
const R = 60

export default function ProbeSpinSphere() {
  const [N, setN] = useState(100)
  const mom = twistedMoments(N, 0)
  const dJ = Math.sqrt(mom.Vzz)
  const ang = dJ / (N / 2)
  const disc = R * ang

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Number of spins N">
          {SIZES.map((n) => (
            <button key={n} type="button" aria-pressed={N === n} className={`fig-dm-chip${N === n ? ' is-on' : ''}`} onClick={() => setN(n)}>N = {n}</button>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '22rem', display: 'block', marginInline: 'auto' }}
        aria-label={`Collective spin of ${N} qubits along x. The uncertainty disc has radius ${dJ.toFixed(2)} and spans ${ang.toFixed(3)} radians.`}>
        <circle cx={80} cy={70} r={R} fill="none" stroke="var(--border-strong)" />
        <ellipse cx={80} cy={70} rx={R} ry={R * 0.25} fill="none" stroke="var(--border)" strokeDasharray="3 3" />
        <line x1={80} y1={70} x2={80 + R} y2={70} stroke="var(--ch-accent)" strokeWidth="2.5" />
        <ellipse cx={80 + R} cy={70} rx={Math.max(1.5, disc * 0.3)} ry={disc} fill="var(--signal)" fillOpacity="0.35" stroke="var(--signal)" />
        <text x={80 + R + 6} y={64} fontSize="9" fill="var(--text-muted)">x</text>
        <text x={80} y={145} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">sphere of radius N/2</text>

        <line x1={175} y1={70} x2={290} y2={70} stroke="var(--border)" />
        <line x1={232} y1={15} x2={232} y2={125} stroke="var(--border)" />
        <text x={288} y={64} fontSize="9" textAnchor="end" fill="var(--text-muted)">Jy</text>
        <text x={236} y={22} fontSize="9" fill="var(--text-muted)">Jz</text>
        <circle cx={232} cy={70} r={30} fill="var(--signal)" fillOpacity="0.2" stroke="var(--signal)" strokeWidth="1.5" />
        <text x={232} y={145} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">disc face on, radius ΔJ</text>
      </svg>

      <p className="fig-dm-readout">
        <span>⟨Jx⟩ = <b>{mom.jx.toFixed(1)}</b>, Var(Jy) = Var(Jz) = N/4 = <b>{mom.Vzz.toFixed(2)}</b></span>
        <span>ΔJ = <b>{dJ.toFixed(2)}</b>, angle ΔJ/(N/2) = 1/√N = <b>{ang.toFixed(3)} rad</b></span>
      </p>
      <SettledReadout text={`N ${N}: variance ${mom.Vzz.toFixed(2)}, spread ${dJ.toFixed(2)}, angular size ${ang.toFixed(3)} radians.`} />
    </div>
  )
}
