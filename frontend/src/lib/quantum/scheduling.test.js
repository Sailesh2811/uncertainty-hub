import { describe, expect, it } from 'vitest'
import {
  analyse, objectiveValue, scheduleLabel, criticalLambda, buildTable, buildQubo, quboToIsing,
  isingEnergy, qaoaProbs, summarise, baselines, lptSchedule, optimise, lambdaSweep, gammaWindow,
  circuitCost, noisyProbs, sampleShots,
} from './scheduling.js'

// The physics of the scheduling project (QAOALogisticsLab and the code track
// in backend/content/projects/qaoa-logistics-scheduling.json). Reference values
// marked "Qiskit" came from Statevector runs of the circuits the code track
// builds: rz(2γh), rzz(2γJ), rx(2β) or XXPlusYYGate(2β).

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const JOBS = [3, 2, 4]
// Job j on machine m is bit 2j + m. Build a basis index from a schedule string.
const stateOf = (labels) => [...labels].reduce((x, c, j) => x | (c === 'A' || c === '×' ? 1 << (2 * j) : 0) | (c === 'B' || c === '×' ? 1 << (2 * j + 1) : 0), 0)

describe('encoding', () => {
  it('reads loads, penalty and legality off the bits', () => {
    expect(analyse(JOBS, stateOf('AAB'))).toEqual({ loads: [5, 4], penalty: 0, feasible: true, makespan: 5 })
    expect(analyse(JOBS, stateOf('×·B')).penalty).toBe(2)
    expect(scheduleLabel(JOBS, stateOf('×·B')).join('')).toBe('×·B')
    expect(objectiveValue('imbalance', [5, 4])).toBe(1)
    expect(objectiveValue('squares', [5, 4])).toBe(41)
  })

  it('finds the two optimal schedules of makespan 5 among 8 legal ones', () => {
    const t = buildTable(JOBS, 'imbalance', 1)
    expect(t.optMakespan).toBe(5)
    expect(t.optCount).toBe(2)
    expect(t.makespans).toEqual([5, 6, 7, 9])
    expect([...t.feasible].reduce((s, v) => s + v, 0)).toBe(8)
    expect(t.isOpt[stateOf('AAB')] && t.isOpt[stateOf('BBA')]).toBeTruthy()
  })

  it('needs λ above 1/3 for the imbalance and above 28 for the sum of squares', () => {
    const im = criticalLambda(JOBS, 'imbalance')
    expect(im.lambda).toBeCloseTo(1 / 3, 12)
    expect(im.witness).toBe(0) // the empty schedule: objective 0, three jobs missing
    const sq = criticalLambda(JOBS, 'squares')
    expect(sq.lambda).toBe(28)
    expect(scheduleLabel(JOBS, sq.witness).join('')).toBe('BA·') // drop the longest job: 13 + λ against 41
    expect(buildTable(JOBS, 'imbalance', 0.3).groundLegal).toBe(false)
    expect(buildTable(JOBS, 'imbalance', 0.5).groundLegal).toBe(true)
    expect(buildTable(JOBS, 'squares', 27).groundLegal).toBe(false)
    expect(buildTable(JOBS, 'squares', 29).groundLegal).toBe(true)
    // The old default, λ = 6 with the sum of squares: the minimum is illegal.
    const old = buildTable(JOBS, 'squares', 6)
    expect(old.groundLegal).toBe(false)
    expect(old.cost[old.ground]).toBe(16)
  })

  it('has a uniform mean of Σp²/2 + Jλ/2 (imbalance) and (Σp² + W²)/2 + Jλ/2 (squares)', () => {
    expect(buildTable(JOBS, 'imbalance', 30).uniformCost).toBeCloseTo(29 / 2 + 45, 10)
    expect(buildTable(JOBS, 'squares', 30).uniformCost).toBeCloseTo((29 + 81) / 2 + 45, 10)
  })
})

