import { useMemo, useState } from 'react'
import { countCollisions, heavyHex, squareLattice } from './scMath.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. — Why IBM's chips are heavy hex.
 *
 * Fixed frequency transmons collide: two neighbours too close in frequency,
 * or one qubit's 0→1 sitting on another's 1→2, and the gate between them
 * stops working. The number of collisions grows with the number of
 * neighbours. A square lattice gives every qubit four; heavy hex gives
 * corner qubits three and edge qubits two. Same qubit count, same
 * fabrication scatter, fewer collisions. The reader re-rolls the frequencies
 * and counts.
 */
function seeded(seed) {
  let s = seed
  return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648 }
}

export default function HeavyHexLattice() {
  const [seed, setSeed] = useState(1)
  const [spread, setSpread] = useState(200) // MHz of fabrication scatter, ± around 5 GHz
  const hex = useMemo(() => heavyHex(2, 3), [])
  const sq = useMemo(() => squareLattice(hex.nodes.length), [hex])
  const freqs = useMemo(() => { const r = seeded(seed); return Array.from({ length: Math.max(hex.nodes.length, sq.nodes.length) }, () => 5 + ((r() - 0.5) * 2 * spread) / 1000) }, [seed, spread, hex, sq])

  const draw = (lat, title, scale, pad) => {
    const xs = lat.nodes.map((n) => n.x), ys = lat.nodes.map((n) => n.y)
    const minX = Math.min(...xs), minY = Math.min(...ys)
    const W = (Math.max(...xs) - minX) * scale + pad * 2, H = (Math.max(...ys) - minY) * scale + pad * 2
    const px = (n) => ({ x: (n.x - minX) * scale + pad, y: (n.y - minY) * scale + pad })
    const bad = new Set()
    for (const [a, b] of lat.edges) {
      const d = Math.abs(freqs[a] - freqs[b])
      if (d < 0.04 || Math.abs(d - 0.25) < 0.04) { bad.add(`${a}-${b}`) }
    }
    const collisions = countCollisions(freqs, lat.edges)
    return (
      <div>
        <p style={{ margin: '0 0 4px', fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>{title} <span className="font-mono" style={{ color: collisions ? 'var(--danger)' : 'var(--accent-strong)' }}>· {collisions} collision{collisions === 1 ? '' : 's'}</span></p>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title} with ${collisions} frequency collisions`} style={{ width: '100%', display: 'block' }}>
          {lat.edges.map(([a, b]) => { const p = px(lat.nodes[a]), q = px(lat.nodes[b]); const isBad = bad.has(`${a}-${b}`); return <line key={`${a}-${b}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={isBad ? 'var(--danger)' : 'var(--border-strong)'} strokeWidth={isBad ? 2.4 : 1} /> })}
          {lat.nodes.map((n, i) => { const p = px(n); return <circle key={i} cx={p.x} cy={p.y} r={scale * 0.16} fill="var(--bg-card)" stroke="var(--accent-strong)" strokeWidth="1.2"><title>q{i}: {freqs[i].toFixed(3)} GHz</title></circle> })}
        </svg>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="lab-grid" data-min="narrow">
        {draw(sq, `Square lattice, ${sq.nodes.length} qubits, up to 4 neighbours`, 34, 12)}
        {draw(hex, `Heavy hex, ${hex.nodes.length} qubits, up to 3 neighbours`, 34, 12)}
      </div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <button type="button" className="cs-btn" onClick={() => setSeed((s) => s + 1)}>Re-roll the fab</button>
        <label style={{ flex: 1, minWidth: 180, fontSize: 12, color: 'var(--text-secondary)' }}>
          Frequency scatter ±{spread} MHz
          <input type="range" min={50} max={400} step={10} value={spread} onChange={(e) => setSpread(Number(e.target.value))} aria-label="Frequency scatter" aria-valuetext={`plus or minus ${spread} megahertz`} style={{ width: '100%', accentColor: 'var(--accent)' }} />
        </label>
      </div>
      <SettledReadout text={`Scatter plus or minus ${spread} megahertz: square lattice ${countCollisions(freqs, sq.edges)} collisions, heavy hex ${countCollisions(freqs, hex.edges)} collisions.`} />
      <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
        Red edges are pairs whose frequencies land within 40 MHz of each other or of the 250 MHz anharmonicity. Each re-roll is a new wafer with the same scatter. The square lattice has more edges, so it has more chances to collide; that is the whole argument, and it is why IBM gave up a quarter of its connectivity.
      </p>
    </div>
  )
}
