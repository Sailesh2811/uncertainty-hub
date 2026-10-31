import { useState } from 'react'
import { serTheory, simulateSer, fromDb } from '../../../lib/comm/transmitters.js'
import { logScale, lin } from './snScales.js'
import { svgStyle } from './deShared.js'
import { Pow10, Chips } from './snShared.jsx'
import { num, sci } from './nlShared.js'

/**
 * Fig. - Symbol error rate against SNR.
 *
 * The curves are the closed forms for BPSK, QPSK, 16-QAM and 64-QAM. The dots
 * are 4,000 seeded symbols per SNR for the chosen format, decided by the
 * nearest point; where no symbol was wrong the dot is left out.
 */

const W = 280
const H = 170
const left = 30
const right = W - 8
const top = 10
const bottom = H - 28
const KEYS = [['bpsk', 'BPSK'], ['qpsk', 'QPSK'], ['qam16', '16-QAM'], ['qam64', '64-QAM']]
const SNRS = [4, 8, 12, 16, 20, 24]

export default function TxSer() {
  const [key, setKey] = useState('qam16')
  const sx = lin(0, 26, left, right)
  const sy = logScale(1e-5, 1, bottom, top)
  const curve = (k) => {
    let d = ''
    for (let i = 0; i <= 130; i += 1) {
      const snr = (26 * i) / 130
      const p = Math.max(1e-5, serTheory(k, fromDb(snr)))
      d += `${i ? 'L' : 'M'}${sx(snr).toFixed(1)} ${sy(p).toFixed(1)}`
    }
    return d
  }
  const sims = SNRS.map((snr) => ({ snr, r: simulateSer(key, snr) }))
  const at16 = simulateSer(key, 16)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Simulated format" options={KEYS.map(([k, l]) => ({ value: k, label: l }))} value={key} onChange={setKey} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(20)} role="img"
        aria-label={`Symbol error rate curves; at 16 dB ${key} measured ${num(at16.ser, 4)} against ${sci(serTheory(key, fromDb(16)), 2)} in theory.`}>
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[0, 5, 10, 15, 20, 25].map((t) => <text key={t} x={sx(t)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t}</text>)}
        {[-5, -4, -3, -2, -1, 0].map((e) => <Pow10 key={e} x={left - 4} y={sy(10 ** e) + 3} e={e} anchor="end" />)}
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">SNR, Es/N0 (dB)</text>
        <text x={left + 4} y={top + 7} fontSize="8" fill="var(--text-secondary)">symbol error rate</text>
        {KEYS.map(([k]) => (
          <path key={k} d={curve(k)} fill="none" stroke={k === key ? 'var(--ch-accent)' : 'var(--border-strong)'} strokeWidth={k === key ? 1.8 : 1} />
        ))}
        {sims.filter((x) => x.r.errors > 0).map((x) => (
          <circle key={x.snr} cx={sx(x.snr)} cy={sy(x.r.ser)} r="2.6" fill="var(--text-primary)" />
        ))}
      </svg>
      <p className="fig-dm-readout">
        <span>At 16 dB, simulated: <b>{num(at16.ser, 4)}</b> ({at16.errors} of {at16.n.toLocaleString('en-US')})</span>
        <span>Theory: <b>{sci(serTheory(key, fromDb(16)), 2)}</b></span>
      </p>
    </div>
  )
}
