import { useState } from 'react'
import { bestThreshold, poisson } from './trapMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — Reading an ion is counting photons.
 *
 * Shine the readout laser and one qubit state scatters photons continuously
 * (bright) while the other is off resonance and stays dark. Collect for some
 * hundreds of microseconds and count. The two histograms are Poisson; the
 * readout error is their overlap past a threshold, and it falls as the
 * detection window grows. The reader trades time for fidelity, which is the
 * trade an ion trap makes on every shot.
 */
export default function FluorescenceReadout() {
  const [windowUs, setWindowUs] = useState(200)
  const rateBright = 0.12 // photons detected per µs, ~2% collection of a few MHz scatter
  const rateDark = 0.004  // background and off-resonant scatter
  const bright = rateBright * windowUs, dark = rateDark * windowUs
  const { threshold, error } = bestThreshold(bright, dark)
  const kMax = Math.ceil(bright + 4 * Math.sqrt(bright) + 2)
  const pmax = Math.max(poisson(Math.round(dark), dark), poisson(Math.round(bright), bright))
  const W = 300, H = 100, bw = W / (kMax + 1)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Photon count histograms for bright and dark qubit states" style={{ width: '100%', display: 'block' }}>
        {Array.from({ length: kMax + 1 }, (_, k) => {
          const hb = (poisson(k, bright) / pmax) * (H - 20), hd = (poisson(k, dark) / pmax) * (H - 20)
          return (
            <g key={k}>
              <rect x={k * bw + 1} y={H - 12 - hd} width={bw - 2} height={hd} fill="var(--text-muted)" opacity="0.7" />
              <rect x={k * bw + 1} y={H - 12 - hb} width={bw - 2} height={hb} fill="var(--accent)" opacity="0.75" />
            </g>
          )
        })}
        <line x1={(threshold + 1) * bw} x2={(threshold + 1) * bw} y1="4" y2={H - 10} stroke="var(--signal)" strokeWidth="1.2" strokeDasharray="3 2" />
        <text x={(threshold + 1) * bw + 3} y="9" fontSize="4.5" fontWeight="700" fill="var(--signal)">threshold {threshold}</text>
      </svg>
      <div className="font-mono" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, color: 'var(--text-muted)', marginTop: -6 }}>
        <span>0 photons</span><span>{kMax} photons</span>
      </div>
      <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
        <span style={{ display: 'flex', justifyContent: 'space-between' }}><span>Detection window</span><span className="font-mono">{windowUs} µs</span></span>
        <input type="range" min={20} max={1000} step={10} value={windowUs} onChange={(e) => setWindowUs(Number(e.target.value))} aria-label="Detection window" aria-valuetext={`${windowUs} microseconds`} style={{ width: '100%', accentColor: 'var(--accent)' }} />
      </label>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        <div className="value-card"><span className="value-label">Bright state</span><p className="font-mono" style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--accent-strong)' }}>{bright.toFixed(1)} photons</p></div>
        <div className="value-card"><span className="value-label">Dark state</span><p className="font-mono" style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--text-secondary)' }}>{dark.toFixed(2)} photons</p></div>
        <div className="value-card"><span className="value-label">Readout error</span><p className="font-mono" style={{ margin: 0, fontSize: 14, fontWeight: 700, color: error < 1e-3 ? 'var(--accent-strong)' : 'var(--danger)' }}>{error < 1e-4 ? '<0.01%' : `${(error * 100).toFixed(2)}%`}</p></div>
      </div>
      <SettledReadout text={`Window ${windowUs} microseconds: readout error ${error < 1e-4 ? 'below 0.01' : (error * 100).toFixed(2)} percent.`} />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Grey, bunched near zero, is the dark state; the filled histogram further right is the bright. The dashed line is the best count threshold. At 200 µs the error is already below a tenth of a percent; a transmon's readout is ten times faster and ten times worse, which is the trade in one figure.
      </p>
    </div>
  )
}
