import { useState } from 'react'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout'
import Axes from './DeAxes.jsx'
import { svgStyle, scales, path } from './deShared.js'
import { energySplit } from '../../../lib/optics/fieldQuantisation.js'

/**
 * Fig. - the energy of one mode moves between the electric and the magnetic
 * field, like a spring's energy between stretch and speed.
 *
 * Over one cycle the electric energy goes as cos² ωt and the magnetic as
 * sin² ωt. Their sum is constant. Drag ωt: the two bars trade, the total does
 * not move.
 */

const W = 300
const HH = 150
const s = scales({ W: 220, H: HH, x0: 0, x1: 2 * Math.PI, y0: 0, y1: 1.1 })

export default function FqExchange() {
  const [deg, setDeg] = useState(45)
  const ph = (deg * Math.PI) / 180
  const e = energySplit(ph)
  const bar = (v) => 100 * v
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="ωt" value={deg} min={0} max={360} step={15} onChange={setDeg} aria="Phase omega t in degrees" show={(v) => `${v}°`} />
      </div>
      <svg viewBox={`0 0 ${W} ${HH}`} style={svgStyle(22)} role="img"
        aria-label={`At omega t of ${deg} degrees the electric share is ${e.electric.toFixed(2)} and the magnetic share ${e.magnetic.toFixed(2)}; they add to 1.`}>
        <Axes s={s} xTicks={[0, Math.PI, 2 * Math.PI]} yTicks={[0, 1]} fmtX={(t) => (t === 0 ? '0' : t < 4 ? '180°' : '360°')} xLabel="ωt" />
        <path d={path((x) => Math.cos(x) ** 2, 0, 2 * Math.PI, s.sx, s.sy)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
        <path d={path((x) => Math.sin(x) ** 2, 0, 2 * Math.PI, s.sx, s.sy)} fill="none" stroke="var(--text-secondary)" strokeWidth="1.6" strokeDasharray="4 3" />
        <path d={path(() => 1, 0, 2 * Math.PI, s.sx, s.sy)} fill="none" stroke="var(--text-primary)" strokeWidth="1" />
        <line x1={s.sx(ph)} y1={s.top} x2={s.sx(ph)} y2={s.bottom} stroke="var(--signal)" />
        <g transform="translate(236 0)">
          <rect x="4" y={s.bottom - bar(e.electric)} width="18" height={bar(e.electric)} fill="var(--ch-accent)" />
          <rect x="30" y={s.bottom - bar(e.magnetic)} width="18" height={bar(e.magnetic)} fill="var(--text-secondary)" />
          <text x="13" y={s.bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">E</text>
          <text x="39" y={s.bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-secondary)">B</text>
        </g>
      </svg>
      <p className="fig-dm-readout">
        <span>Electric: <b>{e.electric.toFixed(2)}</b></span>
        <span>Magnetic: <b>{e.magnetic.toFixed(2)}</b></span>
        <span>Total: <b>{(e.electric + e.magnetic).toFixed(2)}</b></span>
      </p>
      <SettledReadout text={`omega t ${deg} degrees: electric ${e.electric.toFixed(2)}, magnetic ${e.magnetic.toFixed(2)}.`} />
    </div>
  )
}
