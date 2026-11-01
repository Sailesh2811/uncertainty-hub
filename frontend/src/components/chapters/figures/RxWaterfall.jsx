import { useState } from 'react'
import { PIN_DEFAULT, budget, dbmToW, wToDbm, sensitivity } from '../../../lib/comm/receivers.js'
import { Chips, Pow10 } from './snShared.jsx'
import { svgStyle, scales } from './deShared.js'
import { num } from './rxShared.js'

/**
 * Fig. - Bit error rate against received power for the PIN receiver at three
 * bit rates: the "waterfall" curves of every receiver datasheet. The dashed
 * line is BER 10⁻⁹; where a curve crosses it is the receiver sensitivity.
 * Faster receivers need wider bandwidth, so more thermal noise, and their
 * curves sit to the right.
 */

const W = 290
const H = 180
const RATES = [2.5e9, 10e9, 40e9]

export default function RxWaterfall() {
  const [rate, setRate] = useState(10e9)
  const s = scales({ W, H, padL: 32, padR: 8, padT: 10, padB: 26, x0: -32, x1: -18, y0: -14, y1: 0 })
  const curve = (B) => {
    const rx = { ...PIN_DEFAULT, bitRate: B }
    let d = ''
    for (let i = 0; i <= 140; i += 1) {
      const x = -32 + (14 * i) / 140
      const y = Math.max(-14, Math.log10(Math.max(budget(rx, dbmToW(x)).ber, 1e-300)))
      d += `${i ? 'L' : 'M'}${s.sx(x).toFixed(1)} ${s.sy(y).toFixed(1)}`
    }
    return d
  }
  const sens = wToDbm(sensitivity({ ...PIN_DEFAULT, bitRate: rate }, 6))

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Bit rate" options={RATES.map((b) => ({ value: b, label: `${b / 1e9} Gb/s` }))} value={rate} onChange={setRate} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`At ${rate / 1e9} gigabits per second the receiver reaches a bit error rate of one in a billion at ${num(sens, 2)} dBm.`}>
        <line x1={s.left} y1={s.bottom} x2={s.right} y2={s.bottom} stroke="var(--border-strong)" />
        <line x1={s.left} y1={s.top} x2={s.left} y2={s.bottom} stroke="var(--border-strong)" />
        {[-30, -26, -22, -18].map((t) => (
          <text key={t} x={s.sx(t)} y={s.bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">−{-t}</text>
        ))}
        {[0, -3, -6, -9, -12].map((e) => <Pow10 key={e} x={s.left - 4} y={s.sy(e) + 3} e={e} anchor="end" />)}
        <text x={s.right} y={s.bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">P̄ (dBm)</text>
        <text x={s.left + 4} y={s.top + 7} fontSize="8" fill="var(--text-secondary)">bit error rate</text>
        <line x1={s.left} y1={s.sy(-9)} x2={s.right} y2={s.sy(-9)} stroke="var(--text-secondary)" strokeDasharray="3 3" />
        {RATES.map((B) => (
          <path key={B} d={curve(B)} fill="none" stroke={B === rate ? 'var(--ch-accent)' : 'var(--border-strong)'} strokeWidth={B === rate ? 1.8 : 1} />
        ))}
        <circle cx={s.sx(sens)} cy={s.sy(-9)} r="3.5" fill="var(--signal)" />
      </svg>
      <p className="fig-dm-readout">
        <span>Sensitivity at BER 10⁻⁹: <b>{num(sens, 2)} dBm</b></span>
        <span>That is <b>{num(dbmToW(sens) * 1e6, 2)} µW</b></span>
      </p>
    </div>
  )
}
