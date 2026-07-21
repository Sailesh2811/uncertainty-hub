import { iconBase } from '../lib/iconBase.js'

/**
 * LessonIcons — one mark per lesson subject, in the same hand as LevelIcons:
 * 20×20, 1.4 stroke, currentColor, round joins, filled dots for qubits.
 *
 * These are drawn from the subject, not chosen from a set — a lesson on the
 * QFT gets the roots of unity, a lesson on Grover gets an amplitude bar chart
 * with one bar amplified. Where several lessons genuinely share a subject they
 * share a mark, and the repetition is the point: Superdense Coding and
 * Teleportation both wear the entanglement mark because both spend a Bell pair,
 * and the three error-correction lessons all wear the plaquette.
 *
 * Sized small (13–14px) and set in --text-muted on the syllabus, so the column
 * of marks stays a texture you can scan rather than a row of badges.
 */

const Svg = ({ size, children, ...rest }) => (
  <svg width={size} height={size} {...iconBase} {...rest} aria-hidden="true">
    {children}
  </svg>
)

/** A gate sitting on a wire. */
export function GateIcon({ size = 14, ...rest }) {
  return (
    <Svg size={size} {...rest}>
      <line x1="2" y1="10" x2="6.4" y2="10" opacity="0.55" />
      <line x1="13.6" y1="10" x2="18" y2="10" opacity="0.55" />
      <rect x="6.4" y="6.4" width="7.2" height="7.2" rx="1" />
    </Svg>
  )
}

/** The measurement gate: dial and needle. */
export function MeasureIcon({ size = 14, ...rest }) {
  return (
    <Svg size={size} {...rest}>
      <path d="M5 14.5 A5 5 0 0 1 15 14.5" />
      <line x1="10" y1="14.5" x2="13.8" y2="9.2" />
      <line x1="3.5" y1="16.5" x2="16.5" y2="16.5" opacity="0.5" />
    </Svg>
  )
}

/**
 * One state becoming two branches. Drawn as a fork rather than as two
 * mirrored waves — mirrored waves close into a lens and read as an infinity
 * sign at 14px, which is the wrong idea entirely.
 */
export function InterferenceIcon({ size = 14, ...rest }) {
  return (
    <Svg size={size} {...rest}>
      <path d="M2.5 10 H8.6" />
      <path d="M8.6 10 Q13 10 16.5 5.6" />
      <path d="M8.6 10 Q13 10 16.5 14.4" />
      <circle cx="8.6" cy="10" r="1.4" fill="currentColor" stroke="none" />
    </Svg>
  )
}

/**
 * Two qubits you cannot describe separately, as interlocking rings. The
 * earlier dots-with-two-arcs version read as an eye.
 */
export function EntangleIcon({ size = 14, ...rest }) {
  return (
    <Svg size={size} {...rest}>
      <circle cx="7.4" cy="10" r="4.1" />
      <circle cx="12.6" cy="10" r="4.1" />
    </Svg>
  )
}

/** A register: several wires under one bracket. */
export function RegisterIcon({ size = 14, ...rest }) {
  return (
    <Svg size={size} {...rest}>
      <polyline points="6,4 4,4 4,16 6,16" />
      <line x1="7.5" y1="5.5" x2="17" y2="5.5" />
      <line x1="7.5" y1="10" x2="17" y2="10" />
      <line x1="7.5" y1="14.5" x2="17" y2="14.5" />
    </Svg>
  )
}

/** The black box you are allowed to query but not open. */
export function OracleIcon({ size = 14, ...rest }) {
  return (
    <Svg size={size} {...rest}>
      <line x1="2" y1="10" x2="6" y2="10" opacity="0.55" />
      <line x1="14" y1="10" x2="18" y2="10" opacity="0.55" />
      <rect x="6" y="5.5" width="8" height="9" rx="1" />
      <circle cx="10" cy="10" r="1.4" fill="currentColor" stroke="none" />
    </Svg>
  )
}

/** Amplitudes, with the marked one amplified. */
export function AmplitudeIcon({ size = 14, ...rest }) {
  return (
    <Svg size={size} {...rest}>
      <line x1="3" y1="16.5" x2="17" y2="16.5" opacity="0.5" />
      <line x1="5" y1="16.5" x2="5" y2="12.5" />
      <line x1="8.4" y1="16.5" x2="8.4" y2="12.5" />
      <line x1="11.8" y1="16.5" x2="11.8" y2="5" />
      <line x1="15.2" y1="16.5" x2="15.2" y2="12.5" />
    </Svg>
  )
}

/** The roots of unity the transform runs on. */
export function FourierIcon({ size = 14, ...rest }) {
  return (
    <Svg size={size} {...rest}>
      <circle cx="10" cy="10" r="6.5" opacity="0.55" />
      <circle cx="16.5" cy="10" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="10" cy="3.5" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="3.5" cy="10" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="10" cy="16.5" r="1.4" fill="currentColor" stroke="none" />
    </Svg>
  )
}

