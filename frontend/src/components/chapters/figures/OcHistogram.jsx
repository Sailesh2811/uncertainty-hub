import { useMemo, useState } from 'react'
import { g2TheoryBin } from '../../../lib/optics/coherence.js'
import { svgStyle, scales } from './deShared.js'
import Axes from './DeAxes.jsx'
import SettledReadout from './SettledReadout'
import { Chips } from './snShared.jsx'
import { fmt, OC_HIST, histogramFor } from './ocShared.js'

/**
 * Fig. - a correlator run on simulated photons: the delays between every
 * pair of photons, binned and divided by what independent photons would
 * give. Bars are the measured g2; the line is the theory averaged over each
 * bin. 10 µs of counting, seed 1. Thermal light has τc = 1 ns; the atom has
 * Γ = 1 per ns and Ω = 1 per ns.
 */

const W = 300
const H = 160
export default function OcHistogram() {
  const [source, setSource] = useState('thermal')
  const h = useMemo(() => histogramFor(source), [source])
  const s = scales({ W, H, x0: 0, x1: OC_HIST.tauMax, y0: 0, y1: 2.2 })
  const bw = s.sx(OC_HIST.bin) - s.sx(0)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Light source" value={source} onChange={setSource}
          options={[{ value: 'thermal', label: 'Thermal' }, { value: 'laser', label: 'Laser' }, { value: 'emitter', label: 'One atom' }]} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Measured g2 from ${h.n} photons of ${source} light. First bin ${fmt(h.g2[0])}.`}>
        <Axes s={s} xTicks={[0, 2, 4, 6]} yTicks={[0, 1, 2]} xLabel="τ (ns)" yLabel="g2(τ)" />
        {h.g2.map((g, k) => (
          <rect key={k} x={s.sx(k * OC_HIST.bin) + 0.5} y={s.sy(Math.min(g, 2.2))} width={bw - 1} height={s.bottom - s.sy(Math.min(g, 2.2))}
            fill="var(--signal)" opacity="0.55" />
        ))}
        <polyline fill="none" stroke="var(--ch-accent)" strokeWidth="2"
          points={h.centres.map((c, k) => `${s.sx(c).toFixed(1)},${s.sy(g2TheoryBin(source, k * OC_HIST.bin, (k + 1) * OC_HIST.bin, OC_HIST)).toFixed(1)}`).join(' ')} />
      </svg>
      <p className="fig-dm-readout">
        <span>Photons counted: <b>{h.n}</b></span>
        <span>First bin, measured: <b>{fmt(h.g2[0])}</b></span>
        <span>First bin, theory: <b>{fmt(g2TheoryBin(source, 0, OC_HIST.bin, OC_HIST))}</b></span>
      </p>
      <SettledReadout text={`${source} light, ${h.n} photons: the first bin reads ${fmt(h.g2[0])}.`} />
    </div>
  )
}
