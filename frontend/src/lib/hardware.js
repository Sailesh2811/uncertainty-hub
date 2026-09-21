// Real hardware runs. Swallows nothing (the savedCode.js policy): a run that
// looked queued but never left the browser would be a lie about a spend.
import axios from 'axios'
import { authHeaders } from './auth.js'

export async function hardwareStatus() {
  try {
    const res = await axios.get('/api/hardware/status')
    return res.data
  } catch {
    return { enabled: false }
  }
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
