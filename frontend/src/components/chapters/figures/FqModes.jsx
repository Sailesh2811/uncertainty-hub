import { useState } from 'react'
import OsSlider from './OsSlider.jsx'
import SettledReadout from './SettledReadout'
import { svgStyle } from './deShared.js'
import { mode1D } from '../../../lib/optics/fieldQuantisation.js'

/**
 * Fig. - the standing-wave modes of a 1D cavity.
 *
 * Two mirrors a distance L apart. Mode n is sin(nπz/L): the field is zero at
 * both mirrors and has n half wavelengths between them, so its frequency is
 * n c / 2L. Drag L and the whole ladder of frequencies moves together.
 */

const W = 300
const H = 170
const X0 = 30
const X1 = 270
const ROW = 34
const MODES = [1, 2, 3, 4]

export default function FqModes() {
  const [cm, setCm] = useState(2.5)
  const L = cm / 100
  const ghz = (n) => mode1D(L, n) / 1e9

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="L" value={cm} min={1} max={5} step={0.5} onChange={setCm} aria="Mirror spacing L in centimetres"
          show={(v) => `${v.toFixed(1)} cm`} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Cavity of length ${cm.toFixed(1)} centimetres. Modes 1 to 4 at ${MODES.map((n) => ghz(n).toFixed(2)).join(', ')} gigahertz.`}>
        <rect x={X0 - 6} y={8} width="6" height={H - 16} fill="var(--text-secondary)" />
        <rect x={X1} y={8} width="6" height={H - 16} fill="var(--text-secondary)" />
        {MODES.map((n, i) => {
          const yc = 26 + i * ROW
          let d = ''
          for (let k = 0; k <= 120; k += 1) {
            const z = k / 120
            d += `${k ? 'L' : 'M'}${(X0 + (X1 - X0) * z).toFixed(1)} ${(yc - 12 * Math.sin(n * Math.PI * z)).toFixed(1)}`
          }
          return (
            <g key={n}>
              <line x1={X0} y1={yc} x2={X1} y2={yc} stroke="var(--border)" />
              <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
              <text x={X0 + 4} y={yc - 14} fontSize="8" fill="var(--text-secondary)">n = {n}</text>
              <text x={X1 - 4} y={yc - 14} fontSize="8" textAnchor="end" fill="var(--text-primary)" fontFamily="var(--font-mono)">{ghz(n).toFixed(2)} GHz</text>
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>Lowest mode: <b>{ghz(1).toFixed(3)} GHz</b></span>
        <span>Spacing c/2L: <b>{ghz(1).toFixed(3)} GHz</b></span>
      </p>
      <SettledReadout text={`L ${cm.toFixed(1)} centimetres: lowest mode ${ghz(1).toFixed(3)} gigahertz.`} />
    </div>
  )
}
