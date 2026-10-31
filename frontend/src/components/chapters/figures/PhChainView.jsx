/**
 * A row of atoms joined by springs, each drawn at its rest position plus a
 * displacement along the chain. Shared by the Phonons figures and PhononLab.
 *
 * `atoms` is [{ x, d, kind }]: rest position in units of a, displacement
 * (scaled by `amp`), and kind 1 or 2 for the two masses of a diatomic chain.
 */
export default function PhChainView({ atoms, label, amp = 0.28, width = 300, height = 64, radii = { 1: 6, 2: 6 } }) {
  const xs = atoms.map((p) => p.x)
  const lo = Math.min(...xs) - 0.5
  const hi = Math.max(...xs) + 0.5
  const sx = (x) => 10 + ((width - 20) * (x - lo)) / (hi - lo)
  const y = height / 2
  const pos = atoms.map((p) => sx(p.x + amp * p.d))
  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ maxWidth: '22rem', display: 'block', margin: '0 auto', width: '100%' }} role="img" aria-label={label}>
      {atoms.map((p) => (
        <line key={`rest${p.x}`} x1={sx(p.x)} y1={y + 14} x2={sx(p.x)} y2={y + 18} stroke="var(--border-strong)" />
      ))}
      {pos.slice(1).map((x, i) => (
        <path key={`s${i}`} d={spring(pos[i], x, y)} fill="none" stroke="var(--text-muted)" strokeWidth="1" />
      ))}
      {atoms.map((p, i) => (
        <circle key={`a${p.x}`} cx={pos[i]} cy={y} r={radii[p.kind] ?? 6}
          fill={p.kind === 2 ? 'var(--surface-soft)' : 'var(--ch-accent)'} stroke="var(--ch-accent)" strokeWidth="1.5" />
      ))}
    </svg>
  )
}

/** A zig-zag spring from x1 to x2 at height y. */
function spring(x1, x2, y) {
  const n = 6
  let d = `M${x1.toFixed(1)} ${y}`
  for (let i = 1; i < n; i += 1) {
    const x = x1 + ((x2 - x1) * i) / n
    d += `L${x.toFixed(1)} ${y + (i % 2 ? -4 : 4)}`
  }
  return `${d}L${x2.toFixed(1)} ${y}`
}
