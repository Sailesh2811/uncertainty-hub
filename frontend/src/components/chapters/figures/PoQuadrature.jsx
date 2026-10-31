import { useState } from 'react'
import { constellation } from '../../../lib/comm/transmitters.js'
import { quadratureSnr, dB } from '../../../lib/qcomm/polarisation.js'
import { svgStyle } from './snScales.js'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - Homodyne and heterodyne reading a constellation.
 *
 * Each symbol is a coherent state; its mean sits at √(2n) times the
 * normalised constellation point, in quadrature units where the vacuum has
 * variance ½. Heterodyne reads x and p at once, and each comes with
 * variance 1 (circles of radius one standard deviation). Homodyne reads
 * only x, with variance ½ (bars on the x axis), which is all binary or
 * amplitude keying needs but not enough for QPSK or QAM. For one coherent
 * state of n = 10 photons, homodyne gives SNR 40 (16.0 dB) and heterodyne
 * 20 (13.0 dB) per quadrature: 3 dB is the price of reading both.
 */

const FORMATS = [['qpsk', 'QPSK'], ['qam16', '16-QAM']]
const S = 60
const C = 70

export default function PoQuadrature() {
  const [fmt, setFmt] = useState('qam16')
  const [mode, setMode] = useState('het')
  const [n, setN] = useState(10)
  const k = constellation(fmt)
  const scale = Math.sqrt(2 * n)
  const max = Math.max(...k.points.map((p) => Math.max(Math.abs(p.I), Math.abs(p.Q)))) * scale + 1.6
  const u = S / max
  const snr = quadratureSnr(n)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Format" options={FORMATS.map(([v, l]) => ({ value: v, label: l }))} value={fmt} onChange={setFmt} />
        <Chips label="Readout" options={[{ value: 'het', label: 'Heterodyne' }, { value: 'hom', label: 'Homodyne, x only' }]} value={mode} onChange={setMode} />
        <Chips label="Photons per symbol" options={[10, 100].map((v) => ({ value: v, label: `n = ${v}` }))} value={n} onChange={setN} />
      </div>
      <svg viewBox={`0 0 ${2 * C} ${2 * C}`} style={svgStyle(13)} role="img"
        aria-label={`${k.name} read by ${mode === 'het' ? 'heterodyne' : 'homodyne'} at ${n} photons per symbol.`}>
        <line x1={C - S} y1={C} x2={C + S} y2={C} stroke="var(--border-strong)" />
        <line x1={C} y1={C - S} x2={C} y2={C + S} stroke="var(--border-strong)" />
        <text x={C + S} y={C - 3} fontSize="8" textAnchor="end" fill="var(--text-secondary)">x</text>
        <text x={C + 3} y={C - S + 7} fontSize="8" fill="var(--text-secondary)">p</text>
        {k.points.map((p, i) => {
          const x = C + p.I * scale * u
          const y = C - p.Q * scale * u
          return mode === 'het' ? (
            <g key={i}>
              <circle cx={x} cy={y} r={u} fill="none" stroke="var(--ch-accent, var(--accent))" />
              <circle cx={x} cy={y} r={1.4} fill="var(--text-primary)" />
            </g>
          ) : (
            <g key={i}>
              <circle cx={x} cy={y} r={1.4} fill="var(--text-muted)" />
              <line x1={x - u * Math.SQRT1_2} y1={C} x2={x + u * Math.SQRT1_2} y2={C} stroke="var(--ch-accent, var(--accent))" strokeWidth={2} />
            </g>
          )
        })}
      </svg>
      <p className="fig-dm-readout">
        <span>Homodyne SNR: <b>{num(snr.homodyne, 0)} ({num(dB(snr.homodyne), 1)} dB)</b></span>
        <span>Heterodyne SNR: <b>{num(snr.heterodyne, 0)} ({num(dB(snr.heterodyne), 1)} dB)</b></span>
      </p>
    </div>
  )
}
