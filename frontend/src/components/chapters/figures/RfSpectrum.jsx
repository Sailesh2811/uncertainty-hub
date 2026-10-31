import { useMemo, useState } from 'react'
import { benchTrace, welch, lowBandExcess } from '../../../lib/lab/rf.js'
import { svgStyle, logScale } from './snScales.js'
import { Chips, Pow10 } from './snShared.jsx'
import { num } from './rfShared.js'

/**
 * Fig. - A measured noise spectrum, averaged by Welch's method.
 *
 * 16384 seeded samples, one a microsecond, cut into 1 to 64 segments whose
 * periodograms are averaged. The white floor is 2 in the trace's units² per
 * MHz; its bin to bin scatter falls from 1.00 with one segment to 0.14 with
 * 64, as 1/√segments. With 1/f noise added the low end rises: below 10 kHz
 * the density averages 9.04 times the floor.
 */

const W = 300
const H = 180

export default function RfSpectrum() {
  const [segs, setSegs] = useState(16)
  const [flick, setFlick] = useState(0)
  const w = useMemo(() => welch(benchTrace({ flicker: flick }), segs), [segs, flick])
  const left = 30
  const right = W - 10
  const top = 10
  const bottom = H - 28
  const sx = logScale(5e-5, 0.5, left, right)
  const sy = logScale(0.01, 1000, bottom, top)
  let d = ''
  w.f.forEach((f, i) => {
    if (f < 5e-5) return
    const y = Math.min(1000, Math.max(0.01, w.p[i]))
    d += `${d ? 'L' : 'M'}${sx(f).toFixed(1)} ${sy(y).toFixed(1)}`
  })
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Segments" options={[1, 4, 16, 64].map((v) => ({ value: v, label: `${v} segment${v === 1 ? '' : 's'}` }))} value={segs} onChange={setSegs} />
        <Chips label="Noise" options={[{ value: 0, label: 'White' }, { value: 1, label: 'White and 1/f' }]} value={flick} onChange={setFlick} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(21)} role="img"
        aria-label={`Spectrum from ${segs} segments: white floor ${num(w.mean, 2)}, scatter ${num(w.scatter, 2)}.`}>
        <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="var(--border-strong)" />
        <line x1={left} y1={top} x2={left} y2={bottom} stroke="var(--border-strong)" />
        {[-2, 0, 2].map((e) => <Pow10 key={e} x={left - 4} y={sy(10 ** e) + 3} e={e} anchor="end" />)}
        {[-4, -3, -2, -1].map((e) => <Pow10 key={e} x={sx(10 ** e)} y={bottom + 11} e={e} />)}
        <text x={left + 4} y={top + 7} fontSize="8" fill="var(--text-secondary)">density</text>
        <text x={right} y={bottom + 22} fontSize="8" textAnchor="end" fill="var(--text-secondary)">frequency (MHz)</text>
        <path d={d} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1" />
        <line x1={left} y1={sy(2)} x2={right} y2={sy(2)} stroke="var(--text-primary)" strokeDasharray="4 3" />
      </svg>
      <p className="fig-dm-readout">
        <span>White floor: <b>{num(w.mean, 2)}</b></span>
        <span>Scatter: <b>{num(w.scatter, 2)}</b></span>
        <span>Below 10 kHz: <b>{num(lowBandExcess(w), 2)} × floor</b></span>
      </p>
    </div>
  )
}
