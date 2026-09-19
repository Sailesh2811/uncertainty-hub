/**
 * Hardware Weather — turn a device's calibration into a noise model the
 * simulator can run, and pick which physical qubits a lab's logical ones map to.
 *
 * The simulator's noise model is per-gate and per-readout. A calibration gives
 * exactly those numbers, per qubit and per coupler, so the mapping is direct:
 * no fitting, no fudge. What is *not* modelled is idle decoherence (T1/T2
 * between gates) — a lesson circuit is a handful of gates deep, far shorter
 * than any T1 here, so gate and readout error dominate. T1/T2 are carried
 * through for display.
 */
import axios from 'axios'

let cached = null

/** All devices with today's calibration. Cached for the page's lifetime. */
export async function fetchDevices() {
  if (cached) return cached
  const { data } = await axios.get('/api/devices')
  cached = data
  return data
}

const key = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`)

/**
 * The n physical qubits a lab should use: a connected chain along the lowest-
 * error couplers. Greedy — start from the best coupler and grow from either
 * end by the cheapest available neighbour.
 * ponytail: greedy chain, not an optimal embedding. A lesson wants 1–3 qubits;
 * swap for a real mapper if a lab ever needs a ring or a grid.
 */
export function bestChain(device, n) {
  if (n <= 1) {
    const best = device.qubit_props
      .map((q, i) => ({ i, e: (q.readout_error ?? 0.05) + (q.sx_error ?? 0.001) }))
      .sort((a, b) => a.e - b.e)[0]
    return [best?.i ?? 0]
  }
  const couplers = [...device.couplers].filter(c => c.error != null).sort((a, b) => a.error - b.error)
  if (!couplers.length) return Array.from({ length: n }, (_, i) => i)
  const chain = [...couplers[0].pair]
  const used = new Set(chain)
  while (chain.length < n) {
    let pick = null
    for (const end of [chain[0], chain[chain.length - 1]]) {
      const c = couplers.find(x => x.pair.includes(end) && !x.pair.every(p => used.has(p)))
      if (c && (!pick || c.error < pick.c.error)) pick = { c, end }
    }
    if (!pick) break
    const next = pick.c.pair.find(p => !used.has(p))
    used.add(next)
    if (pick.end === chain[0]) chain.unshift(next)
    else chain.push(next)
  }
  return chain
}

/**
 * A simulator noise object for running an n-qubit circuit on `device`.
 * `layout[i]` is the physical qubit behind logical qubit i.
 */
export function noiseFromDevice(device, n, layout = bestChain(device, n)) {
  const perQubit = {}
  layout.forEach((phys, logical) => {
    const q = device.qubit_props[phys] || {}
    perQubit[logical] = {
      phys,
      p1: q.sx_error ?? 0.0005,
      readout: q.readout_error ?? 0.02,
      t1_us: q.t1_us,
      t2_us: q.t2_us,
    }
  })
  const perPair = {}
  for (let i = 0; i < layout.length; i++) {
    for (let j = i + 1; j < layout.length; j++) {
      const c = device.couplers.find(x => key(...x.pair) === key(layout[i], layout[j]))
      // Two logical qubits with no coupler between them would need a SWAP on
      // hardware; charge them the worst coupler in the chain plus one more hop.
      perPair[key(i, j)] = c?.error ?? Math.max(...Object.values(perPair), 0.01) * 2
    }
  }
  const mean = xs => xs.reduce((s, x) => s + x, 0) / Math.max(xs.length, 1)
  return {
    channel: 'depolarizing',
    // Scalar means keep `isNoisy` and every existing caption working.
    p1: mean(Object.values(perQubit).map(q => q.p1)),
    p2: mean(Object.values(perPair)),
    readout: mean(Object.values(perQubit).map(q => q.readout)),
    perQubit,
    perPair,
    device: device.name,
    calibrationAt: device.calibration_at,
  }
}

export const pairKey = key
