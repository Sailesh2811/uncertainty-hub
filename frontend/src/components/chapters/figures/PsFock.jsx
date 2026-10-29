import { useMemo, useState } from 'react'
import PsMap from './PsMap.jsx'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { svgStyle } from './deShared.js'
import { fmt } from './psShared.js'
import { grid, wigner, ketToRho, fockKet, negativeVolume } from '../../../lib/sensing/phaseSpace.js'

/**
 * Fig. Number states go negative. The map is W for |n⟩; the plot beneath is
 * the cut W(x, 0) along the x axis, with the zero line marked. W(0, 0) is
 * (−1)ⁿ/π, so every odd number state is negative at the centre.
 */
const L = 4
const OPTIONS = [0, 1, 2, 3, 4].map((n) => ({ value: n, label: `|${n}⟩` }))

function Cut({ rho, label }) {
  const W = 200
  const H = 90
  const PAD = 24
  const xs = Array.from({ length: 161 }, (_, i) => -L + (2 * L * i) / 160)
  const ys = xs.map((x) => wigner(rho, x, 0))
  const top = 1 / Math.PI
  const sx = (x) => PAD + ((W - PAD - 8) * (x + L)) / (2 * L)
  const sy = (y) => 8 + ((H - 24) * (top - y)) / (2 * top)
  const d = xs.map((x, i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(ys[i]).toFixed(1)}`).join('')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(14)} role="img" aria-label={label}>
      <line x1={sx(-L)} y1={sy(0)} x2={sx(L)} y2={sy(0)} stroke="var(--border-strong)" />
      <text x={sx(-L) - 4} y={sy(top) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">1/π</text>
      <text x={sx(-L) - 4} y={sy(0) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">0</text>
      <text x={sx(-L) - 4} y={sy(-top) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">−1/π</text>
      <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="1.8" />
      <text x={sx(L)} y={H - 4} fontSize="8" textAnchor="end" fill="var(--text-secondary)">W(x, 0) against x</text>
    </svg>
  )
}

export default function PsFock() {
  const [n, setN] = useState(1)
  const rho = useMemo(() => ketToRho(fockKet(n, 6)), [n])
  const g = useMemo(() => grid((x, p) => wigner(rho, x, p), L, 31), [rho])
  const neg = useMemo(() => negativeVolume(grid((x, p) => wigner(rho, x, p), 5, 61)), [rho])
  const w0 = wigner(rho, 0, 0)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Number state" options={OPTIONS} value={n} onChange={setN} />
      </div>
      <PsMap g={g} scale={1 / Math.PI} label={`Wigner function of the number state ${n}. W at the origin is ${fmt(w0)}.`} />
      <Cut rho={rho} label={`The cut through the Wigner function of the number state ${n} along the x axis.`} />
      <p className="fig-dm-readout">
        <span>W(0, 0): <b>{fmt(w0)}</b></span>
        <span>Negative volume: <b>{fmt(neg, 2)}</b></span>
      </p>
      <SettledReadout text={`Number state ${n}: W(0, 0) is ${fmt(w0)}, negative volume ${fmt(neg, 2)}.`} />
    </div>
  )
}
