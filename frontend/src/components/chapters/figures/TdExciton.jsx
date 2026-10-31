import { useState } from 'react'
import { EXCITON_CASES, exciton, level2D, level3D, kT } from '../../../lib/materials/twoD.js'
import { svgStyle, scales } from './deShared.js'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - Hydrogen squashed flat.
 *
 * The bound levels of an exciton below the band edge, in units of the 3D
 * exciton Rydberg R = 13.6 eV × μ/ε². In three dimensions the levels are
 * R/n². In an ideal two-dimensional layer they are R/(n − 1/2)², so the
 * ground state is bound four times as strongly. The chips pick the reduced
 * mass μ and dielectric constant ε of bulk GaAs or of a monolayer TMD in
 * hBN; the readout turns R into electronvolts.
 */

const CASES = Object.keys(EXCITON_CASES).map((k) => ({ value: k, label: EXCITON_CASES[k].label }))
const W = 260
const H = 180

const meV = (e) => (e < 0.1 ? `${num(e * 1000, 2)} meV` : `${num(e, 3)} eV`)

export default function TdExciton() {
  const [c, setC] = useState('TMD')
  const { mu, eps } = EXCITON_CASES[c]
  const x = exciton(mu, eps)
  const s = scales({ W, H, padL: 34, padR: 8, padT: 10, padB: 18, x0: 0, x1: 2, y0: -4.3, y1: 0.3 })
  const cols = [
    { x: 0.5, name: '3D: R/n²', lev: (n) => level3D(1, n) },
    { x: 1.5, name: '2D: R/(n − ½)²', lev: (n) => level2D(1, n) },
  ]
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Material" options={CASES} value={c} onChange={setC} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(18)} role="img"
        aria-label={`Exciton levels in three and two dimensions; the two-dimensional ground state is bound four times as strongly.`}>
        <line x1={s.left} y1={s.sy(0)} x2={s.right} y2={s.sy(0)} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <text x={s.left - 4} y={s.sy(0) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">edge</text>
        {[-1, -2, -3, -4].map((v) => (
          <text key={v} x={s.left - 4} y={s.sy(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{`−${-v}R`}</text>
        ))}
        {cols.map((col) => (
          <g key={col.name}>
            {[1, 2, 3, 4].map((n) => (
              <line key={n} x1={s.sx(col.x - 0.35)} x2={s.sx(col.x + 0.35)} y1={s.sy(-col.lev(n))} y2={s.sy(-col.lev(n))}
                stroke={n === 1 ? 'var(--ch-accent, var(--accent))' : 'var(--text-secondary)'} strokeWidth={n === 1 ? 2.4 : 1.2} />
            ))}
            <text x={s.sx(col.x)} y={s.sy(0) - 4} fontSize="8" textAnchor="middle" fill="var(--text-primary)">{col.name}</text>
          </g>
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>μ = {num(mu, 3)} m, ε = {num(eps, 1)}</span>
        <span>R: <b>{meV(x.R3)}</b>, radius <b>{num(x.a3, 2)} nm</b></span>
        <span>2D binding 4R: <b>{meV(x.E2)}</b>, radius <b>{num(x.a2, 2)} nm</b></span>
        <span>4R / kT at 300 K: <b>{num(x.E2 / kT(300), 1)}</b></span>
      </p>
    </div>
  )
}
