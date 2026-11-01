import { useState } from 'react'
import {
  afcForward, afcBackward, afcForwardMax, afcToothFactor,
} from '../../../lib/qcomm/memories.js'
import { svgStyle, lin } from './snScales.js'
import { Chips } from './snShared.jsx'
import { num, pct } from './qmShared.js'

/**
 * Fig. - The atomic frequency comb.
 *
 * Top: the absorption profile of the prepared ensemble, teeth spaced Δ
 * apart with width Δ/F, for the chosen finesse F. Bottom: recall
 * efficiency against peak optical depth d. Forward recall (solid) rises,
 * peaks at d/F = 2 and falls, because the echo is absorbed again on the
 * way out; it can never pass 4e⁻², 54 %. Backward recall (dashed) keeps
 * rising towards the tooth factor e^(−7/F²): at F = 4 the forward peak is
 * 35 % at d = 8, and backward reaches 48 % at d = 8 and 64 % at d = 20.
 */

const W = 270
const FINESSES = [2, 4, 10]

export default function QmAfc() {
  const [F, setF] = useState(4)
  const [d, setD] = useState(8)
  const left = 28
  const right = W - 10
  // Comb: teeth at integers, Gaussian of FWHM 1/F.
  const cx = lin(-3.5, 3.5, left, right)
  const cyy = lin(0, 1, 58, 14)
  const s = 1 / F / 2.355
  let comb = ''
  for (let i = 0; i <= 420; i += 1) {
    const f = -3.5 + (7 * i) / 420
    const k = Math.round(f)
    const a = Math.exp(-((f - k) ** 2) / (2 * s * s))
    comb += `${i ? 'L' : 'M'}${cx(f).toFixed(1)} ${cyy(a).toFixed(1)}`
  }
  const ex = lin(0, 30, left, right)
  const ey = lin(0, 1, 150, 82)
  const curve = (fn) => {
    let p = ''
    for (let i = 0; i <= 150; i += 1) {
      const v = (30 * i) / 150
      p += `${i ? 'L' : 'M'}${ex(v).toFixed(1)} ${ey(fn(v, F)).toFixed(1)}`
    }
    return p
  }
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Finesse" options={FINESSES.map((v) => ({ value: v, label: `F = ${v}` }))} value={F} onChange={setF} />
        <Chips label="Optical depth" options={[4, 8, 20].map((v) => ({ value: v, label: `d = ${v}` }))} value={d} onChange={setD} />
      </div>
      <svg viewBox={`0 0 ${W} 176`} style={svgStyle(20)} role="img"
        aria-label={`Finesse ${F}, depth ${d}: forward ${pct(afcForward(d, F))}, backward ${pct(afcBackward(d, F))}.`}>
        <text x={left} y={10} fontSize="8" fill="var(--text-secondary)">absorption against frequency (units of Δ)</text>
        <line x1={left} y1={58} x2={right} y2={58} stroke="var(--border-strong)" />
        <path d={comb} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.4" />
        <line x1={cx(0)} y1={64} x2={cx(1)} y2={64} stroke="var(--text-muted)" />
        <text x={cx(0.5)} y={72} fontSize="7" textAnchor="middle" fill="var(--text-muted)">Δ</text>
        <line x1={left} y1={150} x2={right} y2={150} stroke="var(--border-strong)" />
        <line x1={left} y1={82} x2={left} y2={150} stroke="var(--border-strong)" />
        {[0, 0.5, 1].map((v) => (
          <text key={v} x={left - 4} y={ey(v) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{v}</text>
        ))}
        {[0, 10, 20, 30].map((v) => (
          <text key={v} x={ex(v)} y={161} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{v}</text>
        ))}
        <text x={right} y={172} fontSize="8" textAnchor="end" fill="var(--text-secondary)">optical depth d</text>
        <text x={left + 4} y={88} fontSize="8" fill="var(--text-secondary)">efficiency</text>
        <path d={curve(afcForward)} fill="none" stroke="var(--ch-accent, var(--accent))" strokeWidth="1.8" />
        <path d={curve(afcBackward)} fill="none" stroke="var(--text-secondary)" strokeWidth="1.2" strokeDasharray="4 3" />
        <line x1={ex(d)} y1={82} x2={ex(d)} y2={150} stroke="var(--border-strong)" />
      </svg>
      <p className="fig-dm-readout">
        <span>Forward: <b>{num(afcForward(d, F), 3)}</b></span>
        <span>Backward: <b>{num(afcBackward(d, F), 3)}</b></span>
        <span>Best forward: <b>{num(afcForwardMax(F), 3)}</b></span>
        <span>Tooth factor: <b>{num(afcToothFactor(F), 3)}</b></span>
      </p>
    </div>
  )
}
