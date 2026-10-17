import { useState } from 'react'
import { D_GHZ, GAMMA_MHZ_PER_MT, odmrDips } from './nvMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — A defect with a spin, and the two transitions a magnet splits.
 *
 * The NV⁻ ground state is a spin triplet: ms = 0 sits 2.87 GHz below the
 * ms = ±1 pair even with no field (the zero field splitting D). A magnetic
 * field along the defect's axis splits ±1 by 2γB, 28 MHz per millitesla each
 * way. The qubit is ms = 0 and one of the ±1 levels; the two microwave
 * transitions are what ODMR measures. The reader turns the field and watches
 * the pair open, which is the sensor in one picture.
 */
export default function NvLevels() {
  const [b, setB] = useState(3)
  const [lo, hi] = odmrDips(b)
  const H = 150, W = 300
  const y = (ghz) => H - 20 - ((ghz - 2.6) / 0.6) * (H - 40)

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1fr)', gap: 14, alignItems: 'start' }}>
      <div>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="NV ground state levels with a magnetic field" style={{ width: '100%', display: 'block' }}>
          <line x1="40" x2="140" y1={H - 8} y2={H - 8} stroke="var(--accent-strong)" strokeWidth="2" />
          <text x="90" y={H - 12} textAnchor="middle" fontSize="6.5" fontFamily="var(--font-mono)" fill="var(--accent-strong)">ms = 0</text>
          <line x1="160" x2="260" y1={y(lo)} y2={y(lo)} stroke="var(--gate-z-stroke)" strokeWidth="2" />
          <text x="264" y={y(lo) + 2} fontSize="6.5" fontFamily="var(--font-mono)" fill="var(--gate-z-stroke)">ms = −1</text>
          <line x1="160" x2="260" y1={y(hi)} y2={y(hi)} stroke="var(--gate-z-stroke)" strokeWidth="2" />
          <text x="264" y={y(hi) + 2} fontSize="6.5" fontFamily="var(--font-mono)" fill="var(--gate-z-stroke)">ms = +1</text>
          <line x1="90" x2="205" y1={H - 8} y2={y(lo)} stroke="var(--accent)" strokeWidth="1" strokeDasharray="3 2" />
          <line x1="90" x2="215" y1={H - 8} y2={y(hi)} stroke="var(--accent)" strokeWidth="1" strokeDasharray="3 2" />
          <text x="150" y={(H - 8 + y(lo)) / 2 + 10} textAnchor="middle" fontSize="6" fontFamily="var(--font-mono)" fill="var(--text-secondary)">{lo.toFixed(3)} GHz</text>
          <text x="150" y={(H - 8 + y(hi)) / 2 - 6} textAnchor="middle" fontSize="6" fontFamily="var(--font-mono)" fill="var(--text-secondary)">{hi.toFixed(3)} GHz</text>
          <line x1="150" x2="150" y1={y(D_GHZ)} y2={H - 8} stroke="var(--border-strong)" strokeWidth="0.6" />
          <text x="146" y={(y(D_GHZ) + H - 8) / 2} textAnchor="end" fontSize="5.5" fill="var(--text-muted)">D = 2.87 GHz</text>
        </svg>
        <p className="font-mono" style={{ margin: '2px 0 0', fontSize: 10.5, color: 'var(--text-muted)', textAlign: 'center' }}>ground state triplet · the qubit is ms = 0 and ms = −1</p>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <label style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
          <span style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, color: 'var(--text-primary)' }}><span>Field along the NV axis</span><span className="font-mono" style={{ color: 'var(--text-secondary)' }}>{b.toFixed(1)} mT</span></span>
          <input type="range" min={0} max={10} step={0.1} value={b} onChange={(e) => setB(Number(e.target.value))} aria-label="Field along the NV axis" aria-valuetext={`B ${b.toFixed(1)} millitesla`} style={{ width: '100%', accentColor: 'var(--accent)' }} />
        </label>
        <div className="value-card"><span className="value-label">Splitting of the ±1 pair</span><p className="font-mono" style={{ margin: 0, fontSize: 15, fontWeight: 800, color: 'var(--text-primary)' }}>{(2 * GAMMA_MHZ_PER_MT * b).toFixed(0)} MHz</p><p style={{ margin: '2px 0 0', fontSize: 11.5, color: 'var(--text-muted)' }}>2γB, with γ = 28 MHz per mT. Read the splitting and you have read the field.</p></div>
        <SettledReadout text={`B ${b.toFixed(1)} mT: splitting of the plus and minus 1 pair ${(2 * GAMMA_MHZ_PER_MT * b).toFixed(0)} MHz.`} />
        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>A fridge magnet is about 5 mT; the Earth's field is 0.05 mT and moves the lines by 1.4 MHz, which an NV resolves easily. Nothing here needs cooling.</p>
      </div>
    </div>
  )
}
