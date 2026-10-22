import { useMemo, useState } from 'react'
import { chainForRadial, chainScaleUm, gateFloorUs, secularMHz, stabilityQ } from './trapMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — Why an ion chain stops at a few dozen.
 *
 * Two ions talk through the shared motion of the whole chain: a laser pushes
 * on the qubit state and the push travels through the Coulomb springs. Gates
 * use the transverse (sideways) modes. The radial frequency is fixed by the
 * RF trap of the chapter's worked example, and the axial well is weakened as
 * ions are added so the chain stays a straight line; that puts all N
 * transverse modes in one fixed band below the radial frequency. Add ions
 * and the modes crowd together; a gate that addresses one mode must be
 * slower than the gap to its neighbours. The reader adds ions and watches
 * the gap close.
 */
// The worked trap: 200 V at 25 MHz, electrodes 150 µm away, ytterbium 171.
const RADIAL_MHZ = secularMHz(stabilityQ(200, 25, 150, 171), 25)
const LO = 1.9
const HI = 3.8
export default function ChainModes() {
  const [n, setN] = useState(6)
  const chain = useMemo(() => chainForRadial(n, RADIAL_MHZ), [n])
  const { u, axialMHz, modesMHz, minGapMHz } = chain
  const scale = chainScaleUm(axialMHz)
  const spanUm = (u[n - 1] - u[0]) * scale
  const gateUs = gateFloorUs(minGapMHz)

  const W = 300
  const px = (x) => W / 2 + (x * scale) / (spanUm / 2 + 4) * (W / 2 - 12)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <svg viewBox={`0 0 ${W} 34`} role="img" aria-label={`${n} ions in a chain`} style={{ width: '100%', display: 'block' }}>
        <line x1="8" x2={W - 8} y1="20" y2="20" stroke="var(--border)" />
        {u.map((x, i) => <circle key={i} cx={px(x)} cy="20" r={n > 20 ? 3.5 : 5.5} fill="var(--bg-card)" stroke="var(--accent-strong)" strokeWidth="1.5" />)}
      </svg>
      <p className="font-mono" style={{ margin: '-4px 0 0', fontSize: 11, color: 'var(--text-muted)', textAlign: 'center' }}>
        {n} ions over {spanUm.toFixed(0)} µm · spacing at the centre {((u[Math.ceil(n / 2)] - u[Math.floor((n - 1) / 2)]) * scale).toFixed(1)} µm · axial well {axialMHz.toFixed(2)} MHz
      </p>
      <div>
        <p style={{ margin: '0 0 4px', fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)' }}>Transverse mode frequencies, MHz</p>
        <svg viewBox={`0 0 ${W} 34`} role="img" aria-label="Normal mode spectrum" style={{ width: '100%', display: 'block' }}>
          <line x1="8" x2={W - 8} y1="24" y2="24" stroke="var(--border-strong)" />
          {modesMHz.map((m, i) => { const x = 8 + ((m - LO) / (HI - LO)) * (W - 16); const top = i === n - 1; return <line key={i} x1={x} x2={x} y1="6" y2="24" stroke={top ? 'var(--accent-strong)' : 'var(--accent)'} strokeWidth={top ? 2 : 1.2} /> })}
          {[2, 2.5, 3, 3.5].map((f) => <text key={f} x={8 + ((f - LO) / (HI - LO)) * (W - 16)} y="32" textAnchor="middle" fontSize="4.5" fontFamily="var(--font-mono)" fill="var(--text-muted)">{f} MHz</text>)}
        </svg>
      </div>
      <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
        <span style={{ display: 'flex', justifyContent: 'space-between' }}><span>Ions in the chain</span><span className="font-mono">{n}</span></span>
        <input type="range" min={2} max={40} step={1} value={n} onChange={(e) => setN(Number(e.target.value))} aria-label="Ions in the chain" aria-valuetext={`${n} ions`} style={{ width: '100%', accentColor: 'var(--accent)' }} />
      </label>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <div className="value-card"><span className="value-label">Closest mode gap</span><p className="font-mono" style={{ margin: 0, fontSize: 14, fontWeight: 700, color: minGapMHz < 0.05 ? 'var(--danger)' : 'var(--text-primary)' }}>{(minGapMHz * 1000).toFixed(0)} kHz</p></div>
        <div className="value-card"><span className="value-label">Shortest gate the gap allows</span><p className="font-mono" style={{ margin: 0, fontSize: 14, fontWeight: 700, color: gateUs > 100 ? 'var(--danger)' : 'var(--text-primary)' }}>{gateUs < 1000 ? `${gateUs.toFixed(0)} µs` : `${(gateUs / 1000).toFixed(1)} ms`}</p></div>
      </div>
      <SettledReadout text={`Closest mode gap ${(minGapMHz * 1000).toFixed(0)} kilohertz, shortest gate ${gateUs < 1000 ? `${gateUs.toFixed(0)} microseconds` : `${(gateUs / 1000).toFixed(1)} milliseconds`}`} />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        The highest mode, the whole chain swaying sideways together, sits at the radial frequency, 3.6 MHz. The other modes fill a band beneath it that does not widen as ions are added. At 20 ions the closest gap is about 17 kHz and a mode selective gate needs about 60 µs; at 32 ions it is 7 kHz and over 130 µs. That is why Quantinuum splits its ions into short chains and shuttles them.
      </p>
    </div>
  )
}
