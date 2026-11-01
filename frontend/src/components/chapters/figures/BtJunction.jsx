import { useState } from 'react'
import { pnBands } from '../../../lib/materials/bands.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - The band diagram of a silicon p-n junction.
 *
 * Na = 10¹⁷ per cm³ on the p side (left), Nd = 10¹⁶ on the n side (right),
 * 300 K. The bands bend by the built-in potential less any forward bias,
 * across a depletion region that lies mostly on the lightly doped n side.
 * The dashed lines are the Fermi levels far from the junction: one line at
 * zero bias, split by the bias otherwise.
 */

const BT_PN = { mat: 'Si', T: 300, Na: 1e17, Nd: 1e16 }

const BIASES = [
  { value: -2, label: 'Reverse 2 V' },
  { value: 0, label: 'No bias' },
  { value: 0.5, label: 'Forward 0.5 V' },
]

export default function BtJunction() {
  const [V, setV] = useState(0)
  const b = pnBands(BT_PN.mat, BT_PN.T, { Na: BT_PN.Na, Nd: BT_PN.Nd, V })
  const s = scales({ W: 290, H: 220, padL: 30, padR: 12, padT: 10, padB: 26, x0: -0.7, x1: 0.9, y0: -3.0, y1: 1.4 })
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Bias" options={BIASES} value={V} onChange={setV} />
      </div>
      <svg viewBox="0 0 290 220" style={svgStyle(19)} role="img" aria-label={`Silicon p-n junction bands; total band bending ${num(b.drop, 2)} volts over a depletion width of ${num(b.W, 3)} micrometres.`}>
        <Axes s={s} xTicks={[-0.5, 0, 0.5]} fmtX={(v) => (v < 0 ? `−${-v}` : String(v))} yTicks={[-2, -1, 0, 1]} fmtY={(v) => (v < 0 ? `−${-v}` : String(v))} xLabel="x (µm)" yLabel="E (eV)" />
        <rect x={s.sx(-b.xp)} y={s.top} width={s.sx(b.xn) - s.sx(-b.xp)} height={s.bottom - s.top} fill="var(--ch-accent)" fillOpacity="0.08" />
        <path d={path(b.Ec, -0.7, 0.9, s.sx, s.sy, 200)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="2" />
        <path d={path(b.Ev, -0.7, 0.9, s.sx, s.sy, 200)} fill="none" stroke="var(--text-secondary)" strokeWidth="2" />
        <line x1={s.left} y1={s.sy(b.EFp)} x2={s.sx(0)} y2={s.sy(b.EFp)} stroke="var(--text-muted)" strokeDasharray="4 3" />
        <line x1={s.sx(0)} y1={s.sy(b.EFn)} x2={s.right} y2={s.sy(b.EFn)} stroke="var(--text-muted)" strokeDasharray="4 3" />
        <text x={s.left + 4} y={s.sy(b.Eg) - 4} fontSize="8" fill="var(--text-secondary)">Ec, p side</text>
        <text x={s.right - 2} y={s.sy(b.Ev(0.9)) + 11} fontSize="8" textAnchor="end" fill="var(--text-secondary)">Ev, n side</text>
        <text x={s.right - 2} y={s.sy(b.EFn) - 4} fontSize="8" textAnchor="end" fill="var(--text-muted)">EF</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Built-in potential <b>{num(b.Vbi, 3)} V</b>, bending <b>{num(b.drop, 3)} V</b></span>
        <span>Depletion width <b>{num(b.W, 3)} µm</b>, n side <b>{num(b.xn, 3)} µm</b>, p side <b>{num(b.xp, 3)} µm</b></span>
      </p>
    </div>
  )
}
