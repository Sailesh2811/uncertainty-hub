import { useState } from 'react'
import { PIN_DEFAULT, budget, dbmToW, dominantNoise } from '../../../lib/comm/receivers.js'
import { Chips, Pow10 } from './snShared.jsx'
import { svgStyle, scales } from './deShared.js'
import { num, NOISE_NAMES } from './rxShared.js'

/**
 * Fig. - The three noise currents of the PIN receiver against the received
 * power, on a log scale: thermal noise of the front end (flat), shot noise of
 * the signal (rising as √P̄) and the dark current's shot noise (flat and
 * small). Pick a power to read the three and which one is largest.
 */

const W = 290
const H = 170
const POWERS = [-30, -25, -20, -10, 0]

export default function RxNoise() {
  const [p, setP] = useState(-25)
  const rx = PIN_DEFAULT
  const s = scales({ W, H, padL: 30, padR: 8, padT: 10, padB: 26, x0: -35, x1: 5, y0: -9, y1: -5 })
  const curve = (key) => {
    let d = ''
    for (let i = 0; i <= 80; i += 1) {
      const x = -35 + (40 * i) / 80
      const b = budget(rx, dbmToW(x))
      const v = { thermal: b.thermal, shot: b.shot1, dark: b.dark }[key]
      d += `${i ? 'L' : 'M'}${s.sx(x).toFixed(1)} ${s.sy(Math.log10(v)).toFixed(1)}`
    }
    return d
  }
  const b = budget(rx, dbmToW(p))
  const top = dominantNoise(b)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Average power" options={POWERS.map((v) => ({ value: v, label: `${v} dBm`.replace('-', '−') }))} value={p} onChange={setP} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`At ${p} dBm the largest noise term is ${NOISE_NAMES[top]} noise.`}>
        <line x1={s.left} y1={s.bottom} x2={s.right} y2={s.bottom} stroke="var(--border-strong)" />
        <line x1={s.left} y1={s.top} x2={s.left} y2={s.bottom} stroke="var(--border-strong)" />
        {[-30, -20, -10, 0].map((t) => (
          <text key={t} x={s.sx(t)} y={s.bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t < 0 ? `−${-t}` : t}</text>
        ))}
        {[-9, -8, -7, -6, -5].map((e) => <Pow10 key={e} x={s.left - 4} y={s.sy(e) + 3} e={e} anchor="end" />)}
        <text x={s.right} y={s.bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">P̄ (dBm)</text>
        <text x={s.left + 4} y={s.top + 7} fontSize="8" fill="var(--text-secondary)">rms noise (A)</text>
        <path d={curve('thermal')} fill="none" stroke="var(--ch-accent)" strokeWidth="1.5" />
        <path d={curve('shot')} fill="none" stroke="var(--signal)" strokeWidth="1.5" />
        <path d={curve('dark')} fill="none" stroke="var(--text-secondary)" strokeWidth="1.2" strokeDasharray="4 3" />
        <text x={s.sx(-34)} y={s.sy(Math.log10(b.thermal)) - 4} fontSize="7.5" fill="var(--ch-accent)">thermal</text>
        <text x={s.sx(-12)} y={s.sy(-6.75)} fontSize="7.5" fill="var(--signal)">signal shot</text>
        <text x={s.sx(-34)} y={s.sy(Math.log10(b.dark)) - 4} fontSize="7.5" fill="var(--text-secondary)">dark current</text>
        <line x1={s.sx(p)} y1={s.top} x2={s.sx(p)} y2={s.bottom} stroke="var(--text-secondary)" strokeDasharray="2 3" />
      </svg>
      <p className="fig-dm-readout">
        <span>Thermal: <b>{num(b.thermal * 1e6, 3)} µA</b></span>
        <span>Signal shot: <b>{num(b.shot1 * 1e6, 3)} µA</b></span>
        <span>Dark current: <b>{num(b.dark * 1e9, 2)} nA</b></span>
        <span>Largest: <b>{NOISE_NAMES[top]}</b></span>
      </p>
    </div>
  )
}
