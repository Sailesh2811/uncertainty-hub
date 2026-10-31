import { useState } from 'react'
import { satelliteBudget, uplinkPenalty } from '../../../lib/qcomm/links.js'
import { svgStyle, lin } from './snScales.js'
import { Chips } from './snShared.jsx'
import { db } from './qlShared.js'

/**
 * Fig. - Why the uplink loses more than the downlink.
 *
 * Stacked bars of the downlink loss and the uplink's two extra terms: the
 * smaller telescope in orbit (0.15 m against 0.6 m radius, 12.0 dB at every
 * elevation) and the turbulence spread at the ground transmitter (1.2 dB at
 * zenith, 5.7 dB at 10°). The two extras add to the measured difference to
 * within 0.1 dB because both beams are far wider than either telescope.
 */

const W = 300
const H = 120
const DB_MAX = 45

export default function QlUplink() {
  const [e, setE] = useState(90)
  const down = satelliteBudget(e, 'down')
  const up = satelliteBudget(e, 'up')
  const p = uplinkPenalty(e)
  const left = 64
  const right = W - 12
  const sx = lin(0, DB_MAX, left, right)
  const seg = (y, from, to, fill, key) => (
    <rect key={key} x={sx(from)} y={y} width={Math.max(0.5, sx(to) - sx(from))} height="14" fill={fill} />
  )
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Elevation" options={[90, 45, 20, 10].map((v) => ({ value: v, label: `${v}°` }))} value={e} onChange={setE} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`At ${e} degrees: downlink ${db(down.totalDb)}; uplink adds ${db(p.apertureDb)} for the smaller telescope and ${db(p.turbulenceDb)} for turbulence, ${db(up.totalDb)} in all.`}>
        <text x={left - 6} y={28} fontSize="8" textAnchor="end" fill="var(--text-secondary)">downlink</text>
        {seg(18, 0, down.totalDb, 'var(--ch-accent, var(--accent))', 'd')}
        <text x={left - 6} y={56} fontSize="8" textAnchor="end" fill="var(--text-secondary)">uplink</text>
        {seg(46, 0, down.totalDb, 'var(--ch-accent, var(--accent))', 'u0')}
        {seg(46, down.totalDb, down.totalDb + p.apertureDb, 'var(--text-secondary)', 'u1')}
        {seg(46, down.totalDb + p.apertureDb, up.totalDb, 'var(--text-muted)', 'u2')}
        <line x1={left} y1={70} x2={right} y2={70} stroke="var(--border-strong)" />
        {[0, 10, 20, 30, 40].map((v) => (
          <text key={v} x={sx(v)} y={82} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v}</text>
        ))}
        <text x={right} y={96} fontSize="8" textAnchor="end" fill="var(--text-secondary)">loss (dB)</text>
        <rect x={left} y={104} width="8" height="8" fill="var(--text-secondary)" />
        <text x={left + 11} y={111} fontSize="7" fill="var(--text-secondary)">smaller telescope</text>
        <rect x={left + 90} y={104} width="8" height="8" fill="var(--text-muted)" />
        <text x={left + 101} y={111} fontSize="7" fill="var(--text-secondary)">turbulence</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Downlink: <b>{db(down.totalDb)}</b></span>
        <span>Telescope: <b>+{db(p.apertureDb)}</b></span>
        <span>Turbulence: <b>+{db(p.turbulenceDb)}</b></span>
        <span>Uplink: <b>{db(up.totalDb)}</b></span>
      </p>
    </div>
  )
}
