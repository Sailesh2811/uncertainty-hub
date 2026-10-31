import { useMemo, useState } from 'react'
import {
  BASES, cltSums, standardise, histogram, within, fractionIn, describe, normalPdf,
} from '../../../lib/toolkit/statisticsNoise.js'
import SettledReadout from './SettledReadout'
import { svgStyle, lin, points } from './snScales.js'
import { Chips } from './snShared.jsx'

/**
 * Fig. - the central limit theorem.
 *
 * 10,000 seeded sums of n draws from a base distribution, each shifted by
 * its exact mean nμ and divided by its exact spread σ√n, drawn as a
 * histogram against the standard Gaussian. The readout is the fraction
 * inside ±1 (0.683 for a Gaussian) and the skewness (0 for a Gaussian).
 * The lab draws the same picture from the same code.
 */

const TRIALS = 10000
const LO = -4
const HI = 4
const BINS = 32
const BW = (HI - LO) / BINS
const W = 300
const H = 160
const PAD = 20
const sx = lin(LO, HI, PAD, W - PAD)
const sy = lin(0, 0.6, H - 26, 10)

/** The histogram of standardised sums against the Gaussian, as an <svg>. */
export function CltChart({ z, label }) {
  const counts = histogram(z, LO, HI, BINS)
  const xs = Array.from({ length: 81 }, (_, i) => LO + i / 10)
  const gauss = points(xs, xs.map((x) => normalPdf(x)), sx, sy)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img" aria-label={label}>
      {counts.map((c, i) => {
        const d = Math.min(c / (z.length * BW), 0.6)
        return <rect key={i} x={sx(LO + i * BW) + 0.5} y={sy(d)} width={sx(LO + BW) - sx(LO) - 1} height={sy(0) - sy(d)}
          fill="var(--ch-accent)" opacity="0.35" />
      })}
      <polyline points={gauss} fill="none" stroke="var(--signal)" strokeWidth="1.8" />
      <line x1={PAD} y1={sy(0)} x2={W - PAD} y2={sy(0)} stroke="var(--border-strong)" />
      {[-3, -2, -1, 0, 1, 2, 3].map((t) => (
        <text key={t} x={sx(t)} y={sy(0) + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t < 0 ? `−${-t}` : t}</text>
      ))}
      <text x={W / 2} y={H - 2} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">standardised sum</text>
    </svg>
  )
}

export default function SnClt() {
  const [base, setBase] = useState('exponential')
  const [n, setN] = useState(1)
  const z = useMemo(() => standardise(cltSums(base, n, TRIALS, 1), base, n), [base, n])
  const in1 = fractionIn(z, -1, 1)
  const { skew } = describe(z)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Base distribution" value={base} onChange={setBase}
          options={Object.entries(BASES).map(([k, v]) => ({ value: k, label: v.label }))} />
        <Chips label="Terms in each sum n" value={n} onChange={setN}
          options={[1, 2, 5, 30].map((v) => ({ value: v, label: `n = ${v}` }))} />
      </div>

      <CltChart z={z}
        label={`Histogram of ${TRIALS} standardised sums of ${n} ${BASES[base].label} draws against a Gaussian. Fraction within one: ${in1.toFixed(3)}. Skewness ${skew.toFixed(2)}.`} />

      <p className="fig-dm-readout">
        <span>Inside ±1: <b>{in1.toFixed(3)}</b> (Gaussian {within(1).toFixed(3)})</span>
        <span>Skewness: <b>{skew.toFixed(2)}</b></span>
      </p>
      <SettledReadout text={`${BASES[base].label}, n ${n}: inside one ${in1.toFixed(3)}, skewness ${skew.toFixed(2)}.`} />
    </div>
  )
}
