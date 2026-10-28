/**
 * Shared state descriptions for the Telling States Apart chapter's figures
 * and its lab. A state is { theta, len }: a Bloch vector in the x-z plane at
 * polar angle theta (degrees, 0 is |0⟩, 90 is |+⟩) with length len (1 is
 * pure, 0 is I/2). The numerics live in lib/quantum/densityMatrix.js.
 */

import { rhoFromBloch } from '../../../lib/quantum/densityMatrix.js'

export const PRESETS = [
  { id: '0', label: '|0⟩', theta: 0, len: 1 },
  { id: '1', label: '|1⟩', theta: 180, len: 1 },
  { id: '+', label: '|+⟩', theta: 90, len: 1 },
  { id: '-', label: '|−⟩', theta: 270, len: 1 },
  { id: 'mid', label: 'I/2', theta: 0, len: 0 },
]

const rad = (d) => (d * Math.PI) / 180

export const blochOfState = ({ theta, len }) => ({
  x: len * Math.sin(rad(theta)),
  y: 0,
  z: len * Math.cos(rad(theta)),
})

export const rhoOfState = (s) => rhoFromBloch(blochOfState(s))

/** The unit axis at angle alpha (degrees) in the x-z plane. */
export const axisAt = (alpha) => ({ x: Math.sin(rad(alpha)), y: 0, z: Math.cos(rad(alpha)) })

/** The name of a state if it matches a preset, else its numbers. */
export function stateName(s) {
  const hit = PRESETS.find((p) => Math.abs(p.len - s.len) < 1e-9 && (s.len === 0 || p.theta === s.theta))
  return hit ? hit.label : `θ ${s.theta}°, length ${s.len.toFixed(2)}`
}
