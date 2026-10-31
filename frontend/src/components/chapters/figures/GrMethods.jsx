import { useState } from 'react'
import { METHODS, transport, beamPressure } from '../../../lib/materials/growth.js'
import { svgStyle, logScale } from './snScales.js'
import { Pow10, Chips } from './snShared.jsx'
import { pressure, sig3 } from './grShared.js'

/**
 * Fig. - Four ways to grow a film, by working pressure.
 *
 * Each bar spans a method's typical working pressure on a log axis. The
 * dashed line is where the mean free path of nitrogen equals the 0.2 m
 * throw from source to substrate, 0.034 Pa: to its left the source arrives
 * as a beam, to its right as a gas that flows and diffuses. MBE lives in the
 * beam; CVD and MOVPE live in the gas; PLD straddles the line.
 */

const W = 290
const H = 150
const P0 = 1e-9
const P1 = 1e5

export default function GrMethods() {
  const [key, setKey] = useState('mbe')
  const m = METHODS.find((x) => x.key === key)
  const left = 92
  const right = W - 8
  const sx = logScale(P0, P1, left, right)
  const rowY = (i) => 14 + i * 26
  const bottom = rowY(METHODS.length) - 4
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Method" options={METHODS.map((x) => ({ value: x.key, label: x.name }))} value={key} onChange={setKey} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img" aria-label={`${m.name} works from ${pressure(m.pLo)} to ${pressure(m.pHi)}: ${transport(m).toLowerCase()}.`}>
        <line x1={sx(beamPressure())} y1={4} x2={sx(beamPressure())} y2={bottom} stroke="var(--text-muted)" strokeDasharray="4 3" />
        <text x={sx(beamPressure()) - 3} y={bottom + 22} fontSize="7" textAnchor="end" fill="var(--text-muted)">beam</text>
        <text x={sx(beamPressure()) + 3} y={bottom + 22} fontSize="7" fill="var(--text-muted)">gas</text>
        {METHODS.map((x, i) => (
          <g key={x.key}>
            <text x={left - 6} y={rowY(i) + 4} fontSize="8" textAnchor="end" fill={x.key === key ? 'var(--text-primary)' : 'var(--text-muted)'}>{x.name}</text>
            <rect x={sx(x.pLo)} y={rowY(i) - 5} width={sx(x.pHi) - sx(x.pLo)} height={10} rx={2}
              fill={x.key === key ? 'var(--ch-accent, var(--accent))' : 'var(--border-strong)'} fillOpacity={x.key === key ? 0.8 : 0.5} />
          </g>
        ))}
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        {[-9, -6, -3, 0, 3].map((e) => <Pow10 key={e} x={sx(10 ** e)} y={bottom + 11} e={e} />)}
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">pressure (Pa)</text>
      </svg>
      <p className="fig-dm-readout">
        <span>Range: <b>{pressure(m.pLo)} to {pressure(m.pHi)}</b></span>
        <span>Source arrives as: <b>{transport(m)}</b></span>
        <span>Beam below: <b>{sig3(beamPressure())} Pa</b></span>
      </p>
      <p className="fig-dm-note">Used for: <b>{m.uses}</b></p>
    </div>
  )
}
