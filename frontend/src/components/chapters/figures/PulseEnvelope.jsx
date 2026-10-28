import { useState } from 'react'
import { squareEnvelope, gaussianEnvelope, spectrumAt, amplitudeForAngleMHz } from '../../../lib/quantum/pulses.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - two envelopes with the same area, and their spectra.
 *
 * Top: a square and a lifted Gaussian (σ = t_g/4) of the same length, each
 * scaled so its area is π. Bottom: the spectral weight of each at an offset
 * from the carrier, on a log scale, with the 1 to 2 transition marked 250 MHz
 * away. The Gaussian's weight falls off far faster.
 */

const W = 300
const H1 = 110
const H2 = 130
const PAD = 28
const FMAX = 400
const LOG_MIN = -4
const fx = (f) => PAD + ((W - 2 * PAD) * f) / FMAX
const ly = (v) => { const l = Math.max(LOG_MIN, Math.log10(Math.max(v, 1e-12))); return 12 + (H2 - PAD - 12) * (l / LOG_MIN) }

function spectrumLines(tg) {
  const line = (e) => Array.from({ length: 161 }, (_, i) => { const f = (FMAX * i) / 160; return `${fx(f).toFixed(1)},${ly(spectrumAt(e, f, 400)).toFixed(1)}` }).join(' ')
  return { sq: line(squareEnvelope(tg)), ga: line(gaussianEnvelope(tg)) }
}

export default function PulseEnvelope() {
  const [tg, setTg] = useState(10)
  const sq = squareEnvelope(tg)
  const ga = gaussianEnvelope(tg)
  const aSq = amplitudeForAngleMHz('square', tg)
  const aGa = amplitudeForAngleMHz('gaussian', tg)
  const top = aGa * 1.1
  const sx = (t) => PAD + ((W - 2 * PAD) * t) / tg
  const sy = (a) => H1 - PAD + 6 - (H1 - PAD - 8) * (a / top)
  const env = (e, a) => Array.from({ length: 101 }, (_, i) => { const t = (tg * i) / 100; return `${sx(t).toFixed(1)},${sy(a * e.shape(t)).toFixed(1)}` }).join(' ')
  const spectra = spectrumLines(tg)
  const atSq = spectrumAt(sq, 250)
  const atGa = spectrumAt(ga, 250)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <label className="fig-dm-slider">
          <span>Length t<sub>g</sub></span>
          <input type="range" min="6" max="40" step="1" value={tg} onChange={(e) => setTg(Number(e.target.value))}
            aria-label="Pulse length in nanoseconds" aria-valuetext={`${tg} ns`} />
          <b>{tg} ns</b>
        </label>
      </div>
      <svg viewBox={`0 0 ${W} ${H1}`} role="img" style={{ maxWidth: 380, width: '100%', display: 'block', margin: '0 auto' }}
        aria-label={`Two π pulses of ${tg} ns: square at ${aSq.toFixed(1)} MHz and Gaussian peaking at ${aGa.toFixed(1)} MHz.`}>
        <line x1={PAD} y1={sy(0)} x2={W - PAD} y2={sy(0)} stroke="var(--border)" />
        <polyline points={env(sq, aSq)} fill="none" stroke="var(--text-muted)" strokeWidth="1.6" />
        <polyline points={env(ga, aGa)} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <text x={PAD} y="12" fontSize="9" fill="var(--text-secondary)">Ω(t), both with area π</text>
        <text x={W - PAD} y={sy(aSq) - 4} fontSize="9" textAnchor="end" fill="var(--text-muted)">square {aSq.toFixed(1)} MHz</text>
        <text x={sx(tg / 2) + 8} y={sy(aGa) + 10} fontSize="9" fill="var(--ch-accent-text)">Gaussian {aGa.toFixed(1)} MHz</text>
        <text x={W / 2} y={H1 - 2} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">time, 0 to {tg} ns</text>
      </svg>
      <svg viewBox={`0 0 ${W} ${H2}`} role="img" style={{ maxWidth: 380, width: '100%', display: 'block', margin: '0 auto' }}
        aria-label={`Spectral weight against offset from the carrier. At 250 MHz the square keeps ${atSq.toFixed(3)} and the Gaussian ${atGa.toExponential(1)}.`}>
        <line x1={PAD} y1={H2 - PAD} x2={W - PAD} y2={H2 - PAD} stroke="var(--border)" />
        <line x1={PAD} y1={12} x2={PAD} y2={H2 - PAD} stroke="var(--border)" />
        {[0, -2, -4].map((l) => <text key={l} x={PAD - 3} y={ly(10 ** l) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{l === 0 ? '1' : `10${l === -2 ? '⁻²' : '⁻⁴'}`}</text>)}
        {[0, 200, 400].map((f) => <text key={f} x={fx(f)} y={H2 - PAD + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{f}</text>)}
        <line x1={fx(250)} y1={12} x2={fx(250)} y2={H2 - PAD} stroke="var(--signal)" strokeDasharray="3 3" />
        <text x={fx(250) + 3} y={20} fontSize="8" fill="var(--signal)">|α| = 250 MHz</text>
        <polyline points={spectra.sq} fill="none" stroke="var(--text-muted)" strokeWidth="1.4" />
        <polyline points={spectra.ga} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
        <text x={W / 2} y={H2 - 3} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">offset from the carrier (MHz)</text>
      </svg>
      <p className="fig-dm-readout">
        <span>weight at 250 MHz, square: <b>{atSq.toFixed(3)}</b></span>
        <span>Gaussian: <b>{atGa < 0.001 ? atGa.toExponential(1) : atGa.toFixed(4)}</b></span>
      </p>
      <SettledReadout text={`Length ${tg} nanoseconds. Spectral weight at 250 megahertz: square ${atSq.toFixed(3)}, Gaussian ${atGa.toExponential(1)}.`} />
    </div>
  )
}
