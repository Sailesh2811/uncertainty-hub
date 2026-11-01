import { useState } from 'react'
import { fermiLevel, bandGap, intrinsicOffset } from '../../../lib/materials/bands.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num, sci } from './nlShared.js'

/**
 * Fig. - Where the Fermi level sits in doped silicon.
 *
 * Phosphorus-doped silicon from 20 K to 600 K. The band edges (Ev = 0, Ec
 * follows the gap as it shrinks with temperature), the intrinsic level Ei
 * near midgap, and EF solved from charge neutrality. Cold: EF sits between
 * the donor level and Ec and the donors keep their electrons (freeze-out).
 * Warm: every donor is ionised and EF falls towards Ei as carriers lifted
 * across the gap take over.
 */

const DOPINGS = [
  { value: 1e15, label: '10¹⁵ per cm³' },
  { value: 1e16, label: '10¹⁶ per cm³' },
  { value: 1e17, label: '10¹⁷ per cm³' },
]

export default function BtFermi() {
  const [Nd, setNd] = useState(1e16)
  const s = scales({ W: 280, H: 220, padL: 30, padR: 26, padT: 10, padB: 26, x0: 20, x1: 600, y0: 0, y1: 1.2 })
  const r77 = fermiLevel('Si', 77, { Nd })
  const r300 = fermiLevel('Si', 300, { Nd })
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Donors" options={DOPINGS} value={Nd} onChange={setNd} />
      </div>
      <svg viewBox="0 0 280 220" style={svgStyle(19)} role="img" aria-label={`Fermi level of silicon with ${sci(Nd, 0)} donors per cubic centimetre from 20 to 600 kelvin.`}>
        <Axes s={s} xTicks={[100, 300, 500]} yTicks={[0, 0.4, 0.8, 1.2]} fmtY={(v) => num(v, 1)} xLabel="T (K)" yLabel="E (eV)" />
        <path d={path((T) => bandGap('Si', T), 20, 600, s.sx, s.sy, 80)} fill="none" stroke="var(--border-strong)" strokeWidth="1.4" />
        <path d={path((T) => bandGap('Si', T) / 2 + intrinsicOffset('Si', T), 20, 600, s.sx, s.sy, 80)} fill="none" stroke="var(--text-muted)" strokeDasharray="2 3" />
        <path d={path((T) => fermiLevel('Si', T, { Nd }).EF, 20, 600, s.sx, s.sy, 120)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="2" />
        <text x={s.right + 2} y={s.sy(bandGap('Si', 600)) + 3} fontSize="8" fill="var(--text-secondary)">Ec</text>
        <text x={s.right + 2} y={s.sy(0) + 3} fontSize="8" fill="var(--text-secondary)">Ev</text>
        <text x={s.right + 2} y={s.sy(bandGap('Si', 600) / 2) + 3} fontSize="8" fill="var(--text-muted)">Ei</text>
        <text x={s.sx(300)} y={s.sy(r300.EF) - 6} fontSize="8" fill="var(--text-secondary)">EF</text>
      </svg>
      <p className="fig-dm-readout">
        <span>77 K: Ec − EF = <b>{num(r77.belowEc, 3)} eV</b>, donors ionised <b>{num(r77.ionised * 100, 1)}%</b></span>
        <span>300 K: Ec − EF = <b>{num(r300.belowEc, 3)} eV</b>, n = <b>{sci(r300.n, 2)}</b> per cm³</span>
      </p>
    </div>
  )
}
