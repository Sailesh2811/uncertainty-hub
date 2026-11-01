import { useState } from 'react'
import { rcCorner, rcLowPass, dB } from '../../../lib/lab/electronics.js'
import SettledReadout from './SettledReadout'
import OsSlider from './OsSlider.jsx'
import { svgStyle, logScale, lin } from './snScales.js'

/**
 * Fig. - the Bode plot of an RC low-pass with R = 1 kΩ and C = 100 nF.
 * Top: gain in dB against log frequency, flat then falling 20 dB per decade
 * past the corner fc = 1/(2πRC) = 1.59 kHz. Bottom: the phase, −45° at fc.
 * The slider moves a probe frequency and reads both.
 */

const W = 300
const H = 170
const R = 1e3
const C = 100e-9
const F1 = 10
const F2 = 1e6

const hz = (f) => (f >= 1e3 ? `${(f / 1e3).toPrecision(3)} kHz` : `${f.toPrecision(3)} Hz`)

export default function ElRc() {
  const fc = rcCorner(R, C)
  // The slider is log10(f/fc), so fc and ten times fc are exact stops.
  const [lr, setLr] = useState(0)
  const f = fc * 10 ** lr
  const r = rcLowPass(f, fc)
  const g = dB(r.gain)
  const sx = logScale(F1, F2, 34, W - 10)
  const sg = lin(-60, 5, 84, 8)
  const sp = lin(-90, 0, 156, 104)
  let dg = ''
  let dp = ''
  for (let i = 0; i <= 200; i += 1) {
    const x = F1 * (F2 / F1) ** (i / 200)
    const y = rcLowPass(x, fc)
    dg += `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sg(dB(y.gain)).toFixed(1)}`
    dp += `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sp(y.phaseDeg).toFixed(1)}`
  }

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Frequency" value={lr} min={-2} max={2.5} step={0.1} onChange={setLr} aria="Frequency as a power of ten times the corner"
          show={(v) => hz(fc * 10 ** v)} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`RC low-pass, corner 1.59 kilohertz. At ${hz(f)} the gain is ${g.toFixed(1)} decibels and the phase ${r.phaseDeg.toFixed(1)} degrees.`}>
        <line x1={34} y1={84} x2={W - 10} y2={84} stroke="var(--border-strong)" />
        <line x1={34} y1={8} x2={34} y2={84} stroke="var(--border-strong)" />
        {[0, -20, -40, -60].map((t) => <text key={t} x={30} y={sg(t) + 3} fontSize="7.5" textAnchor="end" fill="var(--text-muted)">{t === 0 ? '0' : `−${-t}`}</text>)}
        <text x={38} y={16} fontSize="7.5" fill="var(--text-secondary)">gain, dB</text>
        <path d={dg} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
        <line x1={34} y1={156} x2={W - 10} y2={156} stroke="var(--border-strong)" />
        <line x1={34} y1={104} x2={34} y2={156} stroke="var(--border-strong)" />
        {[0, -45, -90].map((t) => <text key={t} x={30} y={sp(t) + 3} fontSize="7.5" textAnchor="end" fill="var(--text-muted)">{t === 0 ? '0°' : `−${-t}°`}</text>)}
        <text x={38} y={112} fontSize="7.5" fill="var(--text-secondary)">phase</text>
        <path d={dp} fill="none" stroke="var(--ch-accent)" strokeWidth="1.6" />
        {[10, 100, 1e3, 1e4, 1e5, 1e6].map((t) => (
          <text key={t} x={sx(t)} y={167} fontSize="7" textAnchor="middle" fill="var(--text-muted)">{t >= 1e3 ? `${t / 1e3} k` : t}</text>
        ))}
        <line x1={sx(fc)} y1={8} x2={sx(fc)} y2={156} stroke="var(--border)" strokeDasharray="3 2" />
        <line x1={sx(f)} y1={8} x2={sx(f)} y2={156} stroke="var(--signal)" />
        <circle cx={sx(f)} cy={sg(g)} r="2.6" fill="var(--signal)" />
        <circle cx={sx(f)} cy={sp(r.phaseDeg)} r="2.6" fill="var(--signal)" />
      </svg>

      <p className="fig-dm-readout">
        <span>fc <b>1.59 kHz</b></span>
        <span>Gain <b>{g < -0.05 ? `−${(-g).toFixed(1)}` : '0.0'} dB</b></span>
        <span>Phase <b>{r.phaseDeg < -0.05 ? `−${(-r.phaseDeg).toFixed(1)}` : '0.0'}°</b></span>
      </p>
      <SettledReadout text={`At ${hz(f)}: gain ${g.toFixed(1)} decibels, phase ${r.phaseDeg.toFixed(1)} degrees.`} />
    </div>
  )
}
