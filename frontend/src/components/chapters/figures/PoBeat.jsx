import { useState } from 'react'
import { beatGain, beatTerm, dB } from '../../../lib/qcomm/polarisation.js'
import { svgStyle, lin } from './snScales.js'
import { Chips } from './snShared.jsx'
import { sci, num, whole } from './nlShared.js'

/**
 * Fig. - Square-law against linear detection.
 *
 * A photodiode is a square-law detector: its current follows the power
 * |E|², so a 1 nW signal on its own gives a 1 nW reading and no phase.
 * Add a strong local oscillator of power PLO and the reading gains the beat
 * term 2√(Ps PLO) cos φ, which is linear in the signal field and follows its
 * phase φ. The curve is the beat term against φ; the chips set PLO. With
 * PLO = 1 mW the beat swings ±2 µW, 2,000 times (33.0 dB) the direct
 * signal.
 */

const PS = 1e-9
const W = 250
const H = 130

export default function PoBeat() {
  const [plo, setPlo] = useState(1e-3)
  const amp = beatTerm(PS, plo)
  const left = 30
  const right = W - 10
  const top = 10
  const bottom = H - 22
  const sx = lin(0, 360, left, right)
  const sy = lin(-1, 1, bottom, top)
  let d = ''
  for (let a = 0; a <= 360; a += 5) d += `${a ? 'L' : 'M'}${sx(a).toFixed(1)} ${sy(beatTerm(PS, plo, a) / amp).toFixed(1)}`
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Local oscillator" options={[[1e-6, '1 µW'], [1e-4, '0.1 mW'], [1e-3, '1 mW'], [1e-2, '10 mW']].map(([v, l]) => ({ value: v, label: l }))}
          value={plo} onChange={setPlo} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Beat term amplitude ${sci(amp, 2)} watts, ${whole(beatGain(PS, plo))} times the 1 nanowatt signal.`}>
        <line x1={left} y1={sy(0)} x2={right} y2={sy(0)} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        <text x={left - 4} y={sy(1) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">+</text>
        <text x={left - 4} y={sy(-1) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">−</text>
        {[0, 90, 180, 270, 360].map((v) => (
          <text key={v} x={sx(v)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{`${v}°`}</text>
        ))}
        <text x={right} y={bottom + 20} fontSize="8" textAnchor="end" fill="var(--text-secondary)">signal phase φ</text>
        <text x={left + 4} y={top + 4} fontSize="8" fill="var(--text-secondary)">beat term, scaled to its peak</text>
        <path d={d} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth={1.6} />
      </svg>
      <p className="fig-dm-readout">
        <span>Direct signal: <b>1 nW</b></span>
        <span>Beat amplitude: <b>{sci(amp, 2)} W</b></span>
        <span>Gain: <b>{whole(beatGain(PS, plo))} ({num(dB(beatGain(PS, plo)), 1)} dB)</b></span>
      </p>
    </div>
  )
}
