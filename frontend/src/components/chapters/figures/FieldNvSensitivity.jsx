import { useState } from 'react'
import {
  NV_SINGLE_CONTRAST, cwSensitivity, t2StarS, t2EchoS, ramseySensitivity, echoSensitivity, fmtSens,
} from '../../../lib/quantum/fieldSensors.js'
import { logScale, decades, tenTo, pathOf, logSpace } from './fieldAxes.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - one NV, three ways to read a field.
 *
 * η against the wait τ for Ramsey (DC, decay T2*) and Hahn echo (AC, decay
 * T2 = 30 T2*), with the CW ODMR example of the diamond chapter as a flat
 * line. Each pulsed curve falls as 1/√τ until its decay takes over, so it
 * has a minimum at τ = T/2. Carbon purity sets T2*.
 */

const W = 300
const H = 190
const L = 46
const R = 12
const T = 14
const B = 34
const TAU = [1e-7, 1e-2]
const ETA = [1e-9, 1e-5]
const sx = logScale(TAU[0], TAU[1], L, W - R)
const sy = logScale(ETA[0], ETA[1], H - B, T)
const clampY = (v) => Math.min(Math.max(v, ETA[0]), ETA[1])

const PURITY = [
  { c13: 1.1, label: '1.1 % (natural)' },
  { c13: 0.11, label: '0.11 %' },
  { c13: 0.011, label: '0.011 %' },
]

const fmtTau = (s) => (s >= 1e-3 ? `${(s * 1e3).toPrecision(3)} ms` : `${(s * 1e6).toPrecision(3)} µs`)

export default function FieldNvSensitivity() {
  const [c13, setC13] = useState(1.1)
  const [logTau, setLogTau] = useState(-6)
  const tau = 10 ** logTau
  const t2s = t2StarS(c13)
  const t2 = t2EchoS(t2s)
  const C = NV_SINGLE_CONTRAST
  const cw = cwSensitivity()
  const ram = ramseySensitivity(C, tau, t2s)
  const echo = echoSensitivity(C, tau, t2)
  const taus = logSpace(TAU[0], TAU[1], 120)
  const curve = (f, T2) => pathOf(taus.filter((t) => t < 4 * T2).map((t) => [sx(t), sy(clampY(f(C, t, T2)))]))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Carbon 13 fraction">
          {PURITY.map((p) => (
            <button key={p.c13} type="button" className={`fig-dm-chip${c13 === p.c13 ? ' is-on' : ''}`}
              aria-pressed={c13 === p.c13} onClick={() => setC13(p.c13)}>{p.label}</button>
          ))}
        </div>
        <label className="fig-dm-slider">
          <span>Wait τ</span>
          <input type="range" min="-7" max="-2" step="0.05" value={logTau} onChange={(e) => setLogTau(Number(e.target.value))}
            aria-label="Wait time tau" aria-valuetext={fmtTau(tau)} />
          <b>{fmtTau(tau)}</b>
        </label>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '24rem', display: 'block', marginInline: 'auto' }} role="img"
        aria-label={`Sensitivity against wait time. At ${fmtTau(tau)}, Ramsey gives ${fmtSens(ram)} and echo ${fmtSens(echo)}; continuous wave ODMR gives ${fmtSens(cw)}.`}>
        <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="var(--border)" />
        <line x1={L} y1={T} x2={L} y2={H - B} stroke="var(--border)" />
        {decades(...TAU).map((e) => (
          <text key={`x${e}`} x={sx(10 ** e)} y={H - B + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{tenTo(e)}</text>
        ))}
        {decades(...ETA).map((e) => (
          <text key={`y${e}`} x={L - 4} y={sy(10 ** e) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{tenTo(e)}</text>
        ))}
        <text x={(L + W - R) / 2} y={H - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">wait τ (s)</text>
        <text x={10} y={(T + H - B) / 2} fontSize="9" textAnchor="middle" fill="var(--text-secondary)" transform={`rotate(-90 10 ${(T + H - B) / 2})`}>η (T/√Hz)</text>

        <line x1={L} y1={sy(cw)} x2={W - R} y2={sy(cw)} stroke="var(--border-strong)" strokeDasharray="4 3" />
        <text x={W - R} y={sy(cw) - 4} fontSize="8" textAnchor="end" fill="var(--text-muted)">CW ODMR</text>
        <path d={curve(ramseySensitivity, t2s)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <path d={curve(echoSensitivity, t2)} fill="none" stroke="var(--signal)" strokeWidth="2" strokeDasharray="5 3" />
        <line x1={sx(tau)} y1={T} x2={sx(tau)} y2={H - B} stroke="var(--border)" />
        {tau < 4 * t2s && <circle cx={sx(tau)} cy={sy(clampY(ram))} r="4" fill="var(--ch-accent)" />}
        {tau < 4 * t2 && <circle cx={sx(tau)} cy={sy(clampY(echo))} r="4" fill="var(--signal)" />}
        <text x={L + 6} y={T + 10} fontSize="8" fill="var(--ch-accent-text)">Ramsey (DC), T2* = {fmtTau(t2s)}</text>
        <text x={L + 6} y={T + 21} fontSize="8" fill="var(--signal)">Echo (AC), T2 = {fmtTau(t2)}</text>
      </svg>

      <p className="fig-dm-readout">
        <span>Ramsey: <b>{tau < 4 * t2s ? fmtSens(ram) : 'signal gone'}</b></span>
        <span>Echo: <b>{tau < 4 * t2 ? fmtSens(echo) : 'signal gone'}</b></span>
        <span>CW: <b>{fmtSens(cw)}</b></span>
        <span>Best τ: <b>{fmtTau(t2s / 2)}</b> and <b>{fmtTau(t2 / 2)}</b></span>
      </p>
      <SettledReadout text={`Carbon 13 at ${c13} percent, wait ${fmtTau(tau)}: Ramsey ${fmtSens(ram)}, echo ${fmtSens(echo)}.`} />
    </div>
  )
}
