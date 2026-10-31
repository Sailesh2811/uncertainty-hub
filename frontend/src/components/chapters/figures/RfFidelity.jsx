import { useState } from 'react'
import { assignment, bestIntegration } from '../../../lib/lab/rf.js'
import { svgStyle, lin } from './snScales.js'
import { Chips } from './snShared.jsx'
import { num, pct } from './rfShared.js'

/**
 * Fig. - Assignment fidelity against integration time.
 *
 * Integrating longer narrows both blobs as 1/√τ, but gives an excited qubit
 * more time to decay. The curve rises, peaks and falls. With T1 = 50 µs the
 * best is 98.72% at 2.14 µs; with T1 = 200 µs it is 99.59% at 2.80 µs.
 */

const W = 300
const H = 170
const TMAX = 8

export default function RfFidelity() {
  const [t1, setT1] = useState(50)
  const left = 34
  const right = W - 10
  const top = 10
  const bottom = H - 28
  const sx = lin(0, TMAX, left, right)
  const sy = lin(0.9, 1, bottom, top)
  const curve = (T1) => {
    let d = ''
    for (let i = 1; i <= 160; i += 1) {
      const t = (TMAX * i) / 160
      const f = Math.max(0.9, assignment(t, { t1Us: T1 }).fidelity)
      d += `${i > 1 ? 'L' : 'M'}${sx(t).toFixed(1)} ${sy(f).toFixed(1)}`
    }
    return d
  }
  const best = bestIntegration({ t1Us: t1 })
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="T1" options={[50, 200].map((v) => ({ value: v, label: `T1 = ${v} µs` }))} value={t1} onChange={setT1} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Fidelity against integration time for T1 = ${t1} microseconds: best ${pct(best.fidelity)} at ${num(best.tauUs, 2)} microseconds.`}>
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[0.9, 0.95, 1].map((v) => (
          <text key={v} x={left - 4} y={sy(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{num(v * 100, 0)}%</text>
        ))}
        {[0, 2, 4, 6, 8].map((v) => (
          <text key={v} x={sx(v)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v}</text>
        ))}
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">integration time τ (µs)</text>
        {[50, 200].map((T1) => (
          <path key={T1} d={curve(T1)} fill="none" stroke={T1 === t1 ? 'var(--ch-accent, var(--accent))' : 'var(--text-muted)'} strokeWidth={T1 === t1 ? 1.8 : 1} />
        ))}
        <line x1={sx(best.tauUs)} y1={top} x2={sx(best.tauUs)} y2={bottom} stroke="var(--border-strong)" strokeDasharray="3 3" />
      </svg>
      <p className="fig-dm-readout">
        <span>Best integration time: <b>{num(best.tauUs, 2)} µs</b></span>
        <span>Best fidelity: <b>{pct(best.fidelity)}</b></span>
      </p>
    </div>
  )
}
