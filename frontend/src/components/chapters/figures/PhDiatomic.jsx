import { useState } from 'react'
import { diatomicOmega, diatomicPattern, diatomicMode, zoneEdge } from '../../../lib/solid/phonons.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import { Chips } from './snShared.jsx'
import PhChainView from './PhChainView.jsx'
import { num, curve, relativeText } from './phShared.js'

/**
 * Fig. - the diatomic chain: acoustic and optical branches.
 *
 * Masses M1 (filled, larger) and M2 (open) alternate, every spring C, cell
 * length a. Top: both branches across the zone, the gap between √(2C/M1) and
 * √(2C/M2) shaded at the edge, the chosen mode marked. Bottom: six cells of
 * that mode. On the acoustic branch near k = 0 the two atoms move together;
 * on the optical branch they move against each other.
 */

const W = 300
const H = 150
const MASSES = [
  { value: 1, label: 'M1 = M2' },
  { value: 2, label: 'M1 = 2M2' },
  { value: 3, label: 'M1 = 3M2' },
]
const BRANCHES = [
  { value: 'acoustic', label: 'Acoustic' },
  { value: 'optical', label: 'Optical' },
]

export default function PhDiatomic() {
  const [m1, setM1] = useState(2)
  const [branch, setBranch] = useState('optical')
  const [kk, setKk] = useState(0)
  const p = { C: 1, M1: m1, M2: 1, a: 1 }
  const k = kk * Math.PI
  const w = diatomicOmega(k, p)[branch]
  const z = zoneEdge(p)
  const mode = diatomicMode(k, branch, p)
  const s = scales({ W, H, x0: -1, x1: 1, y0: 0, y1: 2.2 })
  const atoms = diatomicPattern(k, branch, { ...p, cells: 6, t: 0 })

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Masses" options={MASSES} value={m1} onChange={setM1} />
        <Chips label="Branch" options={BRANCHES} value={branch} onChange={setBranch} />
        <OsSlider label="k" value={kk} min={0} max={1} step={0.05} onChange={setKk} aria="Wavevector k in units of pi over a" show={(v) => `${num(v, 2)}π/a`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Two branches of the diatomic chain with M1 = ${m1} M2. The gap at the zone edge runs from ${num(z.low)} to ${num(z.high)}. The ${branch} mode at k = ${num(kk, 2)} pi over a has frequency ${num(w)}.`}>
        {z.gap > 1e-9 && (
          <rect x={s.left} y={s.sy(z.high)} width={s.right - s.left} height={s.sy(z.low) - s.sy(z.high)} fill="var(--signal)" opacity="0.1" />
        )}
        <Axes s={s} xTicks={[-1, 0, 1]} yTicks={[0, 1, 2]} xLabel="k (π/a)" yLabel="ω (√(C/M2))" fmtX={(v) => num(v, 0)} fmtY={(v) => num(v, 0)} />
        <path d={curve((x) => diatomicOmega(x * Math.PI, p).acoustic, -1, 1, s.sx, s.sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={curve((x) => diatomicOmega(x * Math.PI, p).optical, -1, 1, s.sx, s.sy)} fill="none" stroke="var(--text-primary)" strokeWidth="2" />
        <circle cx={s.sx(kk)} cy={s.sy(w)} r="4" fill="var(--signal)" />
      </svg>
      <PhChainView atoms={atoms} radii={{ 1: 4 + 2 * m1, 2: 6 }} label={`Six cells of the ${branch} mode at k = ${num(kk, 2)} pi over a.`} />
      <p className="fig-dm-readout">
        <span>ω = <b>{num(w)}</b></span>
        <span>Gap = <b>{num(z.low)} to {num(z.high)}</b></span>
        <span>Atom 2 against atom 1: <b>{relativeText(mode)}</b></span>
      </p>
    </div>
  )
}
