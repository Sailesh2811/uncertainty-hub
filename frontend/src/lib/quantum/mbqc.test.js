import { describe, it, expect } from 'vitest'
import {
  deg, GATES, rz, product, apply2, ketFromBloch, KET, blochOfKet, fidelity,
  linearEdges, gridEdges, ringEdges, starEdges, neighbours, graphState, expectPauli, stabilizerOf,
  outcomeProbability, measureAngle, oneBit, stepGate, wireUnitary, runWire, allPatterns,
  worstFidelity, meanFidelity, runBond, concurrence, carve, carveMany, fmtDeg,
} from './mbqc.js'
import { seededRng } from './densityMatrix.js'

const close = (a, b, tol = 1e-9) => expect(Math.abs(a - b)).toBeLessThan(tol)

describe('graph states', () => {
  it('a graph state does not depend on the order of its CZs', () => {
    const edges = gridEdges(2, 3)
    expect(edges).toHaveLength(7)
    const a = graphState(6, edges)
    const b = graphState(6, edges, {}, [6, 2, 4, 0, 5, 1, 3])
    close(fidelity(a.amp, b.amp), 1)
  })

  it('the two-qubit cluster is (|00⟩ + |01⟩ + |10⟩ − |11⟩)/2', () => {
    const g = graphState(2, [[0, 1]])
    expect(g.amp.map((c) => c[0])).toEqual([0.5, 0.5, 0.5, -0.5].map((x) => expect.closeTo(x, 12)))
  })

  it('counts edges of the standard shapes', () => {
    expect(linearEdges(5)).toHaveLength(4)
    expect(ringEdges(5)).toHaveLength(5)
    expect(starEdges(5)).toHaveLength(4)
    expect(gridEdges(3, 3)).toHaveLength(12)
  })
})

describe('stabilizers', () => {
  it('every K_a = X_a Π Z_b has expectation 1, while X_a alone has 0', () => {
    for (const [n, edges] of [[4, linearEdges(4)], [6, gridEdges(2, 3)], [5, ringEdges(5)], [5, starEdges(5)]]) {
      const g = graphState(n, edges)
      for (let a = 0; a < n; a += 1) {
        close(expectPauli(g, stabilizerOf(edges, a)), 1)
        close(expectPauli(g, { [a]: 'X' }), 0)
      }
    }
  })

  it('the 2×3 grid: vertex 2 has neighbours 1, 3, 5', () => {
    expect(neighbours(gridEdges(2, 3), 1)).toEqual([0, 2, 4])
  })
})

describe('one-bit teleportation', () => {
  it('leaves X^m H Rz(θ)|ψ⟩ with probability ½ for each outcome', () => {
    const rng = seededRng(3)
    for (let i = 0; i < 40; i += 1) {
      const psi = ketFromBloch(Math.PI * rng(), 2 * Math.PI * rng())
      const theta = 2 * Math.PI * rng() - Math.PI
      for (const m of [0, 1]) {
        const r = oneBit(psi, theta, m)
        close(r.prob, 0.5)
        close(fidelity(r.out, r.predicted), 1)
      }
    }
  })

  it('the worked example: |+⟩ at 90° gives |−i⟩ for m = 0 and |+i⟩ for m = 1', () => {
    close(blochOfKet(oneBit(KET.plus, deg(90), 0).out).y, -1)
    close(blochOfKet(oneBit(KET.plus, deg(90), 1).out).y, 1)
  })

  it('Rz is diag(1, e^{iθ}), equal to the symmetric form up to phase', () => {
    const sym = [[[Math.cos(-0.35), Math.sin(-0.35)], [0, 0]], [[0, 0], [Math.cos(0.35), Math.sin(0.35)]]]
    const v = ketFromBloch(1.1, 0.4)
    close(fidelity(apply2(rz(0.7), v), apply2(sym, v)), 1)
  })

  it('every outcome of a cluster qubit is ½, at any angle', () => {
    const g = graphState(4, linearEdges(4))
    for (const t of [0, 0.3, 1.7, -2.2]) close(outcomeProbability(g, 1, t, 0), 0.5)
    close(measureAngle(g, 0, 0, 1).prob, 0.5)
  })
})

describe('byproducts', () => {
  it('H Rz(θ) X = Z H Rz(−θ) up to a global phase', () => {
    const v = ketFromBloch(0.8, 1.3)
    const t = 0.9
    const lhs = apply2(product(GATES.H, rz(t), GATES.X), v)
    const rhs = apply2(product(GATES.Z, GATES.H, rz(-t)), v)
    close(fidelity(lhs, rhs), 1)
    close(fidelity(apply2(stepGate(0, 1), KET.plus), KET.one), 1)
  })

  it('part 04 worked example: |0⟩, angles 0° and 90°, first outcome 1', () => {
    const angles = [0, deg(90)]
    const on = runWire({ input: KET.zero, angles, pick: [1, 0] })
    expect(fmtDeg(on.steps[1].used)).toBe('−90°')
    close(on.fidelity, 1)
    close(runWire({ input: KET.zero, angles, pick: [1, 0], adapt: false }).fidelity, 0)
    close(blochOfKet(on.target).y, -1)
  })
})

