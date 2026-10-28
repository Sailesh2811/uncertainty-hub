/**
 * Shared labels for the Quantum Channels chapter's figures and its lab. The
 * numerics live in lib/quantum/densityMatrix.js; this file only names things.
 */

export const QC_CHANNELS = [
  { id: 'bit_flip', label: 'Bit flip' },
  { id: 'phase_flip', label: 'Phase flip' },
  { id: 'depolarizing', label: 'Depolarizing' },
  { id: 'amp_damping', label: 'Amplitude damping' },
]

export const channelLabel = (id) => QC_CHANNELS.find((c) => c.id === id)?.label ?? id

/** '|+i>' to '|+i⟩', with a real minus sign. */
export const prettyKet = (k) => k.replace('>', '⟩').replace('-', '−')

/** A signed number with the minus sign U+2212. */
export const fmt = (v, d = 2) => `${v < -0.5 * 10 ** -d ? '−' : ''}${Math.abs(v).toFixed(d)}`

export const fmtVec = (r, d = 2) => `(${fmt(r.x, d)}, ${fmt(r.y, d)}, ${fmt(r.z, d)})`
