import { simulate } from '../../../lib/quantum/simulator'

// The same small toy dataset the chapter's own QmlKernelGram and
// QmlAlignmentChart figures build on: two classes of eight points each,
// offset by roughly half a period so a single-frequency feature map can
// already separate them, with no adversarial structure on either side.
export function toyDataset() {
  const classA = [0.15, 0.30, 0.45, 0.60, 0.20, 0.50, 0.35, 0.55]
  const classB = [2.60, 2.75, 2.90, 3.05, 2.65, 2.95, 2.80, 3.00]
  return { xs: [...classA, ...classB], labels: [...classA.map(() => 1), ...classB.map(() => -1)] }
}

// Two qubits, a small encode-entangle-encode feature map.
function featureMapCircuit(x) {
  return {
    numQubits: 2,
    gates: [
      { id: 'g0', type: 'RY', targets: [0], params: [x], column: 0 },
      { id: 'g1', type: 'RY', targets: [1], params: [x], column: 0 },
      { id: 'g2', type: 'CZ', targets: [1], controls: [0], column: 1 },
      { id: 'g3', type: 'RY', targets: [0], params: [x], column: 2 },
      { id: 'g4', type: 'RY', targets: [1], params: [x], column: 2 },
    ],
  }
}

function featureState(x) {
  return simulate(featureMapCircuit(x)).statevector
}

// |<phi(x)|phi(x')>|^2 for the feature map above.
export function quantumKernel(x, xp) {
  const a = featureState(x)
  const b = featureState(xp)
  let re = 0
  let im = 0
  for (let i = 0; i < a.length; i += 1) {
    re += a[i].re * b[i].re + a[i].im * b[i].im
    im += a[i].re * b[i].im - a[i].im * b[i].re
  }
  return re * re + im * im
}

// An ordinary RBF kernel on the raw scalar input, for comparison.
export function classicalKernel(x, xp, gamma = 1) {
  return Math.exp(-gamma * (x - xp) ** 2)
}

export function gramMatrix(kernelFn, xs) {
  return xs.map((xi) => xs.map((xj) => kernelFn(xi, xj)))
}

// Mean kernel value within same-label pairs, and across different-label
// pairs (diagonal excluded). A kernel that separates the classes well
// scores high within and low between.
export function classSeparation(K, labels) {
  let withinSum = 0
  let withinCount = 0
  let betweenSum = 0
  let betweenCount = 0
  for (let i = 0; i < labels.length; i += 1) {
    for (let j = 0; j < labels.length; j += 1) {
      if (i === j) continue
      if (labels[i] === labels[j]) { withinSum += K[i][j]; withinCount += 1 } else { betweenSum += K[i][j]; betweenCount += 1 }
    }
  }
  return { within: withinSum / withinCount, between: betweenSum / betweenCount }
}

// Kernel-target alignment: how much a kernel's own geometry already agrees
// with the labels, before any training happens. 1 is perfect agreement.
export function kernelAlignment(K, labels) {
  const n = labels.length
  let num = 0
  let knorm = 0
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) {
      num += K[i][j] * labels[i] * labels[j]
      knorm += K[i][j] * K[i][j]
    }
  }
  return num / (Math.sqrt(knorm) * n)
}