describe('a wire', () => {
  it('five qubits with α, β, γ, 0 apply Rz(γ) Rx(β) Rz(α)', () => {
    const rng = seededRng(5)
    for (let i = 0; i < 10; i += 1) {
      const [a, b, c] = [rng(), rng(), rng()].map((x) => 6 * x - 3)
      const rx = product(GATES.H, rz(b), GATES.H)
      const want = product(rz(c), rx, rz(a))
      const v = ketFromBloch(1.3, 0.2)
      close(fidelity(apply2(wireUnitary([a, b, c, 0]), v), apply2(want, v)), 1)
    }
  })

  it('every outcome pattern gives fidelity 1 with adaptation', () => {
    const rng = seededRng(11)
    for (let i = 0; i < 6; i += 1) {
      const angles = [rng(), rng(), rng(), rng()].map((x) => 6 * x - 3)
      const input = ketFromBloch(3 * rng(), 6 * rng())
      close(worstFidelity({ input, angles }), 1)
    }
  })

  it('the Hadamard worked example: 90°, 90°, 90°, 0° on |+⟩ gives |0⟩', () => {
    const angles = [90, 90, 90, 0].map(deg)
    expect(allPatterns(4)).toHaveLength(16)
    close(blochOfKet(apply2(wireUnitary(angles), KET.plus)).z, 1)
    close(blochOfKet(apply2(wireUnitary(angles), KET.zero)).x, 1)
    close(worstFidelity({ input: KET.plus, angles }), 1)
    close(meanFidelity({ input: KET.plus, angles, adapt: false }), 0.5)
    close(worstFidelity({ input: KET.plus, angles, adapt: false }), 0)
    const r = runWire({ input: KET.plus, angles, pick: [0, 1, 0, 0] })
    expect(r.steps.map((s) => fmtDeg(s.used))).toEqual(['90°', '90°', '−90°', '0°'])
    expect(r.byproduct).toEqual({ x: 1, z: 0 })
  })

  it('the |+i⟩ example: 0°, 90°, 0° on |0⟩; unadapted mean 0.5', () => {
    const angles = [0, deg(90), 0]
    close(blochOfKet(apply2(wireUnitary(angles), KET.zero)).y, 1)
    close(meanFidelity({ input: KET.zero, angles, adapt: false }), 0.5)
  })

  it('seed 1 draws outcomes 1, 0, 1, 1 (the lab quotes them)', () => {
    const r = runWire({ input: KET.plus, angles: [90, 90, 90, 0].map(deg), pick: seededRng(1) })
    expect(r.steps.map((s) => s.outcome)).toEqual([1, 0, 1, 1])
  })
})

describe('two wires and a bond', () => {
  it('carries CZ (H Rz(θ) ⊗ H Rz(φ)) for every outcome pair', () => {
    const rng = seededRng(2)
    for (let i = 0; i < 6; i += 1) {
      const inputs = [ketFromBloch(3 * rng(), 6 * rng()), ketFromBloch(3 * rng(), 6 * rng())]
      const angles = [6 * rng() - 3, 6 * rng() - 3]
      for (const pick of allPatterns(2)) {
        const r = runBond({ inputs, angles, pick })
        close(r.fidelity, 1)
        r.probs.forEach((p) => close(p, 0.5))
      }
    }
  })

  it('|0⟩|0⟩ at 0°, 0° gives a maximally entangled pair; outcome (1, 0) leaves X on 2 and Z on 4', () => {
    const r = runBond({ inputs: [KET.zero, KET.zero], angles: [0, 0], pick: [1, 0] })
    close(r.concurrence, 1)
    expect(r.byproducts).toEqual([{ x: 1, z: 0 }, { x: 0, z: 1 }])
    close(concurrence([[1, 0], [0, 0], [0, 0], [0, 0]]), 0)
  })
})

describe('carving with Z measurements', () => {
  it('deleting the top middle of a 2×3 grid leaves a five-qubit line', () => {
    for (const m of [0, 1]) {
      const r = carve(6, gridEdges(2, 3), 1, m)
      close(r.prob, 0.5)
      close(r.fidelity, 1)
      expect(r.edgesLeft).toBe(4)
    }
  })

  it('several deletions from a 3×3 grid still leave the smaller graph state', () => {
    const r = carveMany(9, gridEdges(3, 3), [1, 7], seededRng(4))
    close(r.fidelity, 1)
    expect(r.edges).toHaveLength(6)
  })
})
