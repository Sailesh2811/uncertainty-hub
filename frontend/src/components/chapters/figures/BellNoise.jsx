import { useState } from 'react'
import { chsh, noisyBell, CHSH_ANGLES, TSIRELSON } from '../../../lib/quantum/bellInequality.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - noise and the violation.
 *
 * The shared pair is v·Φ+ + (1 − v)·I/4: a Bell pair seen with visibility v.
 * At the CHSH angles S = 2√2 v, the straight line, so the violation survives
 * only above v = 1/√2 ≈ 0.707. The pair stays entangled down to v = 1/3, so
 * between the two marks it is entangled and still passes as local in this
 * test.
 */

const W = 280
const H = 150
const PAD = 30
const sx = (v) => PAD + (W - 2 * PAD) * v
const sy = (s) => H - PAD - (H - 2 * PAD) * (s / 3)

export default function BellNoise() {
  const [v, setV] = useState(0.9)
  const S = chsh(noisyBell(v), CHSH_ANGLES)
  const verdict = S > 2 + 1e-9 ? 'Violates: no local model fits.' : v > 1 / 3 ? 'Entangled, but no violation in this test.' : 'Not entangled.'

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Visibility v</span>
          <input type="range" min="0" max="1" step="0.01" value={v} onChange={(e) => setV(Number(e.target.value))}
            aria-label="Visibility v" aria-valuetext={v.toFixed(2)} />
          <b>{v.toFixed(2)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="fig-qc-curve" role="img"
        aria-label={`S against visibility. At v ${v.toFixed(2)}, S is ${S.toFixed(3)}. The local limit 2 is crossed at v 0.707.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={sy(2)} x2={W - PAD} y2={sy(2)} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <text x={W - PAD} y={sy(2) - 4} fontSize="9" textAnchor="end" fill="var(--text-muted)">local limit 2</text>
        <line x1={sx(1 / 3)} y1={PAD} x2={sx(1 / 3)} y2={H - PAD} stroke="var(--border)" strokeDasharray="2 3" />
        <text x={sx(1 / 3)} y={PAD - 4} fontSize="9" textAnchor="middle" fill="var(--text-muted)">1/3</text>
        <line x1={sx(Math.SQRT1_2)} y1={PAD} x2={sx(Math.SQRT1_2)} y2={H - PAD} stroke="var(--border)" strokeDasharray="2 3" />
        <text x={sx(Math.SQRT1_2)} y={PAD - 4} fontSize="9" textAnchor="middle" fill="var(--text-muted)">0.707</text>
        {[0, 0.5, 1].map((t) => (
          <text key={t} x={sx(t)} y={H - PAD + 13} fontSize="9" textAnchor="middle" fill="var(--text-muted)">{t}</text>
        ))}
        <text x={W / 2} y={H - 4} fontSize="10" textAnchor="middle" fill="var(--text-secondary)">visibility v</text>
        <line x1={sx(0)} y1={sy(0)} x2={sx(1)} y2={sy(TSIRELSON)} stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(v)} cy={sy(S)} r="4.5" fill="var(--ch-accent)" />
      </svg>

      <p className="fig-dm-readout">
        <span>S = 2√2 v: <b>{S.toFixed(3)}</b></span>
        <span>{verdict}</span>
      </p>
      <SettledReadout text={`Visibility ${v.toFixed(2)}: S is ${S.toFixed(3)}. ${verdict}`} />
    </div>
  )
}
