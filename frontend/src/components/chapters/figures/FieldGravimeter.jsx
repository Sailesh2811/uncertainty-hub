import { useState } from 'react'
import { deltaGPerShot, MICROGAL, FREE_AIR_GRADIENT } from '../../../lib/quantum/fieldSensors.js'
import { logScale, decades, tenTo, pathOf } from './fieldAxes.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - how fast a gravimeter averages down.
 *
 * δg per shot = 1/(C √N k_eff T²) at the atom shot noise limit, one shot a
 * second, averaged as 1/√(shots). Axes in µGal (10⁻⁸ m/s²). The dashed line
 * is the change in g from raising the instrument by 1 cm (free-air gradient
 * 3.086 × 10⁻⁶ s⁻²). The ideal limit only: real instruments are limited by
 * vibration well above it.
 */

const W = 300
const H = 180
const L = 42
const R = 12
const TOP = 12
const B = 32
const SEC = [1, 1e5]
const UG = [1e-4, 1e3]
const sx = logScale(SEC[0], SEC[1], L, W - R)
const sy = logScale(UG[0], UG[1], H - B, TOP)
const ONE_CM = FREE_AIR_GRADIENT * 0.01 / MICROGAL

export default function FieldGravimeter() {
  const [logN, setLogN] = useState(6)
  const [C, setC] = useState(0.5)
  const [T, setT] = useState(0.1)
  const shot = deltaGPerShot({ C, N: 10 ** logN, T }) / MICROGAL
  const at = (s) => shot / Math.sqrt(s)
  const hour = at(3600)
  const clamp = (v) => Math.min(Math.max(v, UG[0]), UG[1])
  const pts = [SEC[0], SEC[1]].map((s) => [sx(s), sy(clamp(at(s)))])

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Atoms N</span>
          <input type="range" min="3" max="7" step="1" value={logN} onChange={(e) => setLogN(Number(e.target.value))}
            aria-label="Atoms per shot, power of ten" aria-valuetext={`10 to the ${logN}`} />
          <b>{tenTo(logN)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>Contrast C</span>
          <input type="range" min="0.1" max="1" step="0.05" value={C} onChange={(e) => setC(Number(e.target.value))}
            aria-label="Contrast C" aria-valuetext={C.toFixed(2)} />
          <b>{C.toFixed(2)}</b>
        </label>
        <label className="fig-dm-slider">
          <span>Gap T</span>
          <input type="range" min="0.02" max="0.3" step="0.01" value={T} onChange={(e) => setT(Number(e.target.value))}
            aria-label="Pulse separation T" aria-valuetext={`${T.toFixed(2)} s`} />
          <b>{T.toFixed(2)} s</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '24rem', display: 'block', marginInline: 'auto' }} role="img"
        aria-label={`Gravity resolution against averaging time. ${shot.toPrecision(3)} microgal per shot, ${hour.toPrecision(3)} after an hour.`}>
        <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="var(--border)" />
        <line x1={L} y1={TOP} x2={L} y2={H - B} stroke="var(--border)" />
        {decades(...SEC).map((e) => (
          <text key={`x${e}`} x={sx(10 ** e)} y={H - B + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{tenTo(e)}</text>
        ))}
        {decades(...UG).filter((e) => e % 2 === 1 || e === 0).map((e) => (
          <text key={`y${e}`} x={L - 4} y={sy(10 ** e) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{tenTo(e)}</text>
        ))}
        <text x={(L + W - R) / 2} y={H - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">averaging time (s), one shot a second</text>
        <text x={10} y={(TOP + H - B) / 2} fontSize="9" textAnchor="middle" fill="var(--text-secondary)" transform={`rotate(-90 10 ${(TOP + H - B) / 2})`}>δg (µGal)</text>
        <line x1={L} y1={sy(ONE_CM)} x2={W - R} y2={sy(ONE_CM)} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <text x={W - R} y={sy(ONE_CM) - 4} fontSize="8" textAnchor="end" fill="var(--text-muted)">1 cm of height</text>
        <line x1={sx(3600)} y1={TOP} x2={sx(3600)} y2={H - B} stroke="var(--border)" strokeDasharray="2 3" />
        <text x={sx(3600)} y={TOP + 8} fontSize="8" textAnchor="middle" fill="var(--text-muted)">1 h</text>
        <path d={pathOf(pts)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(3600)} cy={sy(clamp(hour))} r="4" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>Per shot: <b>{shot.toPrecision(3)} µGal</b></span>
        <span>After an hour: <b>{hour.toPrecision(3)} µGal</b></span>
        <span>1 cm of height: <b>{ONE_CM.toPrecision(3)} µGal</b></span>
      </p>
      <SettledReadout text={`${shot.toPrecision(3)} microgal per shot, ${hour.toPrecision(3)} after an hour.`} />
    </div>
  )
}
