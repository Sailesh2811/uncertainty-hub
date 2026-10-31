import { useState } from 'react'
import { NFE_DEFAULT, nfeBands, nfeGap, foldedFree, tbEnergy, tbBandwidth, tbEffectiveMass, TB_DEFAULT, C_E } from '../../../lib/solid/electrons.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - Two ways to bands.
 *
 * Nearly free: a weak cosine potential with Fourier component U, solved on
 * plane waves. The bands follow the folded free parabola (dashed) except
 * near the zone edge, where a gap of about 2U opens. Tight binding: one
 * orbital per atom and a hop t to each neighbour gives E = E0 − 2t cos(ka),
 * a band 4t wide.
 */

const PICTURES = [{ value: 'nfe', label: 'Nearly free' }, { value: 'tb', label: 'Tight binding' }]
const US = [0.1, 0.3, 0.6]
const TS = [0.5, 1, 2]
const W = 260
const H = 200

const line = (pts, s) => pts.map((p, i) => `${i ? 'L' : 'M'}${s.sx(p[0]).toFixed(1)} ${s.sy(p[1]).toFixed(1)}`).join('')

function Nfe({ U }) {
  const P = { ...NFE_DEFAULT, U }
  const a = P.a
  const s = scales({ W, H, padL: 26, padR: 10, padT: 8, padB: 26, x0: 0, x1: Math.PI / a, y0: 0, y1: 4 })
  const bands = nfeBands(P, 2, 60)
  const free = [0, 1].map((m) => path((k) => foldedFree(k, m, a, C_E), 0, Math.PI / a, s.sx, s.sy, 60, 0, 4))
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(18)} role="img"
        aria-label={`Nearly free electron bands for U = ${U} electronvolts: a gap of ${num(nfeGap(P), 3)} electronvolts at the zone edge.`}>
        <Axes s={s} xTicks={[0, Math.PI / a]} fmtX={(t) => (t === 0 ? '0' : 'π/a')} yTicks={[0, 2, 4]} xLabel="k" yLabel="E (eV)" />
        {free.map((d, i) => <path key={i} d={d} fill="none" stroke="var(--text-muted)" strokeDasharray="3 3" />)}
        {bands.map((b, i) => <path key={i} d={line(b.map(([k, E]) => [k, Math.min(E, 4)]), s)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.8" />)}
      </svg>
      <p className="fig-dm-readout">
        <span>Gap at k = π/a: <b>{num(nfeGap(P), 3)}</b> eV</span>
        <span>2U = <b>{num(2 * U, 3)}</b> eV</span>
      </p>
    </>
  )
}

function Tb({ t }) {
  const P = { ...TB_DEFAULT, t }
  const a = P.a
  const s = scales({ W, H, padL: 26, padR: 10, padT: 8, padB: 26, x0: -Math.PI / a, x1: Math.PI / a, y0: -4.5, y1: 4.5 })
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(18)} role="img"
        aria-label={`Tight-binding band for hopping t = ${t} electronvolts: width ${num(tbBandwidth(t), 2)} electronvolts.`}>
        <Axes s={s} xTicks={[-Math.PI / a, 0, Math.PI / a]} fmtX={(v) => (v === 0 ? '0' : v < 0 ? '−π/a' : 'π/a')} yTicks={[-4, 0, 4]} fmtY={(v) => (v < 0 ? `−${-v}` : String(v))} xLabel="k" yLabel="E − E0 (eV)" y0Line={0} />
        <path d={path((k) => tbEnergy(k, P), -Math.PI / a, Math.PI / a, s.sx, s.sy, 120)} fill="none" stroke="var(--ch-accent)" strokeWidth="1.8" />
      </svg>
      <p className="fig-dm-readout">
        <span>Bandwidth 4t: <b>{num(tbBandwidth(t), 2)}</b> eV</span>
        <span>Effective mass at the bottom: <b>{num(tbEffectiveMass(t, a), 3)}</b> m</span>
      </p>
    </>
  )
}

export default function EsTwoPictures() {
  const [pic, setPic] = useState('nfe')
  const [U, setU] = useState(0.3)
  const [t, setT] = useState(1)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Picture" options={PICTURES} value={pic} onChange={setPic} />
        {pic === 'nfe'
          ? <Chips label="Potential U" options={US.map((u) => ({ value: u, label: `U = ${u} eV` }))} value={U} onChange={setU} />
          : <Chips label="Hopping t" options={TS.map((x) => ({ value: x, label: `t = ${x} eV` }))} value={t} onChange={setT} />}
      </div>
      {pic === 'nfe' ? <Nfe U={U} /> : <Tb t={t} />}
    </div>
  )
}
