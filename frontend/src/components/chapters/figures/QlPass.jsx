import { useState } from 'react'
import { satelliteBudget, channelEta } from '../../../lib/qcomm/links.js'
import { svgStyle, lin } from './snScales.js'
import { Chips } from './snShared.jsx'
import { db } from './qlShared.js'

/**
 * Fig. - Loss through a satellite pass, downlink and uplink.
 *
 * Total loss (geometric plus air) against elevation for the illustrative
 * 500 km satellite: 5 µrad beam, 0.6 m ground telescope radius, 0.15 m
 * satellite telescope radius, turbulence on the uplink only. At zenith the
 * slant range is 500 km and the losses are 10.1 and 23.2 dB; at 20° it is
 * 1193 km and 18.4 and 33.8 dB. Fibre of the same length would lose 239 dB.
 */

const W = 300
const H = 190
const LO = 10
const HI = 90
const DB_MAX = 45

export default function QlPass() {
  const [e, setE] = useState(20)
  const left = 30
  const right = W - 30
  const top = 8
  const bottom = H - 26
  const sx = lin(LO, HI, left, right)
  const sy = lin(0, DB_MAX, top, bottom)
  const curve = (dir) => {
    let d = ''
    for (let v = LO; v <= HI; v += 1) d += `${v === LO ? 'M' : 'L'}${sx(v).toFixed(1)} ${sy(satelliteBudget(v, dir).totalDb).toFixed(1)}`
    return d
  }
  const down = satelliteBudget(e, 'down')
  const up = satelliteBudget(e, 'up')
  const fibreDb = -10 * Math.log10(channelEta(down.d))
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Elevation" options={[90, 45, 20, 10].map((v) => ({ value: v, label: `${v}°` }))} value={e} onChange={setE} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`At ${e} degrees elevation the slant range is ${Math.round(down.d)} km; downlink loss ${db(down.totalDb)}, uplink loss ${db(up.totalDb)}.`}>
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[0, 10, 20, 30, 40].map((v) => (
          <text key={v} x={left - 4} y={sy(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{v}</text>
        ))}
        {[10, 30, 50, 70, 90].map((v) => (
          <text key={v} x={sx(v)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v}°</text>
        ))}
        <text x={left + 4} y={bottom - 4} fontSize="8" fill="var(--text-secondary)">loss (dB), more loss downward</text>
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">elevation</text>
        <path d={curve('down')} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
        <path d={curve('up')} fill="none" stroke="var(--text-secondary)" strokeWidth="1.3" strokeDasharray="4 2" />
        <text x={right + 3} y={sy(satelliteBudget(HI, 'down').totalDb) + 3} fontSize="7" fill="var(--ch-accent, var(--accent))">down</text>
        <text x={right + 3} y={sy(satelliteBudget(HI, 'up').totalDb) + 3} fontSize="7" fill="var(--text-secondary)">up</text>
        <line x1={sx(e)} y1={top} x2={sx(e)} y2={bottom} stroke="var(--border-strong)" />
      </svg>
      <p className="fig-dm-readout">
        <span>Slant range: <b>{Math.round(down.d)} km</b></span>
        <span>Downlink: <b>{db(down.totalDb)}</b></span>
        <span>Uplink: <b>{db(up.totalDb)}</b></span>
        <span>Fibre, same length: <b>{Math.round(fibreDb)} dB</b></span>
      </p>
    </div>
  )
}
