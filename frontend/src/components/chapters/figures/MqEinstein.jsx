import { useState } from 'react'
import { hydrogenLymanAlpha, rateAtFrequency, C_LIGHT, sci } from '../../../lib/optics/masterEquation.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import CsLogAxes from './CsLogAxes.jsx'
import { logScale, svgStyle } from './snScales.js'

/**
 * Fig. - the Einstein A coefficient against wavelength, for one fixed
 * dipole: hydrogen's 2p to 1s, e × 0.745 a0. A ∝ ω³ ∝ 1/λ³, a straight line
 * of slope −3 on log axes. The cyan dot is the chosen wavelength; the ring
 * is Lyman alpha itself. The slider is log10 of the wavelength in metres.
 */

const W = 280
const H = 160
const X0 = 1e-7
const X1 = 1e-1
const Y0 = 1e-12
const Y1 = 1e10
const L = 30
const R = 10
const T = 10
const B = 26
const sx = logScale(X0, X1, L, W - R)
const sy = logScale(Y0, Y1, H - B, T)
const LY = hydrogenLymanAlpha()

function fmtTime(sec) {
  if (sec < 1e-6) return `${(sec * 1e9).toFixed(2)} ns`
  if (sec < 1e-3) return `${(sec * 1e6).toFixed(2)} µs`
  if (sec < 1) return `${(sec * 1e3).toFixed(2)} ms`
  if (sec < 86400) return `${sec.toFixed(1)} s`
  if (sec < 3.156e7) return `${(sec / 86400).toFixed(1)} days`
  return `${(sec / 3.156e7).toFixed(2)} years`
}

function fmtLength(m) {
  if (m < 1e-6) return `${(m * 1e9).toFixed(1)} nm`
  if (m < 1e-3) return `${(m * 1e6).toFixed(1)} µm`
  if (m < 1e-2) return `${(m * 1e3).toFixed(1)} mm`
  return `${(m * 100).toFixed(1)} cm`
}

export default function MqEinstein() {
  const [logL, setLogL] = useState(-6.915)
  const lambda = 10 ** logL
  const { A, lifetime } = rateAtFrequency(C_LIGHT / lambda, LY.dipole)
  const line = `M${sx(X0).toFixed(1)} ${sy(rateAtFrequency(C_LIGHT / X0, LY.dipole).A).toFixed(1)}L${sx(X1).toFixed(1)} ${sy(rateAtFrequency(C_LIGHT / X1, LY.dipole).A).toFixed(1)}`

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Wavelength" value={logL} min={-7} max={-1} step={0.005} onChange={setLogL}
          aria="Wavelength, as a power of ten in metres" show={() => fmtLength(lambda)} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Spontaneous emission rate against wavelength for the hydrogen 2p dipole. At ${fmtLength(lambda)} the rate is ${A.toExponential(2)} per second and the lifetime ${fmtTime(lifetime)}.`}>
        <CsLogAxes sx={sx} sy={sy} x0={X0} x1={X1} y0={Y0} y1={Y1} left={L} right={W - R} top={T} bottom={H - B} xLabel="wavelength (m)" yLabel="A (per s)" every={2} />
        <path d={line} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <circle cx={sx(LY.wavelength)} cy={sy(LY.A)} r="5" fill="none" stroke="var(--text-secondary)" />
        <circle cx={sx(lambda)} cy={sy(A)} r="3.5" fill="var(--signal)" />
      </svg>
      <p className="fig-dm-readout">
        <span>A: <b>{sci(A, 2)} per s</b></span>
        <span>Lifetime: <b>{fmtTime(lifetime)}</b></span>
      </p>
      <SettledReadout text={`At ${fmtLength(lambda)}: lifetime ${fmtTime(lifetime)}.`} />
    </div>
  )
}
