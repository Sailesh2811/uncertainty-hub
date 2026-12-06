import { describe, it, expect } from 'vitest'
import { blochCircuit, blochToSandboxPath } from './blochCircuit.js'
import { simulate } from './simulator.js'
import { decodeShare } from './persistence.js'

describe('blochCircuit', () => {
  it('prepares the Bloch vector the sphere shows', () => {
    for (const [theta, phi] of [[1.0, 2.55], [Math.PI / 2, 0], [Math.PI / 2, Math.PI], [0.4, 5], [2.6, 1]]) {
      const { x, y, z } = simulate(blochCircuit({ theta, phi })).reducedStates[0]
      expect(x).toBeCloseTo(Math.sin(theta) * Math.cos(phi), 6)
      expect(y).toBeCloseTo(Math.sin(theta) * Math.sin(phi), 6)
      expect(z).toBeCloseTo(Math.cos(theta), 6)
    }
  })

  it('uses no phase gate at a pole and always yields a gate', () => {
    expect(blochCircuit({ theta: 1e-4, phi: 3 }).gates).toHaveLength(1)
    const south = blochCircuit({ theta: Math.PI - 1e-4, phi: 3 })
    expect(south.gates.map(g => g.type)).toEqual(['X'])
  })

  it('round-trips through the share link the Sandbox reads', () => {
    const path = blochToSandboxPath({ theta: 1, phi: 2 })
    const code = new URL(path, 'http://x').searchParams.get('c')
    expect(decodeShare(code).gates.map(g => g.type)).toEqual(['RY', 'RZ'])
  })
})
