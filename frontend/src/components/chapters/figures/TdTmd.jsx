import { useState } from 'react'
import { TMDS, wavelength } from '../../../lib/materials/twoD.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num, whole } from './nlShared.js'

/**
 * Fig. - Two valleys, locked to spin and to the handedness of light.
 *
 * The band edges of a monolayer TMD at K and K′. The conduction band
 * bottom sits the optical gap above the valence band top (the A exciton
 * energy, a simplification: the true single-particle gap is larger by the
 * exciton binding). The valence band is split by spin-orbit coupling, with
 * the spins in the opposite order in the two valleys, because K′ is the
 * time-reversed copy of K. Right-circular light (σ+) is absorbed only at K,
 * left-circular (σ−) only at K′. The curvature is drawn for shape only; the
 * energies at the band edges are the table's.
 */

const MATS = Object.keys(TMDS).map((k) => ({ value: k, label: TMDS[k].name }))
const LIGHT = [{ value: 'plus', label: 'σ+ light' }, { value: 'minus', label: 'σ− light' }]
const W = 280
const H = 200

export default function TdTmd() {
  const [mat, setMat] = useState('MoS2')
  const [light, setLight] = useState('plus')
  const m = TMDS[mat]
  const s = scales({ W, H, padL: 30, padR: 8, padT: 10, padB: 24, x0: -1.8, x1: 1.8, y0: -0.8, y1: 2.3 })
  const valleys = [{ k0: -1, name: 'K', up: true, pol: 'plus' }, { k0: 1, name: 'K′', up: false, pol: 'minus' }]
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Material" options={MATS} value={mat} onChange={setMat} />
        <Chips label="Light" options={LIGHT} value={light} onChange={setLight} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(19)} role="img"
        aria-label={`Valleys K and K prime of monolayer ${m.name}: gap ${m.monoOptical} electronvolts, valence band split by ${m.socVB} electronvolts; ${light === 'plus' ? 'right' : 'left'} circular light excites valley ${light === 'plus' ? 'K' : 'K prime'}.`}>
        <Axes s={s} yTicks={[0, 1, 2]} yLabel="E (eV)" y0Line={0} />
        {valleys.map((v) => {
          const on = v.pol === light
          const lo = v.k0 - 0.7
          const hi = v.k0 + 0.7
          return (
            <g key={v.name}>
              <path d={path((k) => m.monoOptical + 1.5 * (k - v.k0) ** 2, lo, hi, s.sx, s.sy, 50)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
              <path d={path((k) => -1.5 * (k - v.k0) ** 2, lo, hi, s.sx, s.sy, 50)} fill="none" stroke="var(--text-primary)" strokeWidth="1.8" />
              <path d={path((k) => -m.socVB - 1.5 * (k - v.k0) ** 2, lo, hi, s.sx, s.sy, 50, -0.8)} fill="none" stroke="var(--text-primary)" strokeWidth="1.2" strokeDasharray="4 2" />
              <text x={s.sx(v.k0) + 6} y={s.sy(0) - 3} fontSize="8" fill="var(--text-primary)">{v.up ? 'spin ↑' : 'spin ↓'}</text>
              <text x={s.sx(v.k0) + 6} y={s.sy(-m.socVB) + 10} fontSize="8" fill="var(--text-secondary)">{v.up ? 'spin ↓' : 'spin ↑'}</text>
              <line x1={s.sx(v.k0)} y1={s.sy(0) - 2} x2={s.sx(v.k0)} y2={s.sy(m.monoOptical) + 4}
                stroke={on ? 'var(--signal)' : 'var(--border)'} strokeWidth={on ? 2.4 : 1.2} strokeDasharray={on ? undefined : '3 3'} />
              <text x={s.sx(v.k0) - 4} y={s.sy(m.monoOptical / 2)} fontSize="9" textAnchor="end" fill={on ? 'var(--signal)' : 'var(--text-muted)'}>{v.pol === 'plus' ? 'σ+' : 'σ−'}</text>
              <text x={s.sx(v.k0)} y={s.bottom + 12} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{v.name}</text>
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>Optical gap: <b>{num(m.monoOptical, 2)} eV</b>, light at <b>{whole(wavelength(m.monoOptical))} nm</b></span>
        <span>Valence splitting: <b>{whole(m.socVB * 1000)} meV</b></span>
        <span>Absorbed in valley <b>{light === 'plus' ? 'K' : 'K′'}</b></span>
      </p>
    </div>
  )
}
