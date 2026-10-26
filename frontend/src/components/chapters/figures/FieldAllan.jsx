import { useMemo, useState } from 'react'
import { frequencyRecord, allanCurve, logSlope } from '../../../lib/quantum/fieldSensors.js'
import { logScale, decades, tenTo, pathOf } from './fieldAxes.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - three noises, three slopes.
 *
 * A simulated record of 4,096 fractional-frequency readings, one per second,
 * built from any mix of white noise (size 1), flicker (level 0.1) and a
 * random walk (step 0.02), in units of 10⁻¹⁵. Its Allan deviation is
 * computed and drawn on log axes with the fitted slope. White alone falls as
 * τ^(−½); flicker alone is flat; the walk alone rises as τ^(+½). Together
 * they make the bathtub every clock plot shows.
 */

const W = 300
const H = 190
const L = 42
const R = 12
const TOP = 12
const B = 32
const TAU = [1, 1024]
const SIG = [1e-3, 3]
const sx = logScale(TAU[0], TAU[1], L, W - R)
const sy = logScale(SIG[0], SIG[1], H - B, TOP)

const KINDS = [
  { id: 'white', label: 'White', size: 1 },
  { id: 'flicker', label: 'Flicker', size: 0.1 },
  { id: 'walk', label: 'Random walk', size: 0.02 },
]

export default function FieldAllan() {
  const [on, setOn] = useState({ white: true, flicker: false, walk: false })
  const [seed, setSeed] = useState(1)
  const curve = useMemo(() => {
    const y = frequencyRecord({
      seed,
      white: on.white ? 1 : 0,
      flicker: on.flicker ? 0.1 : 0,
      walk: on.walk ? 0.02 : 0,
    })
    return allanCurve(y, 1)
  }, [on, seed])
  const any = on.white || on.flicker || on.walk
  const slope = any ? logSlope(curve) : NaN
  const best = any ? curve.reduce((a, b) => (b.sigma < a.sigma ? b : a)) : null
  const clampS = (s) => Math.min(Math.max(s, SIG[0]), SIG[1])

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Noise in the record">
          {KINDS.map((k) => (
            <button key={k.id} type="button" className={`fig-dm-chip${on[k.id] ? ' is-on' : ''}`} aria-pressed={on[k.id]}
              onClick={() => setOn((o) => ({ ...o, [k.id]: !o[k.id] }))}>{k.label}</button>
          ))}
          <button type="button" className="fig-dm-chip" onClick={() => setSeed((s) => s + 1)}>New record</button>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: '24rem', display: 'block', marginInline: 'auto' }} role="img"
        aria-label={any ? `Allan deviation against averaging time. Fitted slope ${slope.toFixed(2)}. Lowest point ${best.sigma.toFixed(3)} at ${best.tau} seconds.` : 'No noise selected.'}>
        <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="var(--border)" />
        <line x1={L} y1={TOP} x2={L} y2={H - B} stroke="var(--border)" />
        {decades(...TAU).map((e) => (
          <text key={`x${e}`} x={sx(10 ** e)} y={H - B + 12} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{tenTo(e)}</text>
        ))}
        {decades(...SIG).map((e) => (
          <text key={`y${e}`} x={L - 4} y={sy(10 ** e) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{tenTo(e)}</text>
        ))}
        <text x={(L + W - R) / 2} y={H - 4} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">averaging time τ (s)</text>
        <text x={10} y={(TOP + H - B) / 2} fontSize="9" textAnchor="middle" fill="var(--text-secondary)" transform={`rotate(-90 10 ${(TOP + H - B) / 2})`}>σ<tspan baselineShift="sub" fontSize="7">y</tspan> (10⁻¹⁵)</text>
        {any && (
          <>
            <path d={pathOf(curve.map((p) => [sx(p.tau), sy(clampS(p.sigma))]))} fill="none" stroke="var(--ch-accent)" strokeWidth="2" />
            {curve.map((p) => <circle key={p.tau} cx={sx(p.tau)} cy={sy(clampS(p.sigma))} r="2.5" fill="var(--ch-accent)" />)}
          </>
        )}
      </svg>

      <p className="fig-dm-readout">
        <span>Fitted slope: <b>{any ? slope.toFixed(2) : '·'}</b></span>
        <span>σ<sub>y</sub> at 1 s: <b>{any ? curve[0].sigma.toFixed(3) : '·'}</b></span>
        <span>Lowest: <b>{best ? `${best.sigma.toFixed(3)} at ${best.tau} s` : '·'}</b></span>
      </p>
      <SettledReadout text={any ? `Fitted slope ${slope.toFixed(2)}, lowest ${best.sigma.toFixed(3)} at ${best.tau} seconds.` : 'No noise selected.'} />
    </div>
  )
}
