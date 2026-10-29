import { useMemo, useState } from 'react'
import PsMap from './PsMap.jsx'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout'
import { svgStyle } from './deShared.js'
import { fmt, LEVELS } from './psShared.js'
import { grid, wigner, makeState, applyLoss, purity, fringeFactor } from '../../../lib/sensing/phaseSpace.js'

/**
 * Fig. A cat and what loss does to it. The even cat ∝ |2⟩ + |−2⟩ (coherent
 * states at x = ±2√2) has two blobs and, between them, fringes running
 * along p. The plot below is the cut W(0, p) through the fringes. Lower the
 * transmission η and the fringes fade by e^(−2(1 − η)·4) while the blobs
 * barely move.
 */
const L = 4.5
const ALPHA = 2

function Cut({ rho, label }) {
  const W = 200
  const H = 90
  const PAD = 24
  const ps = Array.from({ length: 201 }, (_, i) => -L + (2 * L * i) / 200)
  const ys = ps.map((p) => wigner(rho, 0, p))
  const top = 1 / Math.PI
  const sx = (x) => PAD + ((W - PAD - 8) * (x + L)) / (2 * L)
  const sy = (y) => 8 + ((H - 24) * (top - y)) / (2 * top)
  const d = ps.map((p, i) => `${i ? 'L' : 'M'}${sx(p).toFixed(1)} ${sy(ys[i]).toFixed(1)}`).join('')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(14)} role="img" aria-label={label}>
      <line x1={sx(-L)} y1={sy(0)} x2={sx(L)} y2={sy(0)} stroke="var(--border-strong)" />
      <text x={sx(-L) - 4} y={sy(top) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">1/π</text>
      <text x={sx(-L) - 4} y={sy(0) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">0</text>
      <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
      <text x={sx(L)} y={H - 4} fontSize="8" textAnchor="end" fill="var(--text-secondary)">W(0, p) against p</text>
    </svg>
  )
}

export default function PsCat() {
  const [eta, setEta] = useState(1)
  const rho = useMemo(() => applyLoss(makeState('cat', LEVELS.cat), eta), [eta])
  const g = useMemo(() => grid((x, p) => wigner(rho, x, p), L, 31), [rho])
  const w0 = wigner(rho, 0, 0)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="η" value={eta} min={0.5} max={1} step={0.05} onChange={setEta} aria="Transmission eta" show={(v) => v.toFixed(2)} />
      </div>
      <PsMap g={g} scale={1 / Math.PI} label={`Wigner function of an even cat state after transmission ${eta.toFixed(2)}. W at the origin is ${fmt(w0)}.`} />
      <Cut rho={rho} label="The cut through the cat's Wigner function along p at x = 0, through the fringes." />
      <p className="fig-dm-readout">
        <span>W(0, 0): <b>{fmt(w0)}</b></span>
        <span>Fringe factor: <b>{fmt(fringeFactor(ALPHA, eta))}</b></span>
        <span>Purity: <b>{fmt(purity(rho))}</b></span>
      </p>
      <SettledReadout text={`Transmission ${eta.toFixed(2)}: W(0, 0) is ${fmt(w0)}, fringes kept ${fmt(fringeFactor(ALPHA, eta))}.`} />
    </div>
  )
}
