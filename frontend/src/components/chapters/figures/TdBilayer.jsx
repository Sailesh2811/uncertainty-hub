import { useState } from 'react'
import { bilayerBands, bilayerGap, bilayerMass, hbarV, V_F } from '../../../lib/materials/twoD.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'
import OsSlider from './OsSlider.jsx'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'

/**
 * Fig. - One layer or two.
 *
 * Near K, a monolayer has the straight cone ±ħv|k|. Bernal-stacked bilayer
 * graphene, with interlayer hopping γ1 = 0.39 eV, has two pairs of bands: a
 * low pair that touches quadratically and a high pair split off by γ1. A
 * voltage U between the layers opens a gap Uγ1/√(γ1² + U²) in the low pair,
 * at a ring around K (the "Mexican hat").
 */

const KINDS = [{ value: 'mono', label: 'Monolayer' }, { value: 'bi', label: 'Bilayer' }]
const W = 280
const H = 190
const KMAX = 0.8
const EMAX = 0.6

export default function TdBilayer() {
  const [kind, setKind] = useState('bi')
  const [U, setU] = useState(0)
  const hv = hbarV(V_F)
  const s = scales({ W, H, padL: 30, padR: 8, padT: 8, padB: 26, x0: -KMAX, x1: KMAX, y0: -EMAX, y1: EMAX })
  const curve = (f, sign) => path((k) => sign * f(Math.abs(k) * hv), -KMAX, KMAX, s.sx, s.sy, 160, -EMAX, EMAX)
  const lines = kind === 'mono'
    ? [[(e) => e, 'var(--ch-accent, var(--accent))']]
    : [[(e) => bilayerBands(e, U).low, 'var(--ch-accent, var(--accent))'], [(e) => bilayerBands(e, U).high, 'var(--text-secondary)']]
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Layers" options={KINDS} value={kind} onChange={setKind} />
        {kind === 'bi' && (
          <OsSlider label="Bias U" value={U} min={0} max={0.4} step={0.1} onChange={setU} aria="Voltage between the layers in electronvolts" show={(v) => `${num(v, 1)} eV`} />
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(19)} role="img"
        aria-label={kind === 'mono' ? 'Monolayer graphene near K: a straight cone.' : `Bilayer graphene near K with bias ${U} electronvolts.`}>
        <Axes s={s} xTicks={[-0.8, -0.4, 0, 0.4, 0.8]} fmtX={(v) => (v < 0 ? `−${-v}` : String(v))} yTicks={[-0.6, -0.3, 0, 0.3, 0.6]} fmtY={(v) => (v < 0 ? `−${-v}` : String(v))} xLabel="k from K (per nm)" yLabel="E (eV)" y0Line={0} />
        {lines.map(([f, c], i) => (
          <g key={i}>
            <path d={curve(f, 1)} fill="none" stroke={c} strokeWidth="1.8" />
            <path d={curve(f, -1)} fill="none" stroke={c} strokeWidth="1.8" />
          </g>
        ))}
      </svg>
      <p className="fig-dm-readout">
        {kind === 'mono' ? (
          <span>Gap: <b>0</b>, and no mass: the cone is straight</span>
        ) : (
          <>
            <span>Gap: <b>{num(bilayerGap(U) * 1000, 0)} meV</b></span>
            <span>Mass at U = 0: <b>{num(bilayerMass(), 3)} m</b></span>
          </>
        )}
      </p>
    </div>
  )
}
