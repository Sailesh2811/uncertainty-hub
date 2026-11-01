import { useState } from 'react'
import { SEGREGATION, scheil } from '../../../lib/materials/growth.js'
import { svgStyle, logScale, lin } from './snScales.js'
import CsLogAxes from './CsLogAxes.jsx'
import OsSlider from './OsSlider.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - A dopant along a Czochralski boule.
 *
 * The Scheil profile Cs/C0 = k (1 − fs)^(k − 1) against the fraction of the
 * melt solidified, for boron (k = 0.8), phosphorus (0.35) and gallium
 * (0.008) in silicon, on a log axis. A dopant the crystal rejects (k < 1)
 * piles up in the melt, so the tail of the boule is richer than its seed
 * end. Boron, with k close to 1, changes least; that is one reason p-type
 * silicon wafers are doped with boron.
 */

const KEYS = ['B', 'P', 'Ga']
const W = 280
const H = 190

export default function GrScheil() {
  const [fs, setFs] = useState(0.5)
  const left = 30
  const right = W - 52
  const top = 8
  const bottom = H - 26
  const sx = lin(0, 1, left, right)
  const sy = logScale(0.001, 10, bottom, top)
  const curve = (k) => {
    let d = ''
    for (let i = 0; i <= 90; i += 1) {
      const f = (0.95 * i) / 90
      d += `${i ? 'L' : 'M'}${sx(f).toFixed(1)} ${sy(scheil(f, k)).toFixed(1)}`
    }
    return d
  }
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Fraction solidified" value={fs} min={0} max={0.9} step={0.1} onChange={setFs}
          aria="Fraction of the melt solidified" show={(v) => num(v, 1)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`At fraction ${num(fs, 1)}, boron is ${num(scheil(fs, 0.8), 3)}, phosphorus ${num(scheil(fs, 0.35), 3)} and gallium ${num(scheil(fs, 0.008), 4)} times the starting melt.`}>
        <CsLogAxes sx={(v) => v} sy={sy} x0={2} x1={3} y0={0.001} y1={10} left={left} right={right} top={top} bottom={bottom}
          yLabel="Cs/C0" />
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <text key={t} x={sx(t)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t}</text>
        ))}
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">fraction solidified</text>
        <line x1={left} y1={sy(1)} x2={right} y2={sy(1)} stroke="var(--border)" />
        {KEYS.map((key) => {
          const k = SEGREGATION[key].k
          return (
            <g key={key}>
              <path d={curve(k)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.4" />
              <text x={right + 4} y={sy(scheil(0.95, k)) + 3} fontSize="8" fill="var(--text-secondary)">{SEGREGATION[key].name}</text>
              <circle cx={sx(fs)} cy={sy(scheil(fs, k))} r="2.8" fill="var(--signal)" />
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>Boron: <b>{num(scheil(fs, 0.8), 3)}</b></span>
        <span>Phosphorus: <b>{num(scheil(fs, 0.35), 3)}</b></span>
        <span>Gallium: <b>{num(scheil(fs, 0.008), 4)}</b></span>
      </p>
    </div>
  )
}
