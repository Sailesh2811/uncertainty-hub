import { useState } from 'react'
import Axes from './DeAxes.jsx'
import { Chips } from './snShared.jsx'
import SettledReadout from './SettledReadout.jsx'
import { svgStyle, scales } from './deShared.js'
import { exactTwoLevel, rabiP1, blochSiegert, exactResonance, fmt } from '../../../lib/optics/lightMatter.js'

/**
 * Fig. what the rotating wave approximation drops. On resonance, the exact
 * lab-frame evolution (accent) against the RWA's smooth Rabi curve
 * (dashed), over one π pulse, for Ω/ω0 = 0.1 or 0.3. The exact curve wobbles
 * at 2ω0 about the smooth one; the readout gives the largest gap, about
 * Ω/(4ω0), and the exact resonance from the Floquet calculation against the
 * Bloch-Siegert estimate ω0 + Ω²/(4ω0).
 */

const W = 300
const H = 160
const RATIOS = [0.1, 0.3]

function curve(r) {
  const pts = exactTwoLevel({ w0: 1, w: 1, Omega: r, tEnd: Math.PI / r, steps: 120, every: 1 })
  let err = 0
  for (const p of pts) err = Math.max(err, Math.abs(p.pe - rabiP1(p.t, r, 0)))
  const res = exactResonance({ w0: 1, Omega: r, span: r * r * 0.6 + 0.002, points: 13, steps: 1200 })
  return { pts, err, res: res.w }
}

export default function LmRwa() {
  const [r, setR] = useState(0.1)
  const { pts, err, res } = curve(r)
  const tEnd = Math.PI / r
  const s = scales({ W, H, x0: 0, x1: tEnd, y0: 0, y1: 1.08 })
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${s.sx(p.t).toFixed(1)} ${s.sy(p.pe).toFixed(1)}`).join('')
  const smooth = pts.map((p, i) => `${i ? 'L' : 'M'}${s.sx(p.t).toFixed(1)} ${s.sy(rabiP1(p.t, r, 0)).toFixed(1)}`).join('')
  return (
    <div className="fig-dm-panel">
      <Chips label="Drive strength" options={RATIOS.map((v) => ({ value: v, label: `Ω/ω0 = ${v}` }))} value={r} onChange={setR} />
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(22)} role="img"
        aria-label={`Exact and rotating-wave excited probability over a pi pulse at Omega over omega0 = ${r}. Largest gap ${fmt(err)}.`}>
        <Axes s={s} xTicks={[0, tEnd / 2, tEnd]} fmtX={(t) => (t === 0 ? '0' : t === tEnd ? 'π/Ω' : 'π/2Ω')} yTicks={[0, 0.5, 1]} xLabel="t" yLabel="P(e)" />
        <path d={smooth} fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" strokeDasharray="4 3" />
        <path d={d} fill="none" stroke="var(--ch-accent)" strokeWidth="1.4" />
      </svg>
      <p className="fig-dm-readout">
        <span>Largest gap: <b>{fmt(err)}</b></span>
        <span>Exact resonance: <b>{fmt(res, 4)} ω0</b></span>
        <span>ω0 + Ω²/4ω0: <b>{fmt(1 + blochSiegert(r, 1), 4)} ω0</b></span>
      </p>
      <SettledReadout text={`Omega over omega0 ${r}: largest gap ${fmt(err)}, exact resonance ${fmt(res, 4)} omega0.`} />
    </div>
  )
}
