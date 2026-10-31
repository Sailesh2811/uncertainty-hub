import SettledReadout from './SettledReadout'
import CsLogAxes from './CsLogAxes.jsx'
import { svgStyle } from './deShared.js'
import { logScale } from './snScales.js'
import { count3D, countFormula } from '../../../lib/optics/fieldQuantisation.js'

/**
 * Fig. - counting the modes of a 3 cm cube.
 *
 * Dots: the exact number of modes at or below f (every index at least 1, two
 * polarisations). Line: the smooth count 8π f³ V / (3c³). On log axes the line
 * is straight with slope 3, and the dots creep up to it as f grows.
 */

const L = 0.03
const V = L ** 3
const W = 280
const HH = 170
const box = { left: 34, right: W - 10, top: 10, bottom: HH - 28 }
const sx = logScale(1e10, 3e11, box.left, box.right)
const sy = logScale(1, 1e6, box.bottom, box.top)
const FS = [10, 15, 20, 30, 50, 70, 100, 150, 200].map((g) => g * 1e9)

export default function FqCounting() {
  let d = ''
  for (let k = 0; k <= 60; k += 1) {
    const f = 1e10 * 30 ** (k / 60)
    d += `${k ? 'L' : 'M'}${sx(f).toFixed(1)} ${sy(Math.max(1, countFormula(V, f))).toFixed(1)}`
  }
  const last = FS[FS.length - 1]
  const ratio = count3D(L, last) / countFormula(V, last)
  return (
    <div className="fig-dm-panel">
      <svg viewBox={`0 0 ${W} ${HH}`} style={svgStyle(21)} role="img"
        aria-label={`Modes of a 3 centimetre cube up to frequency f. Exact counts ${FS.map((f) => `${f / 1e9} gigahertz ${count3D(L, f)}`).join(', ')}. The smooth formula gives ${countFormula(V, last).toFixed(0)} at 200 gigahertz.`}>
        <CsLogAxes sx={sx} sy={sy} x0={1e10} x1={3e11} y0={1} y1={1e6} {...box} xLabel="f (Hz)" yLabel="modes at or below f" />
        <path d={d} fill="none" stroke="var(--text-secondary)" strokeWidth="1.4" />
        {FS.map((f) => {
          const n = count3D(L, f)
          return n > 0 ? <circle key={f} cx={sx(f)} cy={sy(n)} r="2.6" fill="var(--ch-accent)" /> : null
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>At 30 GHz: <b>{count3D(L, 30e9)}</b> against <b>{countFormula(V, 30e9).toFixed(1)}</b></span>
        <span>At 200 GHz: <b>{count3D(L, last).toLocaleString('en-US')}</b>, ratio <b>{ratio.toFixed(3)}</b></span>
      </p>
      <SettledReadout text={`3 centimetre cube: ${count3D(L, 30e9)} modes at 30 gigahertz, ratio to the formula ${ratio.toFixed(3)} at 200 gigahertz.`} />
    </div>
  )
}
