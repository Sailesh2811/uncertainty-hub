/**
 * Shared pieces for the Quantum Kernels and the QSVM figures (Kq...) and the
 * QuantumKernelLab: dataset and kernel choices, a grid over the input square
 * [0, 2π]², and number formatting.
 */
import { TAU } from '../../../lib/ml/quantumKernels.js'

export const DATASET_OPTIONS = [
  { value: 'adhoc', label: 'Ad hoc' },
  { value: 'rings', label: 'Rings' },
  { value: 'blobs', label: 'Blobs' },
]

export const KERNEL_OPTIONS = [
  { value: 'quantum', label: 'Quantum ZZ' },
  { value: 'rbf', label: 'Classical RBF' },
]

/** Cell centres of a g × g grid over [0, 2π]². */
export function gridPoints(g) {
  const pts = []
  for (let i = 0; i < g; i++) for (let j = 0; j < g; j++) pts.push({ i, j, x: [((j + 0.5) * TAU) / g, ((g - i - 0.5) * TAU) / g] })
  return pts
}

export const pct = (v) => (v == null ? '·' : `${Math.round(v * 100)}%`)
export const f3 = (v) => `${v < -5e-4 ? '−' : ''}${Math.abs(v).toFixed(3)}`
export const f2 = (v) => `${v < -5e-3 ? '−' : ''}${Math.abs(v).toFixed(2)}`
export const thousands = (v) => (Number.isFinite(v) ? Math.round(v).toLocaleString('en-US') : '·')
