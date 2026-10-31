import { useState } from 'react'
import { kemTrials, kemNoiseVariance, kemFailureEstimate } from '../../../lib/pqc/lattice.js'
import { Chips } from './snShared.jsx'
import { svgStyle } from './deShared.js'
import { num, Q_OPTIONS, K_OPTIONS, ETA_OPTIONS } from './lwShared.js'

/**
 * Fig. - the noise budget of a toy module-LWE encryption.
 *
 * 200 seeded exchanges with n = 8 coefficients each: the histogram is the
 * decryption noise eᵀr − sᵀe1 + e2 of all 1,600 coefficients. A coefficient
 * decrypts correctly while its noise stays inside ±q/4 (the dashed lines,
 * drawn when they fall on the chart). The readout gives the predicted
 * spread √(k n η²/2 + η/2) and the wrong bits counted.
 */

const W = 300
const H = 150
const PAD = 22
const RANGE = 48
const BIN = 4
const sx = (x) => PAD + ((W - 2 * PAD) * (x + RANGE)) / (2 * RANGE)

export default function LwBudget() {
  const [q, setQ] = useState(97)
  const [k, setK] = useState(2)
  const [eta, setEta] = useState(3)
  const params = { n: 8, k, q, eta }
  const r = kemTrials(params)
  const bins = new Map()
  for (const x of r.noises) {
    const b = Math.floor((Math.max(-RANGE, Math.min(RANGE - 1, x)) + RANGE) / BIN)
    bins.set(b, (bins.get(b) || 0) + 1)
  }
  const top = Math.max(...bins.values())
  const sy = (c) => H - PAD - ((H - 2 * PAD) * c) / top
  const edge = q / 4

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Modulus" options={Q_OPTIONS} value={q} onChange={setQ} />
        <Chips label="Module rank" options={K_OPTIONS} value={k} onChange={setK} />
        <Chips label="Noise" options={ETA_OPTIONS} value={eta} onChange={setEta} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Decryption noise of 1,600 coefficients at q ${q}, k ${k}, eta ${eta}: spread ${num(r.sd)}, ${r.bitErrors} wrong bits.`}>
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke="var(--border-strong)" />
        {[...bins.entries()].map(([b, c]) => (
          <rect key={b} x={sx(b * BIN - RANGE) + 0.5} y={sy(c)} width={sx(BIN) - sx(0) - 1} height={H - PAD - sy(c)}
            fill="var(--ch-accent)" fillOpacity="0.7" />
        ))}
        {edge < RANGE && [-edge, edge].map((x) => (
          <line key={x} x1={sx(x)} y1={PAD - 6} x2={sx(x)} y2={H - PAD} stroke="var(--text-primary)" strokeDasharray="4 3" />
        ))}
        {edge < RANGE && <text x={sx(edge) + 3} y={PAD} fontSize="8" fill="var(--text-primary)">q/4</text>}
        {[-RANGE, -24, 0, 24, RANGE].map((t) => (
          <text key={t} x={sx(t)} y={H - PAD + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{num(t, 0)}</text>
        ))}
        <text x={W - PAD} y={H - 2} fontSize="8" textAnchor="end" fill="var(--text-secondary)">noise in one coefficient</text>
        {edge >= RANGE && <text x={W - PAD} y={PAD} fontSize="8" textAnchor="end" fill="var(--text-secondary)">q/4 = {num(edge, 2)}, off the chart</text>}
      </svg>
      <p className="fig-dm-readout">
        <span>Predicted spread: <b>{num(Math.sqrt(kemNoiseVariance(params)))}</b></span>
        <span>q/4 = <b>{num(edge, 2)}</b></span>
        <span>Largest noise seen: {r.maxNoise}</span>
        <span>Wrong bits: <b>{r.bitErrors} of {r.bits.toLocaleString('en-US')}</b> (normal estimate {num(kemFailureEstimate(params) * r.bits, 1)})</span>
      </p>
    </div>
  )
}
