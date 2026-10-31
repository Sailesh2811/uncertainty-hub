import { useState } from 'react'
import { trapRates, trapSumPsd, telegraphPsd, trapRipple, trapBand } from '../../../lib/sensing/classicalNoise.js'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { logScale, svgStyle } from './snScales.js'
import CsLogAxes from './CsLogAxes.jsx'

/**
 * Fig. - many traps add up to 1/f (McWhorter).
 *
 * N traps of equal size, each switching symmetrically, with rates spread
 * evenly in log rate from 1 to 10⁴ per second. Faint: each trap's
 * Lorentzian. Accent: their sum. Dashed: a pure 1/f line. The shaded band,
 * 1.6 Hz to 160 Hz, is where the readout measures how far the sum is from
 * 1/f: the largest f·S(f) over the smallest.
 */

const W = 280
const H = 160
const F0 = 0.01
const F1 = 1e5
const G0 = 1
const G1 = 1e4
const N_OPTIONS = [1, 3, 5, 9].map((n) => ({ value: n, label: `${n} trap${n === 1 ? '' : 's'}` }))
const box = { left: 34, right: W - 10, top: 10, bottom: H - 28 }
const sx = logScale(F0, F1, box.left, box.right)
const Y0 = 1e-7
const Y1 = 10
const sy = logScale(Y0, Y1, box.bottom, box.top)

const curve = (f) => {
  let d = ''
  for (let i = 0; i <= 90; i += 1) {
    const x = 10 ** (Math.log10(F0) + ((Math.log10(F1) - Math.log10(F0)) * i) / 90)
    const y = Math.min(Y1, Math.max(Y0, f(x)))
    d += `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`
  }
  return d
}

export default function CsMcWhorter() {
  const [n, setN] = useState(5)
  const rates = trapRates(n, G0, G1)
  const ripple = trapRipple(rates, G0, G1)
  const [b0, b1] = trapBand(G0, G1)
  // A 1/f guide through the sum at the middle of the band.
  const fm = Math.sqrt(b0 * b1)
  const k = fm * trapSumPsd(fm, rates)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Number of traps" options={N_OPTIONS} value={n} onChange={setN} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`The summed spectrum of ${n} traps against a one over f line. In the band, the sum is within a factor ${ripple.toFixed(2)} of one over f.`}>
        <rect x={sx(b0)} y={box.top} width={sx(b1) - sx(b0)} height={box.bottom - box.top} fill="var(--signal)" opacity="0.08" />
        <CsLogAxes sx={sx} sy={sy} x0={F0} x1={F1} y0={Y0} y1={Y1} {...box} xLabel="frequency f (Hz)" yLabel="S(f)" every={2} />
        {rates.map((g) => (
          <path key={g} d={curve((f) => telegraphPsd(f, { up: g / 2, down: g / 2 }))} fill="none" stroke="var(--text-muted)" strokeWidth="0.8" />
        ))}
        <path d={curve((f) => k / f)} fill="none" stroke="var(--text-secondary)" strokeDasharray="3 3" />
        <path d={curve((f) => trapSumPsd(f, rates))} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
      </svg>

      <p className="fig-dm-readout">
        <span>Traps per decade of rate: <b>{n === 1 ? '·' : ((n - 1) / 4).toFixed(2)}</b></span>
        <span>Largest over smallest f·S(f): <b>{ripple.toFixed(2)}</b></span>
      </p>
      <SettledReadout text={`${n} traps: the sum is within a factor ${ripple.toFixed(2)} of one over f in the band.`} />
    </div>
  )
}
