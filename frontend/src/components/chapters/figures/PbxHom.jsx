import { useState } from 'react'
import { homScan, homRate, HOM, HOM_FILTERS, homDelays, dipWidthUm } from '../../../lib/lab/photons.js'
import { svgStyle, lin } from './snScales.js'
import { Chips } from './snShared.jsx'
import { FILTERS_NM, MISMATCH, num, whole } from './pbxShared.js'

/**
 * Fig. - A Hong-Ou-Mandel scan.
 *
 * Coincidences in 10 s at 25 delay settings (dots, seeded Poisson counts)
 * and the expected curve. With identical photons the coincidences fall
 * almost to the accidentals at zero delay. A narrower filter means a longer
 * photon and a wider dip; a polarisation mismatch θ makes the photons
 * partly distinguishable, and the dip keeps only cos²θ of its depth.
 */

const W = 300
const H = 180
const left = 40
const right = W - 10
const top = 10
const bottom = H - 28

export default function PbxHom() {
  const [nm, setNm] = useState(3)
  const [theta, setTheta] = useState(0)
  const dLambda = nm * 1e-9
  const scan = homScan({ dLambda, thetaDeg: theta })
  const delays = homDelays(HOM_FILTERS[nm])
  const x0 = delays[0]
  const x1 = delays[delays.length - 1]
  const yMax = 2 * HOM.pairs * HOM.T * 0.5 * 1.25
  const sx = lin(x0, x1, left, right)
  const sy = lin(0, yMax, bottom, top)
  const fine = Array.from({ length: 121 }, (_, i) => x0 + ((x1 - x0) * i) / 120)
  const path = fine.map((x, i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(homRate(x, { dLambda, thetaDeg: theta }) * HOM.T).toFixed(1)}`).join('')
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Filter width" options={FILTERS_NM.map((v) => ({ value: v, label: `${v} nm` }))} value={nm} onChange={setNm} />
        <Chips label="Polarisation mismatch" options={MISMATCH.map((v) => ({ value: v, label: `${v}°` }))} value={theta} onChange={setTheta} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`Filter ${nm} nm, mismatch ${theta} degrees: visibility ${num(scan.visibility, 3)}, dip width ${scan.width && scan.visibility > 0.1 ? `${num(scan.width, 1)} micrometres` : 'not measured'}.`}>
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[0, 10000, 20000].map((v) => <text key={v} x={left - 4} y={sy(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{whole(v)}</text>)}
        {[x0, x0 / 2, 0, x1 / 2, x1].map((v) => <text key={v} x={sx(v)} y={bottom + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{num(v, 0)}</text>)}
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">path delay (µm)</text>
        <text x={left + 4} y={top + 7} fontSize="8" fill="var(--text-secondary)">coincidences in 10 s</text>
        <path d={path} fill="none" stroke="var(--text-muted)" strokeWidth="1" />
        {scan.points.map((p) => <circle key={p.x} cx={sx(p.x)} cy={sy(p.counts)} r="2" fill="var(--ch-accent, var(--accent))" />)}
      </svg>
      <p className="fig-dm-readout">
        <span>Far from the dip: <b>{whole(scan.base)}</b></span>
        <span>At the bottom: <b>{whole(scan.min)}</b></span>
        <span>Visibility: <b>{num(scan.visibility, 3)}</b></span>
        <span>Width: <b>{scan.width && scan.visibility > 0.1 ? `${num(scan.width, 1)} µm` : 'no dip'}</b> (expected {num(dipWidthUm(dLambda), 1)} µm)</span>
      </p>
    </div>
  )
}
