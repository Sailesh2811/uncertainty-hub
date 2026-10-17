import { useState } from 'react'
import { combineT1, dielectricT1Us, purcellT1Us } from './scMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — Where a transmon's lifetime goes.
 *
 * T1 is not one number the qubit has; it is the sum of every way energy can
 * leave, and rates add. Three channels carry most of it: dielectric loss in
 * the materials (set by the internal quality factor), the Purcell leak
 * through the readout resonator, and quasiparticles, stray broken Cooper
 * pairs, which set a floor. The bars are each channel's T1 on its own; the
 * line is what you get, always shorter than the shortest bar. Fix the worst
 * channel and the next one takes over: that is what a decade of coherence
 * work has looked like.
 */
const fmt = (us) => (us >= 1000 ? `${(us / 1000).toFixed(1)} ms` : `${us.toFixed(0)} µs`)
/** The same number as fmt, with the unit in words for a screen reader. */
const spoken = (us) => (us >= 1000 ? `${(us / 1000).toFixed(1)} milliseconds` : `${us.toFixed(0)} microseconds`)

export default function T1Budget() {
  const [logQ, setLogQ] = useState(6.3)   // internal Q, 10^logQ
  const [filter, setFilter] = useState(true)
  const [qp, setQp] = useState(600)       // quasiparticle-limited T1, µs
  const q = 10 ** logQ
  const diel = dielectricT1Us(q, 5)
  const purcell = purcellT1Us(70, 1500, 1, filter ? 50 : 1)
  const total = combineT1(diel, purcell, qp)
  const rows = [
    { k: 'Dielectric loss', v: diel, note: `Q = ${q >= 1e6 ? (q / 1e6).toFixed(1) + ' million' : Math.round(q / 1e3) + ' thousand'}` },
    { k: 'Purcell leak', v: purcell, note: filter ? 'with filter' : 'no filter' },
    { k: 'Quasiparticles', v: qp, note: 'shielding and cooling' },
  ]
  const max = 3000
  const w = (v) => `${Math.min(100, (Math.log10(v) - 1) / (Math.log10(max) - 1) * 100)}%`

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {rows.map((r) => (
          <div key={r.k}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 2 }}>
              <span style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>{r.k} <span style={{ fontWeight: 500, color: 'var(--text-muted)' }}>· {r.note}</span></span>
              <span className="font-mono" style={{ color: 'var(--text-primary)' }}>{fmt(r.v)}</span>
            </div>
            <div style={{ position: 'relative', height: 10, borderRadius: 999, background: 'var(--surface-muted)' }}>
              <div style={{ position: 'absolute', inset: 0, width: w(r.v), borderRadius: 999, background: r.v === Math.min(...rows.map((x) => x.v)) ? 'var(--danger)' : 'var(--accent)', opacity: 0.7, transition: 'width .25s' }} />
            </div>
          </div>
        ))}
        <div style={{ position: 'relative', height: 26, marginTop: 4 }}>
          <div style={{ position: 'absolute', left: w(total), top: 0, bottom: 0, width: 2, background: 'var(--text-primary)' }} />
          <span className="font-mono" style={{ position: 'absolute', left: `calc(${w(total)} + 6px)`, top: 4, fontSize: 12, fontWeight: 800, color: 'var(--text-primary)' }}>T1 = {fmt(total)}</span>
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, display: 'flex', justifyContent: 'space-between', fontSize: 9, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}><span>10 µs</span><span>100 µs</span><span>1 ms</span></div>
        </div>
      </div>

      <div className="lab-grid" data-min="narrow">
        <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
          Materials quality Q
          <input type="range" min={5} max={7.3} step={0.05} value={logQ} onChange={(e) => setLogQ(Number(e.target.value))} aria-label="Internal quality factor" aria-valuetext={rows[0].note} style={{ width: '100%', accentColor: 'var(--accent)' }} />
        </label>
        <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
          Quasiparticle floor {fmt(qp)}
          <input type="range" min={100} max={3000} step={50} value={qp} onChange={(e) => setQp(Number(e.target.value))} aria-label="Quasiparticle limited lifetime" aria-valuetext={spoken(qp)} style={{ width: '100%', accentColor: 'var(--accent)' }} />
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text-secondary)' }}>
          <input type="checkbox" checked={filter} onChange={(e) => setFilter(e.target.checked)} /> Purcell filter fitted
        </label>
      </div>
      <SettledReadout text={`T1 ${spoken(total)}. Dielectric ${spoken(diel)}, Purcell ${spoken(purcell)}, quasiparticles ${spoken(qp)}.`} />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        The red bar is the channel that owns the lifetime. Rates add, so T1 is always below the shortest bar. Q of a few million and a filter is where 2024 devices sit, at 100 to 300 µs; the tantalum and sapphire work pushing Q past ten million is what moves the first bar, and then quasiparticles become the wall.
      </p>
    </div>
  )
}