/** The angle you are trying to read off. */
export function PhaseIcon({ size = 14, ...rest }) {
  return (
    <Svg size={size} {...rest}>
      <circle cx="10" cy="10" r="6.5" opacity="0.55" />
      <line x1="10" y1="10" x2="14.6" y2="5.4" />
      <path d="M13.5 10 A3.5 3.5 0 0 0 12.5 7.5" />
      <circle cx="10" cy="10" r="1.1" fill="currentColor" stroke="none" />
    </Svg>
  )
}

/** A cost landscape and the minimum you are descending to. */
export function VariationalIcon({ size = 14, ...rest }) {
  return (
    <Svg size={size} {...rest}>
      <path d="M3.5 5 Q10 18.5 16.5 5" />
      <circle cx="10" cy="14.1" r="1.6" fill="currentColor" stroke="none" />
    </Svg>
  )
}

/** A molecule: the thing whose ground state you are after. */
export function MoleculeIcon({ size = 14, ...rest }) {
  return (
    <Svg size={size} {...rest}>
      <line x1="5.5" y1="13.5" x2="10" y2="6.5" />
      <line x1="10" y1="6.5" x2="14.5" y2="13.5" />
      <circle cx="10" cy="6.5" r="2" fill="currentColor" stroke="none" />
      <circle cx="5.5" cy="13.5" r="1.8" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="13.5" r="1.8" fill="currentColor" stroke="none" />
    </Svg>
  )
}

/** What the environment does to a clean signal. */
export function NoiseIcon({ size = 14, ...rest }) {
  return (
    <Svg size={size} {...rest}>
      <polyline points="2.5,10 5,6 7,13.5 9.5,7 12,13 14.5,7.5 17.5,10" />
    </Svg>
  )
}

/** A spin chain — the Hamiltonian you are evolving. */
export function SpinChainIcon({ size = 14, ...rest }) {
  return (
    <Svg size={size} {...rest}>
      <line x1="2.5" y1="10" x2="17.5" y2="10" opacity="0.5" />
      <line x1="4.8" y1="10" x2="4.8" y2="4.5" />
      <line x1="8.3" y1="10" x2="8.3" y2="15.5" />
      <line x1="11.7" y1="10" x2="11.7" y2="4.5" />
      <line x1="15.2" y1="10" x2="15.2" y2="15.5" />
    </Svg>
  )
}

/** Hops across a line of sites. */
export function WalkIcon({ size = 14, ...rest }) {
  return (
    <Svg size={size} {...rest}>
      <path d="M3.5 14 Q7 6.5 10.5 14" />
      <path d="M10.5 14 Q14 6.5 17.5 14" opacity="0.55" />
      <circle cx="3.5" cy="14" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="10.5" cy="14" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="17.5" cy="14" r="1.5" fill="currentColor" stroke="none" />
    </Svg>
  )
}

/**
 * A weighted layer: every input reaching every output. Converging both inputs
 * on a single node just drew a ">".
 */
export function NeuralIcon({ size = 14, ...rest }) {
  return (
    <Svg size={size} {...rest}>
      <line x1="5.2" y1="5.8" x2="14.8" y2="5.8" opacity="0.7" />
      <line x1="5.2" y1="5.8" x2="14.8" y2="14.2" opacity="0.7" />
      <line x1="5.2" y1="14.2" x2="14.8" y2="5.8" opacity="0.7" />
      <line x1="5.2" y1="14.2" x2="14.8" y2="14.2" opacity="0.7" />
      <circle cx="5.2" cy="5.8" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="5.2" cy="14.2" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="14.8" cy="5.8" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="14.8" cy="14.2" r="1.7" fill="currentColor" stroke="none" />
    </Svg>
  )
}

/** Two worldlines braiding — the gate is the crossing. */
export function BraidIcon({ size = 14, ...rest }) {
  return (
    <Svg size={size} {...rest}>
      <path d="M5 3.5 C5 8, 15 12, 15 16.5" />
      <path d="M15 3.5 C15 6.5, 12.4 8.4, 11 9.2" />
      <path d="M9 10.8 C7.6 11.6, 5 13.5, 5 16.5" />
    </Svg>
  )
}

/** Two nodes and the repeater that keeps the link alive between them. */
export function NetworkIcon({ size = 14, ...rest }) {
  return (
    <Svg size={size} {...rest}>
      <path d="M5 10 H7.8" strokeDasharray="1.6 1.8" />
      <path d="M12.2 10 H15" strokeDasharray="1.6 1.8" />
      <rect x="7.8" y="7.4" width="4.4" height="5.2" rx="1" />
      <circle cx="3.6" cy="10" r="1.8" fill="currentColor" stroke="none" />
      <circle cx="16.4" cy="10" r="1.8" fill="currentColor" stroke="none" />
    </Svg>
  )
}
