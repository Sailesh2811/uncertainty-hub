import { useState } from 'react'
import { blockadeRadiusUm, rydbergShiftMHz } from './trapMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — Two atoms that ignore each other until one is made enormous.
 *
 * Ground state atoms a few micrometres apart do not interact. Excite one to
 * a Rydberg state, an electron orbit thousands of times larger, and it
 * shifts its neighbour's Rydberg level by C6/r⁶. If that shift exceeds the
 * laser's Rabi frequency, the neighbour cannot be excited: the blockade.
 * The blockade radius is where the two are equal, and a two qubit gate is
 * built from the fact that inside it the atoms cannot both be excited.
 */
export default function RydbergBlockade() {
  const [r, setR] = useState(6)
  const [rabi, setRabi] = useState(5)
  const shift = rydbergShiftMHz(r)
  const rb = blockadeRadiusUm(rabi)
  const blocked = shift > rabi
  const W = 300, H = 90
  const pxR = (um) => 20 + (um / 16) * (W - 40)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Two atoms and the blockade radius" style={{ width: '100%', display: 'block' }}>
        <circle cx={pxR(0)} cy={H / 2} r={Math.min((rb / 16) * (W - 40), W)} fill="rgba(var(--accent-rgb),0.07)" stroke="var(--accent)" strokeWidth="0.8" strokeDasharray="4 3" />
        <text x={pxR(0) + 4} y={H / 2 - Math.min((rb / 16) * (W - 40), W) + 9} fontSize="6.5" fill="var(--accent-strong)">blockade radius {rb.toFixed(1)} µm</text>
        <circle cx={pxR(0)} cy={H / 2} r="14" fill="rgba(var(--accent-rgb),0.25)" stroke="var(--accent-strong)" strokeWidth="1.5" />
        <circle cx={pxR(0)} cy={H / 2} r="3" fill="var(--accent-strong)" />
        <text x={pxR(0)} y={H - 4} textAnchor="middle" fontSize="6.5" fill="var(--text-muted)">Rydberg atom</text>
        <circle cx={pxR(r)} cy={H / 2} r="3.5" fill={blocked ? 'var(--text-muted)' : 'var(--gate-z-stroke)'} stroke="var(--text-primary)" strokeWidth="0.8" />
        <text x={pxR(r)} y={H - 4} textAnchor="middle" fontSize="6.5" fill="var(--text-muted)">{blocked ? 'blocked' : 'free to excite'}</text>
        <line x1={pxR(0)} x2={pxR(r)} y1={H / 2 + 22} y2={H / 2 + 22} stroke="var(--border-strong)" strokeWidth="0.8" />
        <text x={(pxR(0) + pxR(r)) / 2} y={H / 2 + 30} textAnchor="middle" fontSize="6.5" fontFamily="var(--font-mono)" fill="var(--text-secondary)">r = {r.toFixed(1)} µm</text>
      </svg>
      <div className="lab-grid" data-min="narrow">
        <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
          <span style={{ display: 'flex', justifyContent: 'space-between' }}><span>Separation r</span><span className="font-mono">{r.toFixed(1)} µm</span></span>
          <input type="range" min={2} max={14} step={0.1} value={r} onChange={(e) => setR(Number(e.target.value))} aria-label="Atom separation" aria-valuetext={`r ${r.toFixed(1)} micrometres`} style={{ width: '100%', accentColor: 'var(--accent)' }} />
        </label>
        <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
          <span style={{ display: 'flex', justifyContent: 'space-between' }}><span>Laser Rabi frequency Ω</span><span className="font-mono">{rabi} MHz</span></span>
          <input type="range" min={0.5} max={20} step={0.5} value={rabi} onChange={(e) => setRabi(Number(e.target.value))} aria-label="Rabi frequency" aria-valuetext={`Omega ${rabi} megahertz`} style={{ width: '100%', accentColor: 'var(--accent)' }} />
        </label>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <div className="value-card"><span className="value-label">Shift on the neighbour, C6 / r⁶</span><p className="font-mono" style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>{shift >= 1000 ? `${(shift / 1000).toFixed(1)} GHz` : shift >= 1 ? `${shift.toFixed(1)} MHz` : `${(shift * 1000).toFixed(0)} kHz`}</p></div>
        <div className="value-card"><span className="value-label">Verdict</span><p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: blocked ? 'var(--accent-strong)' : 'var(--gate-z-stroke)' }}>{blocked ? 'Shift beats Ω: the second atom is blockaded' : 'Ω beats the shift: both can be excited'}</p></div>
      </div>
      <SettledReadout text={blocked ? 'Shift beats Omega: the second atom is blockaded.' : 'Omega beats the shift: both atoms can be excited.'} />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        The r⁶ makes the blockade a switch rather than a dial: halve the distance and the shift grows 64 times. A CZ gate is the two atoms inside the radius, driven for one Rabi cycle, picking up a phase because one of the four states could not be excited.
      </p>
    </div>
  )
}
