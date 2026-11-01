import { useState } from 'react'
import { Chips, Pow10 } from './snShared.jsx'
import SettledReadout from './SettledReadout'
import { svgStyle } from './deShared.js'
import { logScale } from './snScales.js'
import { fqNum as sci } from './fqShared.js'
import { CAVITIES, fieldPerPhoton, couplingHz, E_CHARGE, A0 } from '../../../lib/optics/fieldQuantisation.js'

/**
 * Fig. - the vacuum field of one mode in three cavities.
 *
 * E1 = √(ħω/(2 ε0 V)) grows as the volume shrinks. Bars on a log scale; the
 * chosen cavity is filled. The readout gives E1 and the coupling g/2π to a
 * dipole of e·a0, the size of a hydrogen atom's transition dipole.
 */

const W = 300
const HH = 130
const sx = logScale(1e-5, 1e7, 40, W - 14)
const DIPOLE = E_CHARGE * A0

const hz = (v) => (v >= 1e9 ? `${(v / 1e9).toFixed(2)} GHz` : v >= 1e3 ? `${(v / 1e3).toFixed(2)} kHz` : `${v.toFixed(2)} Hz`)

export default function FqPerPhoton() {
  const [key, setKey] = useState('cpw')
  const c = CAVITIES.find((x) => x.key === key)
  const E = fieldPerPhoton(c.f, c.V)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Cavity" options={CAVITIES.map((x) => ({ value: x.key, label: x.label }))} value={key} onChange={setKey} />
      </div>
      <svg viewBox={`0 0 ${W} ${HH}`} style={svgStyle(22)} role="img"
        aria-label={`Vacuum field per mode: ${CAVITIES.map((x) => `${x.label} ${sci(fieldPerPhoton(x.f, x.V))} volts per metre`).join('; ')}.`}>
        {CAVITIES.map((x, i) => {
          const y = 16 + i * 30
          const v = fieldPerPhoton(x.f, x.V)
          return (
            <g key={x.key}>
              <text x="38" y={y + 9} fontSize="7" textAnchor="end" fill="var(--text-secondary)">{['3D', 'Micro', 'CPW'][i]}</text>
              <rect x={sx(1e-5)} y={y} width={sx(v) - sx(1e-5)} height="12"
                fill={x.key === key ? 'var(--ch-accent)' : 'none'} stroke="var(--ch-accent)" />
            </g>
          )
        })}
        <line x1={sx(1e-5)} y1="106" x2={sx(1e7)} y2="106" stroke="var(--border-strong)" />
        {[-4, -1, 2, 5].map((e) => <Pow10 key={e} x={sx(10 ** e)} y={117} e={e} />)}
        <text x={W - 14} y="127" fontSize="8" textAnchor="end" fill="var(--text-secondary)">E1 (V/m)</text>
      </svg>
      <p className="fig-dm-readout">
        <span>E1: <b>{sci(E)} V/m</b></span>
        <span>g/2π for e·a0: <b>{hz(couplingHz(DIPOLE, E))}</b></span>
        <span>Volume: <b>{c.note}</b></span>
      </p>
      <SettledReadout text={`${c.label}: E1 ${sci(E)} volts per metre, coupling ${hz(couplingHz(DIPOLE, E))}.`} />
    </div>
  )
}
