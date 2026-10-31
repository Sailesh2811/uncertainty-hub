// Real hardware runs. Swallows nothing (the savedCode.js policy): a run that
// looked queued but never left the browser would be a lie about a spend.
import axios from 'axios'
import { authHeaders } from './auth.js'

// The status is asked by every component that can offer a run (the sandbox
// dock, the multi-qubit lab, the launcher), and each of them mounts afresh
// on navigation. One answer is reused for a minute across all of them, the
// same window the server's Cache-Control gives it, so a reader moving
// between pages costs one request, not one per panel.
const STATUS_TTL_MS = 60_000
let statusCache = null

export async function hardwareStatus() {
  const now = Date.now()
  if (statusCache && now - statusCache.at < STATUS_TTL_MS) return statusCache.promise
  const promise = axios.get('/api/hardware/status')
    .then((res) => res.data)
    .catch(() => {
      // A failure is not remembered: the next mount asks again.
      statusCache = null
      return { enabled: false }
    })
  statusCache = { at: now, promise }
  return promise
}

/** Forget the cached status, after a run that changes the allowance. */
export function forgetHardwareStatus() {
  statusCache = null
}

export async function listHardwareJobs() {
  const res = await axios.get('/api/hardware/jobs', { headers: await authHeaders() })
  return res.data.jobs
}

export async function submitHardwareJob({ device, qasm, predicted }) {
  const res = await axios.post('/api/hardware/jobs', { device, qasm, predicted }, { headers: await authHeaders() })
  return res.data.job
}

/** A { label: count } map as { label: probability }, so predicted and real compare. */
export function toProbabilities(counts) {
  const total = Object.values(counts || {}).reduce((a, b) => a + b, 0)
  if (!total) return {}
  return Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, v / total]))
}

/** The labels worth drawing: union of both maps, by the larger probability, top n. */
export function topLabels(predicted, real, n = 8) {
  const labels = new Set([...Object.keys(predicted || {}), ...Object.keys(real || {})])
  return [...labels]
    // Ties fall back to the label, because Object.keys puts integer-like
    // labels such as '11' ahead of '00' and the chart should not care.
    .sort((a, b) => (Math.max(real?.[b] || 0, predicted?.[b] || 0) - Math.max(real?.[a] || 0, predicted?.[a] || 0)) || a.localeCompare(b))
    .slice(0, n)
}
