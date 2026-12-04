import { emptyCircuit, placeNewGate } from './circuitModel.js'
import { encodeShare } from './persistence.js'

const TAU = Math.PI * 2
const NEAR = 0.01

/**
 * The circuit that prepares a Bloch-sphere state from |0>.
 *
 *   |psi> = cos(theta/2)|0> + e^{i phi} sin(theta/2)|1>
 *         = RZ(phi) RY(theta) |0>   (up to a global phase)
 *
 * So the sphere's two angles become two gates on q0: RY tilts the arrow away
 * from the pole (the odds), RZ turns it round the equator (the phase). At a
 * pole the phase is undefined and is left out, as the figure's own readout
 * does. A state that needs no gate still gets an RY(0), because the Sandbox
 * ignores a shared circuit with no gates at all.
 */
export function blochCircuit({ theta, phi }) {
  let c = emptyCircuit(3)
  const put = (type, angle, col) => {
    c = placeNewGate(c, type, 0, col)
    if (angle != null) {
      const g = c.gates[c.gates.length - 1]
      g.params = [angle]
    }
  }

  const atNorth = theta < NEAR
  const atSouth = Math.PI - theta < NEAR
  const turn = ((phi % TAU) + TAU) % TAU
  const hasPhase = !atNorth && !atSouth && turn > NEAR && TAU - turn > NEAR

  if (atNorth) put('RY', 0, 0)
  else if (atSouth) put('X', null, 0)
  else put('RY', theta, 0)
  if (hasPhase) put('RZ', turn, 1)
  return c
}

/** A /sandbox link that opens with the given Bloch state already prepared. */
export function blochToSandboxPath(state) {
  return `/sandbox?c=${encodeShare(blochCircuit(state))}`
}
