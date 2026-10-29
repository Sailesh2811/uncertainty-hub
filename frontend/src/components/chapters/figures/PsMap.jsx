import { svgStyle } from './deShared.js'

/**
 * A phase-space map for the Phase Space and Tomography figures and the
 * Wigner lab: x across, p up, the square [−L, L]². Each cell is shaded by
 * its value relative to `scale`: positive in the chapter accent, negative in
 * --text-secondary (grey in both themes), because a negative Wigner value is
 * the point of several figures and must not read as a small positive one.
 * Not --danger: that token means an error, and a negative W is physics.
 *
 * `g` is a grid from lib/sensing/phaseSpace.js (`values` rows run from
 * p = L at the top down to p = −L). `overlay(sx, sy)` draws on top.
 */

const W = 200
const PAD = 24
const SIDE = W - PAD - 8

export default function PsMap({ g, scale, label, rem = 14, overlay, title }) {
  const { values, L, n } = g
  const max = scale ?? Math.max(1e-12, ...values.flat().map(Math.abs))
  const sx = (x) => PAD + (SIDE * (x + L)) / (2 * L)
  const sy = (p) => 8 + (SIDE * (L - p)) / (2 * L)
  const cell = SIDE / n
  const ticks = [-L, 0, L]
  const top = title ? 14 : 0

  return (
    <svg viewBox={`0 ${-top} ${W} ${W + top}`} style={svgStyle(rem)} role="img" aria-label={label}>
      {title && <text x={sx(0)} y={-3} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">{title}</text>}
      <rect x={sx(-L)} y={sy(L)} width={SIDE} height={SIDE} fill="var(--surface-soft)" stroke="var(--border-strong)" />
      {values.map((row, i) => row.map((v, j) => (Math.abs(v) / max > 0.02 ? (
        <rect key={`${i}-${j}`} x={PAD + j * cell} y={8 + i * cell} width={cell + 0.3} height={cell + 0.3}
          fill={v >= 0 ? 'var(--ch-accent)' : 'var(--text-secondary)'} fillOpacity={Math.min(1, Math.abs(v) / max)} />
      ) : null)))}
      <line x1={sx(-L)} y1={sy(0)} x2={sx(L)} y2={sy(0)} stroke="var(--border-strong)" strokeWidth="0.5" />
      <line x1={sx(0)} y1={sy(-L)} x2={sx(0)} y2={sy(L)} stroke="var(--border-strong)" strokeWidth="0.5" />
      {overlay && overlay(sx, sy)}
      {ticks.map((t) => (
        <g key={t}>
          <text x={sx(t)} y={sy(-L) + 11} fontSize="8" textAnchor="middle" fill="var(--text-muted)">{t < 0 ? `−${-t}` : t}</text>
          <text x={sx(-L) - 4} y={sy(t) + 3} fontSize="8" textAnchor="end" fill="var(--text-muted)">{t < 0 ? `−${-t}` : t}</text>
        </g>
      ))}
      <text x={sx(L)} y={sy(-L) + 21} fontSize="8" textAnchor="end" fill="var(--text-secondary)">x</text>
      <text x={sx(-L) - 4} y={sy(L) - 1} fontSize="8" textAnchor="end" fill="var(--text-secondary)">p</text>
    </svg>
  )
}
