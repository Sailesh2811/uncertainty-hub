import { reuploadExpZ } from './fourier'

// A minimal variational quantum classifier: the re-upload circuit's <Z>(x)
// output, in [-1, 1], stands in directly for a soft label. Loss is
// ordinary mean squared error against the true +-1 labels, the same loss
// a classical regressor would use for a two-class target coded this way.
export function classifierLoss(weights, layers, xs, labels) {
  let total = 0
  for (let i = 0; i < xs.length; i += 1) {
    const pred = reuploadExpZ(xs[i], weights, layers)
    total += (pred - labels[i]) ** 2
  }
  return total / xs.length
}

export function classifierAccuracy(weights, layers, xs, labels) {
  let correct = 0
  for (let i = 0; i < xs.length; i += 1) {
    const pred = reuploadExpZ(xs[i], weights, layers)
    if (Math.sign(pred || 1) === Math.sign(labels[i])) correct += 1
  }
  return correct / xs.length
}

// One parameter-shift-style gradient descent step, evaluated by finite
// difference exactly the way VQASimulator's own optimizer does: cheap here
// too, since every evaluation is a one-qubit local simulation over a
// 16-point dataset.
export function trainingStep(weights, layers, xs, labels, learningRate) {
  const h = Math.PI / 100
  const baseLoss = classifierLoss(weights, layers, xs, labels)
  const gradients = weights.map((_, i) => {
    const shifted = [...weights]
    shifted[i] += h
    const shiftedLoss = classifierLoss(shifted, layers, xs, labels)
    return (shiftedLoss - baseLoss) / h
  })
  const newWeights = weights.map((w, i) => w - learningRate * gradients[i])
  return { newWeights, loss: baseLoss, accuracy: classifierAccuracy(weights, layers, xs, labels) }
}
