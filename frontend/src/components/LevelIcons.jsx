import { iconBase } from '../lib/iconBase.js'

/**
 * LevelIcons — the four level marks, drawn rather than borrowed.
 *
 * The pages used lucide's Atom / Zap / Layers / Telescope, which are generic
 * category badges: a lightning bolt says "intermediate" only by convention,
 * and says nothing about what is in the level. These four draw the actual
 * object each level is about, in one hand — 20×20, 1.4 stroke, currentColor,
 * round joins, dots for anything that is a qubit.
 *
 *   1  A state vector in the Bloch sphere — one qubit, and what you can do to it.
 *   2  A CNOT across two rails — registers, and the first real algorithms.
 *   3  A stabilizer plaquette on a lattice — error correction and its overhead.
 *   4  A measured series with the fit running past the last point — the frontier.
 *
 * Shared by pages that label a level, e.g. /projects.
 */

/**
 * Level 1 — the ket |0⟩.
 *
 * A Bloch sphere was the obvious choice and the wrong one: at 17px a circle
 * with a vector through it reads as a "no entry" sign. The notation the level
 * actually teaches is three strokes, and stays legible at any size.
 */
export function KetIcon({ size = 18, ...rest }) {
  return (
    <svg width={size} height={size} {...iconBase} {...rest} aria-hidden="true">
      <line x1="4" y1="4.6" x2="4" y2="15.4" />
      <ellipse cx="9.6" cy="10" rx="2.7" ry="3.5" />
      <polyline points="14.2,5.6 17,10 14.2,14.4" />
    </svg>
  )
}

/** Level 2 — a CNOT: control, target, and the wire between them. */
export function CnotIcon({ size = 18, ...rest }) {
  return (
    <svg width={size} height={size} {...iconBase} {...rest} aria-hidden="true">
      <line x1="2.5" y1="6" x2="17.5" y2="6" opacity="0.5" />
      <line x1="2.5" y1="14" x2="17.5" y2="14" opacity="0.5" />
      <line x1="10" y1="6" x2="10" y2="16.7" />
      <circle cx="10" cy="6" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="10" cy="14" r="2.7" />
    </svg>
  )
}

/**
 * Level 3 — one stabilizer plaquette on a lattice of physical qubits.
 * The cell is a tint rather than an outline: a stroked rect landed exactly on
 * four of the dots and ate them.
 */
/** A chip: a die with a core and eight pads, the hardware track. */
export function ChipIcon({ size = 18, ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      <rect x="6" y="6" width="12" height="12" rx="2" />
      <rect x="10" y="10" width="4" height="4" rx="0.5" />
      <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
    </svg>
  )
}

export function PlaquetteIcon({ size = 18, ...rest }) {
  return (
    <svg width={size} height={size} {...iconBase} {...rest} aria-hidden="true">
      <rect
        x="4.5" y="4.5" width="5.5" height="5.5" rx="0.5"
        fill="currentColor" stroke="none" opacity="0.5"
      />
      {[4.5, 10, 15.5].map((x) =>
        [4.5, 10, 15.5].map((y) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.15" fill="currentColor" stroke="none" />
        ))
      )}
    </svg>
  )
}

/** Level 4 — measured points, and the curve continuing past the last one. */
export function FrontierIcon({ size = 18, ...rest }) {
  return (
    <svg width={size} height={size} {...iconBase} {...rest} aria-hidden="true">
      <polyline points="3,3 3,16.5 17,16.5" opacity="0.55" />
      <polyline points="5.5,13.5 9,10.5 12.5,8.2" />
      <path d="M12.5 8.2 L17 5" strokeDasharray="1.6 2" />
      <circle cx="5.5" cy="13.5" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="9" cy="10.5" r="1.15" fill="currentColor" stroke="none" />
      <circle cx="12.5" cy="8.2" r="1.15" fill="currentColor" stroke="none" />
    </svg>
  )
}
