import { useMemo, useState } from 'react'
import { haarUnitary, decompose, meshSplitters, reckDepth, clementsDepth, abs2 } from '../../../lib/quantum/photonics.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - any mode unitary is a mesh of beam splitters.
 *
 * A seeded Haar-random m by m unitary is taken apart into 2 by 2 cells on
 * neighbouring modes (the triangular scheme of Reck et al. 1994), then put
 * back together; the reconstruction error is printed. The grid on the right
 * shows |U_jk|², the probability that a photon entering k leaves in j.
 */

const SIZES = [3, 4, 5, 6]

export default function PhotMesh() {
  const [m, setM] = useState(4)
  const [seed, setSeed] = useState(1)
  // Memoised: the Haar draw and the decomposition depend only on m and the
  // seed, so a re-render that changes neither should not redo them.
  const { U, cells, error } = useMemo(() => {
    const u = haarUnitary(m, seed)
    return { U: u, ...decompose(u) }
  }, [m, seed])


  const W = 320
  const H = 150
  const top = 18
  const gap = (H - 2 * top) / (m - 1)
  const y = (k) => top + k * gap
  const x0 = 20
  const step = 150 / Math.max(cells.length, 1)
  const cell = 14
  const gx = 200
  const g = Math.min(18, (H - 20) / m)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Number of modes">
          {SIZES.map((k) => (
            <button key={k} type="button" className={`fig-dm-chip${m === k ? ' is-on' : ''}`} aria-pressed={m === k}
              onClick={() => setM(k)}>m = {k}</button>
          ))}
          <button type="button" className="fig-dm-chip" onClick={() => setSeed((s) => s + 1)}>New unitary</button>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '26rem', display: 'block', marginInline: 'auto' }} role="img"
        aria-label={`A ${m} mode unitary built from ${cells.length} two mode cells. Reconstruction error below 10 to the minus 10.`}>
        {Array.from({ length: m }, (_, k) => (
          <g key={k}>
            <line x1={x0} y1={y(k)} x2={x0 + 160} y2={y(k)} stroke="var(--border)" />
            <text x={x0 - 6} y={y(k) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{k}</text>
          </g>
        ))}
        {cells.map((c, i) => {
          const cx = x0 + 6 + step * (i + 0.5)
          return (
            <g key={i}>
              <rect x={cx - cell / 2} y={y(c.modes[0]) - 3} width={cell} height={gap + 6} rx="2"
                fill="var(--surface-soft)" stroke="var(--ch-accent)" />
              <text x={cx} y={(y(c.modes[0]) + y(c.modes[1])) / 2 + 3} fontSize="7" textAnchor="middle" fill="var(--text-secondary)">{i + 1}</text>
            </g>
          )
        })}
        {U.map((row, j) => row.map((z, k) => (
          <rect key={`${j}-${k}`} x={gx + k * g} y={10 + j * g} width={g - 2} height={g - 2}
            fill="var(--ch-accent)" opacity={Math.max(0.05, Math.min(1, abs2(z) * 2))} />
        )))}
        <text x={gx} y={H - 2} fontSize="8" fill="var(--text-muted)">|U|², input across</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Cells: <b>{cells.length}</b> = m(m − 1)/2 = <b>{meshSplitters(m)}</b></span>
        <span>Depth, triangle: <b>{reckDepth(m)}</b>; rectangle: <b>{clementsDepth(m)}</b></span>
        <span>Rebuilt from the cells, error: <b>{error < 1e-10 ? 'below 10⁻¹⁰' : error.toExponential(1)}</b></span>
      </p>
      <SettledReadout text={`${m} modes: ${cells.length} cells rebuild the unitary exactly.`} />
    </div>
  )
}