describe('QUBO and Ising', () => {
  for (const objective of ['imbalance', 'squares']) {
    for (const lambda of [0, 1, 6, 30]) {
      it(`reproduce f on every state (${objective}, λ = ${lambda})`, () => {
        const t = buildTable(JOBS, objective, lambda)
        const qubo = buildQubo(JOBS, objective, lambda)
        const ising = quboToIsing(qubo)
        for (let x = 0; x < t.dim; x++) {
          let q = qubo.constant
          for (let v = 0; v < t.n; v++) if ((x >> v) & 1) q += qubo.linear[v]
          for (const [key, b] of qubo.quad) {
            const [u, v] = key.split('-').map(Number)
            if (((x >> u) & 1) && ((x >> v) & 1)) q += b
          }
          expect(q).toBeCloseTo(t.cost[x], 9)
          expect(isingEnergy(ising, x)).toBeCloseTo(t.cost[x], 9)
        }
      })
    }
  }

  it('has no single-Z fields for the imbalance, so its offset is the uniform mean', () => {
    // Flipping every bit swaps A and B: Δ -> -Δ and (s - 1)² -> (1 - s)². f is
    // even under the flip, so no odd (single-Z) term survives.
    const ising = quboToIsing(buildQubo(JOBS, 'imbalance', 30))
    expect([...ising.h].every((v) => Math.abs(v) < 1e-12)).toBe(true)
    expect(ising.offset).toBeCloseTo(buildTable(JOBS, 'imbalance', 30).uniformCost, 10)
    expect(ising.couplings).toHaveLength(15)
    const coupling = (u, v) => ising.couplings.find((c) => c.u === u && c.v === v).J
    expect(coupling(0, 1)).toBe((30 - 9) / 2) // same job: (λ - p²)/2
    expect(coupling(0, 2)).toBe(3) // jobs 0 and 1 on A: p p'/2
    expect(coupling(0, 3)).toBe(-3) // job 0 on A, job 1 on B
  })

  it('gets single-Z fields from the quadratic terms too (the classic slip)', () => {
    // Keep only -a/2 and the cost layer is wrong: the old code track did this.
    const qubo = buildQubo(JOBS, 'squares', 6)
    const ising = quboToIsing(qubo)
    expect(ising.h[0]).toBeCloseTo(-qubo.linear[0] / 2 - (12 + 12 + 24) / 4, 10) // 2λ, 2·3·2, 2·3·4
    expect(ising.h[0]).not.toBeCloseTo(-qubo.linear[0] / 2, 3)
  })
})

