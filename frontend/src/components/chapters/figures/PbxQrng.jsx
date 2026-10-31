import { useState } from 'react'
import { qrngRun, minEntropy, vonNeumannYield } from '../../../lib/lab/photons.js'
import { svgStyle, lin } from './snScales.js'
import { Chips } from './snShared.jsx'
import { num, whole } from './pbxShared.js'

/**
 * Fig. - What a biased beam splitter costs a random number generator.
 *
 * Against P(1), the chance a raw bit is 1: the min-entropy per raw bit
 * (solid), which is what a Toeplitz extractor can keep, and the von Neumann
 * yield p(1 − p) per raw bit (dashed), which is at most 0.25. The dot is the
 * bench setting chosen with the chips, and the readout gives a seeded run of
 * 20,000 raw bits.
 */

const W = 300
const H = 170
const left = 34
const right = W - 12
const top = 10
const bottom = H - 28
const sx = lin(0.3, 0.7, left, right)
const sy = lin(0, 1.05, bottom, top)
const ps = Array.from({ length: 81 }, (_, i) => 0.3 + i * 0.005)
const curve = (f) => ps.map((p, i) => `${i ? 'L' : 'M'}${sx(p).toFixed(1)} ${sy(f(p)).toFixed(1)}`).join('')
const H_PATH = curve(minEntropy)
const VN_PATH = curve(vonNeumannYield)

const SPLITS = [{ value: 0.5, label: 't = 0.50' }, { value: 0.55, label: 't = 0.55' }]
const DETS = [{ value: 0.6, label: 'Matched detectors' }, { value: 0.5, label: 'Detector B at 0.50' }]

export default function PbxQrng() {
  const [t, setT] = useState(0.55)
  const [etaB, setEtaB] = useState(0.6)
  const r = qrngRun({ t, etaA: 0.6, etaB })
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Beam splitter transmission" options={SPLITS} value={t} onChange={setT} />
        <Chips label="Detectors" options={DETS} value={etaB} onChange={setEtaB} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`P(1) = ${num(r.p, 4)}: min-entropy ${num(r.hmin, 4)} bits per raw bit; von Neumann keeps ${num(vonNeumannYield(r.p), 4)}.`}>
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[0, 0.25, 0.5, 0.75, 1].map((v) => <text key={v} x={left - 4} y={sy(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{num(v, 2)}</text>)}
        {[0.3, 0.4, 0.5, 0.6, 0.7].map((v) => <text key={v} x={sx(v)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{num(v, 1)}</text>)}
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">P(1) of a raw bit</text>
        <text x={left + 4} y={top + 7} fontSize="8" fill="var(--text-secondary)">output bits per raw bit</text>
        <path d={H_PATH} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
        <path d={VN_PATH} fill="none" stroke="var(--text-secondary)" strokeWidth="1.2" strokeDasharray="4 2" />
        <text x={sx(0.5)} y={sy(1) - 3} fontSize="7" textAnchor="middle" fill="var(--ch-accent, var(--accent))">min-entropy</text>
        <text x={sx(0.5)} y={sy(0.25) - 4} fontSize="7" textAnchor="middle" fill="var(--text-secondary)">von Neumann</text>
        <circle cx={sx(r.p)} cy={sy(r.hmin)} r="2.6" fill="var(--ch-accent, var(--accent))" />
      </svg>
      <p className="fig-dm-readout">
        <span>P(1): <b>{num(r.p, 4)}</b>, measured <b>{num(r.fraction, 4)}</b></span>
        <span>Von Neumann: <b>{whole(r.vnLength)}</b> bits, ones <b>{num(r.vnFraction, 4)}</b></span>
        <span>Toeplitz keeps: <b>{whole(r.toeplitz)}</b> of 20,000</span>
      </p>
    </div>
  )
}
