import { useMemo, useState } from 'react'
import { monoOmega, diatomicOmega, ringCheck } from '../../../lib/solid/phonons.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num, sci, curve } from './phShared.js'

/**
 * Fig. - a finite ring has only N allowed k per branch.
 *
 * A ring of N cells closes on itself, so the wave must fit a whole number of
 * times: k = 2πm/(Na). The dots are the dispersion at those k. The readout
 * diagonalises the ring's dynamical matrix directly and compares every
 * frequency with the dots: they agree to rounding.
 */

const W = 300
const H = 140
const SIZES = [4, 8, 16].map((n) => ({ value: n, label: `N = ${n}` }))
const KINDS = [
  { value: 'mono', label: 'Monatomic' },
  { value: 'diatomic', label: 'Diatomic' },
]

export default function PhRing() {
  const [N, setN] = useState(8)
  const [kind, setKind] = useState('mono')
  const r = useMemo(() => ringCheck(N, kind), [N, kind])
  const s = scales({ W, H, x0: -1, x1: 1, y0: 0, y1: 2.2 })
  const p = { M1: 2, M2: 1 }

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Ring size" options={SIZES} value={N} onChange={setN} />
        <Chips label="Chain" options={KINDS} value={kind} onChange={setKind} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`A ring of ${N} cells has ${r.modes} modes, at ${N} allowed wavevectors per branch.`}>
        <Axes s={s} xTicks={[-1, 0, 1]} yTicks={[0, 1, 2]} xLabel="k (π/a)" yLabel="ω" fmtX={(v) => num(v, 0)} fmtY={(v) => num(v, 0)} />
        {kind === 'mono' ? (
          <path d={curve((x) => monoOmega(x * Math.PI), -1, 1, s.sx, s.sy)} fill="none" stroke="var(--border-strong)" strokeWidth="1" />
        ) : (
          <>
            <path d={curve((x) => diatomicOmega(x * Math.PI, p).acoustic, -1, 1, s.sx, s.sy)} fill="none" stroke="var(--border-strong)" strokeWidth="1" />
            <path d={curve((x) => diatomicOmega(x * Math.PI, p).optical, -1, 1, s.sx, s.sy)} fill="none" stroke="var(--border-strong)" strokeWidth="1" />
          </>
        )}
        {r.dots.map((d, i) => <circle key={i} cx={s.sx(d.k / Math.PI)} cy={s.sy(d.w)} r="3" fill="var(--ch-accent)" />)}
      </svg>
      <p className="fig-dm-readout">
        <span>Allowed k per branch: <b>{N}</b></span>
        <span>Modes: <b>{r.modes}</b></span>
        <span>Largest gap, matrix against formula: <b>{sci(r.maxDiff)}</b></span>
      </p>
    </div>
  )
}
