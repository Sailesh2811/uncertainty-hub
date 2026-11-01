import { useState } from 'react'
import { SKY, FILTERS, backgroundPerGate, qberWith, signalPerGate, QBER_LIMIT } from '../../../lib/qcomm/links.js'
import { svgStyle, logScale } from './snScales.js'
import { Chips, Pow10 } from './snShared.jsx'
import { sci, pct } from './qlShared.js'

/**
 * Fig. - Background light per detection gate, against the signal.
 *
 * A 0.6 m radius telescope looking at the sky. Background photons per gate
 * are radiance × solid angle × area × filter width × gate time, divided by
 * the photon energy. The signal is μ = 0.5 through 15 dB of link loss:
 * 1.58 × 10⁻² per gate. The QBER is (e_d S + B/2)/(S + B) with e_d = 1%.
 * Night with the wide filter: 1.70%. Day at 850 nm: 49.9% wide, 16.9%
 * narrow. Day at 1550 nm, narrow: 4.95%.
 */

const BG_SIGNAL = signalPerGate(0.5, 15)
const W = 300
const H = 120
const X0 = 1e-8
const X1 = 100

export default function QlBackground() {
  const [time, setTime] = useState('day')
  const [nm, setNm] = useState(850)
  const [filt, setFilt] = useState('wide')
  const B = backgroundPerGate({ radiance: SKY[time][nm], nm, rRx: 0.6, ...FILTERS[filt] })
  const E = qberWith(BG_SIGNAL, B)
  const left = 64
  const right = W - 12
  const sx = logScale(X0, X1, left, right)
  const bar = (y, v, label, colour) => (
    <g>
      <text x={left - 6} y={y + 9} fontSize="8" textAnchor="end" fill="var(--text-secondary)">{label}</text>
      <rect x={left} y={y} width={Math.max(1, sx(Math.max(X0, v)) - left)} height="13" fill={colour} />
    </g>
  )
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Sky" options={[{ value: 'day', label: 'Day' }, { value: 'night', label: 'Night' }]} value={time} onChange={setTime} />
        <Chips label="Wavelength" options={[850, 1550].map((v) => ({ value: v, label: `${v} nm` }))} value={nm} onChange={setNm} />
        <Chips label="Filtering" options={Object.entries(FILTERS).map(([k, v]) => ({ value: k, label: v.name }))} value={filt} onChange={setFilt} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`${time}, ${nm} nm, ${FILTERS[filt].name} filtering: ${sci(B, 2)} background photons per gate against ${sci(BG_SIGNAL, 2)} signal, QBER ${pct(E)}.`}>
        {bar(14, BG_SIGNAL, 'signal', 'var(--ch-accent, var(--accent))')}
        {bar(40, B, 'background', 'var(--text-secondary)')}
        <line x1={left} y1={64} x2={right} y2={64} stroke="var(--border-strong)" />
        {[-8, -6, -4, -2, 0, 2].map((e) => <Pow10 key={e} x={sx(10 ** e)} y={76} e={e} />)}
        <text x={right} y={92} fontSize="8" textAnchor="end" fill="var(--text-secondary)">photons per gate</text>
        <text x={left} y={110} fontSize="8" fill="var(--text-muted)">
          wide: 100 µrad, 3 nm, 2 ns. narrow: 20 µrad, 0.2 nm, 0.5 ns.
        </text>
      </svg>
      <p className="fig-dm-readout">
        <span>Background: <b>{sci(B, 2)}</b></span>
        <span>Signal: <b>{sci(BG_SIGNAL, 2)}</b></span>
        <span>QBER: <b>{pct(E)}</b></span>
        <span>{E < QBER_LIMIT ? 'Below 11%: a key survives' : 'Above 11%: no key'}</span>
      </p>
    </div>
  )
}
