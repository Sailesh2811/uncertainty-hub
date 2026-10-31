import { useState } from 'react'
import { purcellFactor, purcellLifetime, beta } from '../../../lib/optics/masterEquation.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import { Pow10 } from './snShared.jsx'
import { lin, logScale, svgStyle } from './snScales.js'

/**
 * Fig. - the Purcell effect. The emission rate into the cavity mode,
 * relative to free space, against the emitter's detuning from the cavity
 * in cavity linewidths: F/(1 + 4x²), a Lorentzian of height F on log axes.
 * The dashed line at 1 is free space. Q is set as a power of ten.
 */

const W = 280
const H = 150
const L = 30
const R = 10
const T = 10
const B = 24
const sx = lin(-5, 5, L, W - R)
const sy = logScale(0.01, 1e4, H - B, T)
const TAU0_NS = 1

export default function MqPurcell() {
  const [logQ, setLogQ] = useState(3)
  const [vol, setVol] = useState(1)
  const Q = 10 ** logQ
  const F = purcellFactor(Q, vol)
  const tau = purcellLifetime(TAU0_NS, F)
  const curve = Array.from({ length: 201 }, (_, i) => -5 + i * 0.05)
    .map((x, i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(Math.max(0.01, F / (1 + 4 * x * x))).toFixed(1)}`).join('')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Q" value={logQ} min={2} max={5} step={0.1} onChange={setLogQ} aria="Quality factor, as a power of ten"
          show={() => Math.round(Q).toLocaleString('en-US')} />
        <OsSlider label="V in (λ/n)³" value={vol} min={0.5} max={10} step={0.5} onChange={setVol} aria="Mode volume in cubic wavelengths" />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Emission into the cavity relative to free space against detuning. Purcell factor ${F.toFixed(1)}.`}>
        <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="var(--border-strong)" />
        <line x1={L} y1={T} x2={L} y2={H - B} stroke="var(--border-strong)" />
        {[-2, 0, 2, 4].map((e) => <Pow10 key={e} x={L - 4} y={sy(10 ** e) + 3} e={e} anchor="end" />)}
        {[-4, -2, 0, 2, 4].map((x) => (
          <text key={x} x={sx(x)} y={H - B + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{x < 0 ? `−${-x}` : x}</text>
        ))}
        <text x={W - R} y={H - 3} fontSize="8" textAnchor="end" fill="var(--text-secondary)">detuning (cavity linewidths)</text>
        <line x1={L} y1={sy(1)} x2={W - R} y2={sy(1)} stroke="var(--text-muted)" strokeDasharray="4 3" />
        <text x={W - R - 2} y={sy(1) - 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">free space</text>
        <path d={curve} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
      </svg>
      <p className="fig-dm-readout">
        <span>F: <b>{F.toFixed(1)}</b></span>
        <span>Lifetime from 1 ns: <b>{(tau * 1000).toFixed(1)} ps</b></span>
        <span>Into the mode: <b>{(100 * beta(F)).toFixed(1)}%</b></span>
      </p>
      <SettledReadout text={`Q ${Math.round(Q)}, volume ${vol}: Purcell factor ${F.toFixed(1)}, lifetime ${(tau * 1000).toFixed(1)} picoseconds.`} />
    </div>
  )
}
