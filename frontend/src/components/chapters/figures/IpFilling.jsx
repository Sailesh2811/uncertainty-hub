import { useState } from 'react'
import { fill, e1eV, FILL_NAMES } from '../../../lib/qm/identicalParticles.js'
import SettledReadout from './SettledReadout'
import { svgStyle } from './deShared.js'

/**
 * Fig. - filling the levels of a box with N particles.
 *
 * The levels En = n²E1 are drawn to scale up to the highest one shown.
 * Each dot is a particle. Bosons all take level 1; spin-½ fermions take two
 * per level (spin up and spin down); spinless fermions one per level. The
 * readout is the total energy in units of E1 and in eV for an electron in
 * a 1 nm box, where E1 = 0.376 eV.
 */

const W = 260
const H = 170
const KINDS = ['boson', 'fermion', 'spinless']

export default function IpFilling() {
  const [N, setN] = useState(5)
  const [kind, setKind] = useState('fermion')
  const r = fill(N, kind)
  const nMax = Math.max(4, r.top + 1)
  const sy = (e) => H - 16 - ((H - 30) * e) / (nMax * nMax)
  const e1 = e1eV(1)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Particle type">
        {KINDS.map((k) => (
          <button key={k} type="button" className={`fig-dm-chip${kind === k ? ' is-on' : ''}`} aria-pressed={kind === k} onClick={() => setKind(k)}>{FILL_NAMES[k]}</button>
        ))}
      </div>
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>N</span>
          <input type="range" min="1" max="8" step="1" value={N} onChange={(e) => setN(Number(e.target.value))}
            aria-label="Number of particles N" aria-valuetext={String(N)} />
          <b>{N}</b>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`${N} ${FILL_NAMES[kind].toLowerCase()}: total energy ${r.total} E1, highest filled level ${r.top}.`}>
        {Array.from({ length: nMax }, (_, i) => i + 1).map((n) => {
          const y = sy(n * n)
          const k = r.occ[n - 1] ?? 0
          // Low levels crowd together on an n² scale: label one only when it
          // has room, and always label the top filled level.
          const roomy = n === 1 || sy((n - 1) ** 2) - y >= 10
          return (
            <g key={n}>
              <line x1="60" y1={y} x2={W - 20} y2={y} stroke={n === r.top ? 'var(--text-primary)' : 'var(--border-strong)'} strokeWidth={n === r.top ? 2 : 1} />
              {(roomy || n === r.top) && <text x="54" y={y + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">n = {n}, {n * n} E1</text>}
              {Array.from({ length: k }, (_, j) => (
                <circle key={j} cx={78 + j * 18} cy={y - 6} r="5" fill="var(--ch-accent)" />
              ))}
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>Total: <b>{r.total} E1</b></span>
        <span>In a 1 nm box: <b>{(r.total * e1).toFixed(2)} eV</b></span>
        <span>Highest level: <b>n = {r.top}</b></span>
      </p>
      <SettledReadout text={`${N} ${FILL_NAMES[kind].toLowerCase()}: total ${r.total} E1, highest level ${r.top}.`} />
    </div>
  )
}