describe('simulation', () => {
  it('matches Qiskit for the X mixer', () => {
    const t = buildTable(JOBS, 'imbalance', 30)
    const s = summarise(t, qaoaProbs(t, [0.04], [1.1], 'x'))
    expect(s.cost).toBeCloseTo(19.189933, 5)
    expect(s.legal).toBeCloseTo(0.682245, 5)
    expect(s.opt).toBeCloseTo(0.310399, 5)
    const sq = buildTable(JOBS, 'squares', 30)
    expect(summarise(sq, qaoaProbs(sq, [0.02], [2.7])).cost).toBeCloseTo(59.115552, 5)
    const t1 = buildTable(JOBS, 'imbalance', 1)
    const s2 = summarise(t1, qaoaProbs(t1, [0.03, 0.09], [1.27, 1.47]))
    expect(s2.cost).toBeCloseTo(4.097961, 5)
    expect(s2.opt).toBeCloseTo(0.074117, 5)
  })

  it('matches Qiskit for the XY mixer, and never leaves the legal schedules', () => {
    const t = buildTable(JOBS, 'imbalance', 0)
    const s = summarise(t, qaoaProbs(t, [0.44], [0.64], 'xy'))
    expect(s.cost).toBeCloseTo(2.525852, 5)
    expect(s.legal).toBeCloseTo(1, 12)
    expect(s.opt).toBeCloseTo(0.920868, 5)
    const s2 = summarise(t, qaoaProbs(t, [0.3, 0.7], [2.0, 2.7], 'xy'))
    expect(s2.cost).toBeCloseTo(29.60424, 4)
    const rng = mulberry32(5)
    for (let k = 0; k < 5; k++) {
      const big = buildTable(JOBS, 'imbalance', 7)
      expect(summarise(big, qaoaProbs(big, [rng() * 3, rng()], [rng() * 3, rng() * 3], 'xy')).legal).toBeCloseTo(1, 12)
    }
  })

  it('starts uniform (X) or uniform over legal schedules (XY)', () => {
    const t = buildTable(JOBS, 'imbalance', 3)
    expect(summarise(t, qaoaProbs(t, [], [], 'x')).cost).toBeCloseTo(t.uniformCost, 10)
    const xy = qaoaProbs(t, [], [], 'xy')
    for (let x = 0; x < t.dim; x++) expect(xy[x]).toBeCloseTo(t.feasible[x] ? 1 / 8 : 0, 12)
  })

  it('XY on 2J qubits is the X mixer on one qubit per job', () => {
    // Job j on B is y_j = 1. Same angles, same probabilities over schedules.
    const jobs = [3, 2, 4, 5]
    const t = buildTable(jobs, 'imbalance', 0)
    const J = jobs.length
    const dim = 1 << J
    const cost = Array.from({ length: dim }, (_, y) => {
      const d = jobs.reduce((s, p, j) => s + ((y >> j) & 1 ? -p : p), 0)
      return d * d
    })
    const g = [0.11, 0.37]; const b = [0.9, 0.42]
    let re = new Float64Array(dim).fill(1 / Math.sqrt(dim)); let im = new Float64Array(dim)
    for (let l = 0; l < g.length; l++) {
      for (let y = 0; y < dim; y++) {
        const c = Math.cos(-g[l] * cost[y]); const s = Math.sin(-g[l] * cost[y]); const r = re[y]
        re[y] = r * c - im[y] * s; im[y] = r * s + im[y] * c
      }
      for (let q = 0; q < J; q++) {
        const nr = re.slice(); const ni = im.slice()
        for (let y = 0; y < dim; y++) {
          const z = y ^ (1 << q)
          nr[y] = Math.cos(b[l]) * re[y] + Math.sin(b[l]) * im[z]
          ni[y] = Math.cos(b[l]) * im[y] - Math.sin(b[l]) * re[z]
        }
        re = nr; im = ni
      }
    }
    const big = qaoaProbs(t, g, b, 'xy')
    for (let y = 0; y < dim; y++) {
      const x = Array.from({ length: J }, (_, j) => 1 << (2 * j + ((y >> j) & 1))).reduce((s, v) => s | v, 0)
      expect(big[x]).toBeCloseTo(re[y] * re[y] + im[y] * im[y], 12)
    }
  })

  it('repeats every π/4 in γ on the legal schedules, and the two objectives differ by γ -> 2γ there', () => {
    const t = buildTable(JOBS, 'imbalance', 0)
    expect(gammaWindow(t, 'xy')).toBeCloseTo(Math.PI / 4, 12)
    const a = summarise(t, qaoaProbs(t, [0.44], [0.64], 'xy')).opt
    expect(summarise(t, qaoaProbs(t, [0.44 + Math.PI / 4], [0.64], 'xy')).opt).toBeCloseTo(a, 10)
    // L_A² + L_B² = (W² + Δ²)/2 on a legal schedule: squares at 2γ is imbalance at γ.
    const sq = buildTable(JOBS, 'squares', 0)
    expect(summarise(sq, qaoaProbs(sq, [0.88], [0.64], 'xy')).opt).toBeCloseTo(a, 10)
    expect(summarise(sq, qaoaProbs(sq, [0.22], [0.64], 'xy')).opt).toBeCloseTo(0.329147, 5) // Qiskit
  })
})

describe('optimiser and the penalty sweep', () => {
  it('gets about 0.33 with the penalty at p = 1, and over 0.9 with the XY mixer', () => {
    const rng = mulberry32(1)
    const x = optimise(buildTable(JOBS, 'imbalance', 30), 3, 'x', { rng })
    expect(x[0].opt).toBeGreaterThan(0.32)
    expect(x[0].opt).toBeLessThan(0.34)
    expect(x[0].cost).toBeLessThan(19.19) // below the Qiskit spot check above
    expect(x[2].cost).toBeLessThan(x[0].cost)
    const xy = optimise(buildTable(JOBS, 'imbalance', 0), 2, 'xy', { rng })
    expect(xy[0].legal).toBeCloseTo(1, 12)
    expect(xy[0].opt).toBeGreaterThan(0.9)
    expect(xy[0].cost).toBeLessThan(2.5258) // at least the Qiskit spot check
    expect(xy[1].cost).toBeLessThanOrEqual(xy[0].cost + 1e-9)
  })

  it('makes legality rise with λ while success peaks and falls back toward a random legal guess', () => {
    const lams = [0, 1, 4, 8, 16, 30, 60, 120]
    const rows = lambdaSweep(JOBS, 'imbalance', lams)
    for (let k = 1; k < rows.length; k++) expect(rows[k].legal).toBeGreaterThan(rows[k - 1].legal - 1e-6)
    const best = rows.reduce((a, b) => (b.opt > a.opt ? b : a))
    expect(best.lambda).toBe(30)
    expect(rows[rows.length - 1].opt).toBeLessThan(best.opt - 0.03)
    expect(rows[rows.length - 1].legal).toBeGreaterThan(0.95)
    expect(rows[rows.length - 1].opt).toBeLessThan(baselines(buildTable(JOBS, 'imbalance', 0)).randomLegalOpt + 0.05)
    expect(rows[0].groundLegal).toBe(false)
    expect(rows[1].groundLegal).toBe(true)
    // λ = 1 is above λ*, yet the tuned circuit is legal less often than random bits.
    expect(rows[1].legal).toBeLessThan(1 / 8)
  })

  it('reports the guessing baselines', () => {
    const b = baselines(buildTable(JOBS, 'imbalance', 1))
    expect(b.randomBitsLegal).toBe(1 / 8)
    expect(b.randomBitsOpt).toBe(2 / 64)
    expect(b.randomLegalOpt).toBe(2 / 8)
  })

  it('runs longest-job-first greedy', () => {
    expect(lptSchedule(JOBS).makespan).toBe(5)
    expect(scheduleLabel(JOBS, lptSchedule(JOBS).x).join('')).toBe('BBA')
    // LPT is not always optimal: [3, 3, 2, 2, 2] gives 7, the optimum is 6.
    expect(lptSchedule([3, 3, 2, 2, 2]).makespan).toBe(7)
  })
})

