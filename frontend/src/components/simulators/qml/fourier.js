import { simulate } from '../../../lib/quantum/simulator'

// A single qubit, `layers` repeats of: encode x, then two trainable
// rotations. This is the same construction the chapter's own
// QmlReuploadSpectrum figure measures (figures/qmlSurvey.js), rebuilt here
// against the lab's own local statevector engine rather than imported
// across features, the same separation VQASimulator's own vqa/ folder
// keeps from the VQA chapter's figures.
export function reuploadCircuit(x, weights, layers) {
  const gates = []
  let p = 0
  let column = 0
  for (let l = 0; l < layers; l += 1) {
    gates.push({ id: `e${l}`, type: 'RY', targets: [0], params: [x], column: column++ })
    gates.push({ id: `w${l}a`, type: 'RZ', targets: [0], params: [weights[p++]], column: column++ })
    gates.push({ id: `w${l}b`, type: 'RY', targets: [0], params: [weights[p++]], column: column++ })
  }
  return { numQubits: 1, gates }
}

// <Z> of the re-upload circuit, as a function of the encoded input x.
export function reuploadExpZ(x, weights, layers) {
  return simulate(reuploadCircuit(x, weights, layers), { lean: true }).reducedStates[0].z
}

// How many trainable angles a `layers`-deep re-upload circuit has: two per
// layer, one RZ and one RY sitting between consecutive encodings.
export function paramCount(layers) {
  return 2 * layers
}

export function randomWeights(layers, rng = Math.random) {
  return Array.from({ length: paramCount(layers) }, () => rng() * 2 * Math.PI - Math.PI)
}

// The magnitude of each integer Fourier coefficient of reuploadExpZ, over
// one period of x. A single RY(x) encoding contributes frequencies -1, 0,
// +1 to the output; `layers` repeats of it bound every accessible
// frequency at `layers`, so every bar past that index measures at the
// engine's own floating-point noise floor, not approximately zero.
export function fourierMagnitudes(weights, layers, maxFreq, samples = 64) {
  const values = Array.from(
    { length: samples },
    (_, k) => reuploadExpZ((2 * Math.PI * k) / samples, weights, layers),
  )
  const mags = []
  for (let m = 0; m <= maxFreq; m += 1) {
    let re = 0
    let im = 0
    for (let k = 0; k < samples; k += 1) {
      const angle = (2 * Math.PI * m * k) / samples
      re += values[k] * Math.cos(angle)
      im += values[k] * Math.sin(angle)
    }
    mags.push({ freq: m, mag: Math.hypot(re, im) / samples })
  }
  return mags
}
