/**
 * Saved sandbox circuits — thin client over /api/circuits.
 *
 * Distinct from the browser store in lib/quantum/persistence.js: that one is
 * localStorage and belongs to the machine, which is the only thing a signed-out
 * visitor can have. These follow the account across devices.
 *
 * Same contract as lib/savedCode.js and for the same reason: nothing here
 * swallows a failure. A save that silently did nothing would tell the user
 * their circuit is stored when it is gone the moment they clear site data.
 * Callers get the rejection and show it.
 */

import axios from 'axios'
import { authHeaders } from './auth.js'
import { circuitToPortable, portableToCircuit } from './quantum/persistence.js'

/** Pull the API's message out of an axios error, falling back to something usable. */
function apiMessage(err, fallback) {
  return err?.response?.data?.detail || err?.message || fallback
}

/**
 * Every circuit for the signed-in user, newest first.
 *
 * Each row's `circuit` is rehydrated here rather than at the call site, so the
 * portable form stays an implementation detail of persistence.js.
 */
export async function listCircuits() {
  try {
    const res = await axios.get('/api/circuits', { headers: await authHeaders() })
    return (res.data.circuits || []).map(row => ({
      id: row.id,
      name: row.name,
      updatedAt: row.updated_at,
      circuit: portableToCircuit(row.circuit),
    }))
  } catch (err) {
    throw new Error(apiMessage(err, 'Could not load your circuits.'))
  }
}

/** Save under `name`, overwriting any circuit the user already has by that name. */
export async function saveCircuit(name, circuit) {
  try {
    const res = await axios.post(
      '/api/circuits',
      { name, circuit: circuitToPortable(circuit) },
      { headers: await authHeaders() },
    )
    return res.data.id
  } catch (err) {
    throw new Error(apiMessage(err, 'Could not save your circuit.'))
  }
}

export async function deleteCircuit(id) {
  try {
    await axios.delete(`/api/circuits/${id}`, { headers: await authHeaders() })
  } catch (err) {
    throw new Error(apiMessage(err, 'Could not delete your circuit.'))
  }
}
