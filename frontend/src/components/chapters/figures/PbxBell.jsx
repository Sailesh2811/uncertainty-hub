import { useState } from 'react'
import { bellTest, sOfVisibility, apparentVisibility } from '../../../lib/lab/photons.js'
import { svgStyle, lin } from './snScales.js'
import { Chips } from './snShared.jsx'
import { ACCIDENTALS, VISIBILITIES, num, pm } from './pbxShared.js'

/**
 * Fig. - The CHSH value S against the source visibility V.
 *
 * The solid line is 2√2 V, the value with no accidentals. It crosses the
 * local bound S = 2 at V = 1/√2. With a flat accidental rate and nothing
 * subtracted, the apparent visibility drops and S follows the dashed line;
 * dots are seeded runs (hollow: raw, filled: accidentals subtracted).
 */

const W = 300
const H = 180
const left = 34
const right = W - 12
const top = 10
const bottom = H - 28
const sx = lin(0.5, 1, left, right)
const sy = lin(1.2, 3, bottom, top)
const Vs = Array.from({ length: 51 }, (_, i) => 0.5 + i / 100)

export default function PbxBell() {
  const [acc, setAcc] = useState(300)
  const runs = VISIBILITIES.map((V) => ({ V, r: bellTest({ V, acc }) }))
  const ideal = Vs.map((V, i) => `${i ? 'L' : 'M'}${sx(V).toFixed(1)} ${sy(sOfVisibility(V)).toFixed(1)}`).join('')
  const seen = Vs.map((V, i) => `${i ? 'L' : 'M'}${sx(V).toFixed(1)} ${sy(sOfVisibility(apparentVisibility(V, acc))).toFixed(1)}`).join('')
  const at95 = runs.find((x) => x.V === 0.95).r
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Accidentals per second" options={ACCIDENTALS.map((v) => ({ value: v, label: `${v} /s` }))} value={acc} onChange={setAcc} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`With ${acc} accidentals per second, a source of visibility 0.95 gives S = ${num(at95.raw.value, 3)} raw and ${num(at95.corrected.value, 3)} with accidentals subtracted.`}>
        <rect x={left} y={sy(2)} width={right - left} height={bottom - sy(2)} fill="var(--surface-soft)" />
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[1.5, 2, 2.5, 3].map((v) => <text key={v} x={left - 4} y={sy(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{num(v, 1)}</text>)}
        {[0.5, 0.6, 0.7, 0.8, 0.9, 1].map((v) => <text key={v} x={sx(v)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{num(v, 1)}</text>)}
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">source visibility V</text>
        <text x={left + 4} y={top + 7} fontSize="8" fill="var(--text-secondary)">S</text>
        <line x1={left} y1={sy(2)} x2={right} y2={sy(2)} stroke="var(--text-primary)" />
        <text x={left + 4} y={sy(2) + 10} fontSize="7" fill="var(--text-primary)">local bound S = 2</text>
        <line x1={left} y1={sy(2 * Math.SQRT2)} x2={right} y2={sy(2 * Math.SQRT2)} stroke="var(--text-muted)" strokeDasharray="1 2" />
        <text x={left + 4} y={sy(2 * Math.SQRT2) - 3} fontSize="7" fill="var(--text-muted)">2√2</text>
        <path d={ideal} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.6" />
        {acc > 0 && <path d={seen} fill="none" stroke="var(--text-secondary)" strokeWidth="1.2" strokeDasharray="4 2" />}
        {runs.map(({ V, r }) => (
          <g key={V}>
            <circle cx={sx(V)} cy={sy(r.raw.value)} r="2.6" fill="var(--bg-card)" stroke="var(--text-secondary)" />
            <circle cx={sx(V)} cy={sy(r.corrected.value)} r="2.2" fill="var(--ch-accent, var(--accent))" />
          </g>
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>V = 0.95, raw: <b>{pm(at95.raw.value, at95.raw.sigma)}</b></span>
        <span>Subtracted: <b>{pm(at95.corrected.value, at95.corrected.sigma)}</b></span>
        <span>Apparent V: <b>{num(apparentVisibility(0.95, acc), 3)}</b></span>
      </p>
    </div>
  )
}
