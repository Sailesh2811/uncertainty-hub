import { useState } from 'react'
import { MODALITIES, opsPerLifetime } from './modalities.js'

/**
 * Fig. — Gate time against coherence time, both on log axes.
 *
 * Neither number means anything alone. A qubit that lives for an hour but
 * needs a millisecond per gate and one that lives 100 µs with 30 ns gates
 * both get a few thousand operations before decoherence wins. The diagonals
 * are lines of equal operations per lifetime; a platform's distance above
 * the 10^4 line is its real headroom. Photons are left off: they have no
 * idle lifetime to plot, which is itself the lesson of part 4.
 */
const W = 320, H = 220, L = 46, R = 12, T = 14, B = 34
const TX = [-9, -7, -5, -3]     // gate time, log10 s: 1 ns .. 1 ms
const TY = [-6, -4, -2, 0, 2, 4] // coherence, log10 s: 1 µs .. 10^4 s
const x = (s) => L + ((Math.log10(s) - TX[0]) / (TX[TX.length - 1] - TX[0])) * (W - L - R)
const y = (s) => H - B - ((Math.log10(s) - TY[0]) / (TY[TY.length - 1] - TY[0])) * (H - T - B)
const label = (e) => (e < 0 ? `${['n', 'µ', 'm'][Math.floor((e + 9) / 3)] || ''}${10 ** (e - 3 * Math.floor(e / 3))}s`.replace('1µs', '1 µs') : e === 0 ? '1 s' : `10^${e} s`)

export default function ModalityMap() {
  const [hover, setHover] = useState(null)
  const pts = MODALITIES.filter((m) => m.gate2 && m.t2)

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Two qubit gate time against coherence time for five qubit platforms" style={{ width: '100%', display: 'block' }}>
        {TY.map((e) => (
          <g key={`y${e}`}>
            <line x1={L} x2={W - R} y1={y(10 ** e)} y2={y(10 ** e)} stroke="var(--border)" strokeWidth="0.6" />
            <text x={L - 5} y={y(10 ** e) + 3} textAnchor="end" fontSize="7.5" fontFamily="var(--font-mono)" fill="var(--text-muted)">{label(e)}</text>
          </g>
        ))}
        {TX.map((e) => (
          <text key={`x${e}`} x={x(10 ** e)} y={H - B + 12} textAnchor="middle" fontSize="7.5" fontFamily="var(--font-mono)" fill="var(--text-muted)">{label(e)}</text>
        ))}
        {/* Equal operations-per-lifetime diagonals: t2 = k · gate */}
        {[1e2, 1e4, 1e6].map((k) => {
          const g0 = 10 ** TX[0], g1 = 10 ** TX[TX.length - 1]
          const p0 = { gx: g0, ty: Math.min(Math.max(k * g0, 10 ** TY[0]), 10 ** TY[TY.length - 1]) }
          const p1 = { gx: g1, ty: Math.min(Math.max(k * g1, 10 ** TY[0]), 10 ** TY[TY.length - 1]) }
          return (
            <g key={k}>
              <line x1={x(p0.gx)} y1={y(p0.ty)} x2={x(p1.gx)} y2={y(p1.ty)} stroke="var(--accent)" strokeWidth={k === 1e4 ? 1.2 : 0.6} strokeDasharray="3 3" opacity={k === 1e4 ? 0.8 : 0.45} />
              <text x={x(p1.gx) - 2} y={y(p1.ty) - 3} textAnchor="end" fontSize="7" fontFamily="var(--font-mono)" fill="var(--accent-strong)">10^{Math.log10(k)} ops</text>
            </g>
          )
        })}
        {pts.map((m) => {
          const on = hover === m.key
          return (
            <g key={m.key} onMouseEnter={() => setHover(m.key)} onMouseLeave={() => setHover(null)} style={{ cursor: 'default' }}>
              <circle cx={x(m.gate2)} cy={y(m.t2)} r={on ? 7 : 5} fill={on ? 'var(--accent-strong)' : 'var(--bg-card)'} stroke="var(--accent-strong)" strokeWidth="1.6" />
              <text x={x(m.gate2) + 9} y={y(m.t2) + 3} fontSize="8.5" fontWeight="700" fill="var(--text-primary)">{m.short}</text>
            </g>
          )
        })}
        <text x={(L + W - R) / 2} y={H - 2} textAnchor="middle" fontSize="8" fill="var(--text-secondary)">two qubit gate time →</text>
        <text x="9" y={(T + H - B) / 2} textAnchor="middle" fontSize="8" fill="var(--text-secondary)" transform={`rotate(-90 9 ${(T + H - B) / 2})`}>coherence T2 →</text>
      </svg>
      <p style={{ margin: '6px 0 0', fontSize: 12, color: hover ? 'var(--text-primary)' : 'var(--text-muted)', minHeight: 34 }}>
        {hover
          ? (() => { const m = pts.find((p) => p.key === hover); const n = opsPerLifetime(m); return `${m.name}: about ${n >= 1e6 ? (n / 1e6).toFixed(0) + ' million' : Math.round(n).toLocaleString()} two qubit gates fit inside one T2.` })()
          : 'Hover a platform. The dashed diagonals are lines of equal gates per lifetime.'}
      </p>
    </div>
  )
}