describe('hardware', () => {
  it('counts CNOTs as Qiskit does where every pair can interact', () => {
    // Qiskit transpile, optimisation level 1: 30, 39, 18, 21.
    expect(circuitCost(JOBS, 'imbalance', 30, 'x', 1, 'all').cx).toBe(30)
    expect(circuitCost(JOBS, 'imbalance', 30, 'xy', 1, 'all').cx).toBe(39)
    expect(circuitCost(JOBS, 'squares', 30, 'x', 1, 'all').cx).toBe(18)
    expect(circuitCost(JOBS, 'squares', 30, 'xy', 1, 'all').cx).toBe(21)
  })

  it('uses a swap network on a line when most pairs interact, and beats Qiskit there', () => {
    const c = circuitCost(JOBS, 'imbalance', 30, 'x', 1, 'line')
    expect(c.zz).toBe(15)
    expect(c.method).toBe('swap network')
    expect(c.cx).toBe(45) // Qiskit: 63 at level 1, 51 at level 3
    expect(circuitCost(JOBS, 'imbalance', 30, 'x', 2, 'line').cx).toBe(90)
    expect(circuitCost(JOBS, 'imbalance', 0, 'xy', 1, 'line').cx).toBe(54) // Qiskit: 84 and 75
    // Sparse couplings: the router, with a layout search, wins.
    const sq = circuitCost(JOBS, 'squares', 30, 'x', 1, 'line')
    expect(sq.method).toBe('router')
    expect(sq.cx).toBe(33) // Qiskit: 33 at level 1, 31 at level 3
  })

  it('mixes in noise exactly', () => {
    const t = buildTable(JOBS, 'imbalance', 30)
    const probs = qaoaProbs(t, [0.04], [1.1])
    const same = noisyProbs(probs, 1, 0)
    expect([...same]).toEqual([...probs])
    const flat = noisyProbs(probs, 0, 0)
    for (const v of flat) expect(v).toBeCloseTo(1 / 64, 12)
    const F = 0.6
    const ideal = summarise(t, probs)
    expect(summarise(t, noisyProbs(probs, F, 0)).legal).toBeCloseTo(F * ideal.legal + (1 - F) / 8, 12)
    const r = 0.03
    const withReadout = noisyProbs(probs, F, r)
    expect(withReadout.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 12)
    // A legal state stays legal only if none of its 6 bits flips, or both bits of a job do.
    expect(summarise(t, withReadout).legal).toBeLessThan(summarise(t, noisyProbs(probs, F, 0)).legal)
  })

  it('samples shots within the error bar', () => {
    const t = buildTable(JOBS, 'imbalance', 30)
    const probs = qaoaProbs(t, [0.04], [1.1])
    const s = sampleShots(t, probs, 20000, mulberry32(9))
    expect(s.legal + s.illegal).toBe(20000)
    expect(Math.abs(s.optRate - 0.310399)).toBeLessThan(4 * s.optStderr)
    expect(Math.abs(s.legalRate - 0.682245)).toBeLessThan(0.02)
    expect(t.isOpt[s.bestX]).toBe(1)
    expect([...s.byMakespan.values()].reduce((a, b) => a + b, 0)).toBe(s.legal)
  })
})
