// Run this circuit on a real IBM quantum computer, and compare what the chip
// returned with what the simulator predicted for that same chip. Sits under
// the Hardware Weather picker: the picked device is the one the job goes to,
// and the prediction is the noisy simulation the picker already drives.
import { useEffect, useRef, useState } from 'react'
import { Cpu, Loader2, Clock, AlertTriangle, Coins } from 'lucide-react'
import { useSessionUser } from '../lib/useSessionUser.js'
import { friendlyError } from '../lib/apiError.js'
import { CODEGEN } from '../lib/quantum/codegen.js'
import { sampleShots } from '../lib/quantum/simulator.js'
import { hardwareStatus, listHardwareJobs, submitHardwareJob, toProbabilities, topLabels } from '../lib/hardware.js'
import AddToNotebookButton from './notebook/AddToNotebookButton.jsx'
import './HardwareRun.css'

const POLL_MS = 15000

function Compare({ job }) {
  const predicted = job.predicted || {}
  const real = toProbabilities(job.counts)
  const labels = topLabels(predicted, real)
  return (
    <div className="hw-compare" role="group" aria-label="Predicted against measured outcome probabilities">
      <div className="hw-legend" aria-hidden="true"><span className="hw-key is-pred" /> Predicted for {job.device} <span className="hw-key is-real" /> Measured on {job.device}</div>
      {labels.map(l => (
        <div key={l} className="hw-row">
          <span className="hw-label">|{l}⟩</span>
          <div className="hw-bars" aria-hidden="true">
            <div className="hw-bar is-pred" style={{ width: `${(predicted[l] || 0) * 100}%` }} />
            <div className="hw-bar is-real" style={{ width: `${(real[l] || 0) * 100}%` }} />
          </div>
          <span className="hw-num"><span className="sr-only">predicted </span>{((predicted[l] || 0) * 100).toFixed(1)}% / {((real[l] || 0) * 100).toFixed(1)}%<span className="sr-only"> measured</span></span>
        </div>
      ))}
      <p className="hw-foot">{job.shots} shots. The gap between the bars is the part of the noise the calibration did not predict.</p>
    </div>
  )
}

export default function HardwareRun({ circuit, deviceNoise }) {
  const user = useSessionUser()
  const [status, setStatus] = useState(null)
  const [jobs, setJobs] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const timer = useRef(null)

  // A status that fails to load hides the panel, the same as a server
  // without IBM keys: the run cannot be offered either way.
  useEffect(() => { hardwareStatus().then(setStatus).catch(() => setStatus(null)) }, [])

  useEffect(() => {
    if (!status?.enabled || !user) return undefined
    let alive = true
    const load = () => listHardwareJobs().then(j => { if (alive) setJobs(j) }).catch(() => {})
    load()
    // Polls only while a job is open, and only while the tab is visible: a
    // tab left open in the background all afternoon would otherwise ask the
    // server (and IBM, through it) every 15 s for nothing. Coming back to
    // the tab reloads at once, so the badge is current on return.
    const hasOpen = () => jobs.some(j => j.status === 'queued' || j.status === 'running')
    timer.current = setInterval(() => { if (document.visibilityState === 'visible' && hasOpen()) load() }, POLL_MS)
    const onShow = () => { if (document.visibilityState === 'visible' && hasOpen()) load() }
    document.addEventListener('visibilitychange', onShow)
    return () => { alive = false; clearInterval(timer.current); document.removeEventListener('visibilitychange', onShow) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status?.enabled, user, jobs.some(j => j.status === 'queued' || j.status === 'running')])

  if (!status?.enabled || !user) return null

  const device = deviceNoise?.device
  const open = jobs.find(j => j.status === 'queued' || j.status === 'running')
  const tooBig = circuit.numQubits > status.max_qubits
  const usedToday = jobs.filter(j => j.created_at.slice(0, 10) === new Date().toISOString().slice(0, 10)).length
  const willCost = usedToday >= status.free_per_day ? status.extra_cost : 0

  async function go() {
    setBusy(true); setError(null)
    try {
      const qasm = CODEGEN.qasm(circuit)
      const predicted = toProbabilities(sampleShots(circuit, status.shots, { noise: deviceNoise }).counts)
      const job = await submitHardwareJob({ device, qasm, predicted })
      setJobs(prev => [job, ...prev])
    } catch (e) {
      setError(friendlyError(e, 'The run was not submitted. Try again in a moment.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="hw-run">
      <div className="hw-head">
        <span className="hw-title"><Cpu size={14} aria-hidden="true" /> Real hardware</span>
        <span className="hw-sub">{status.monthly_left} runs left this month for everyone</span>
      </div>
      {!device
        ? <p className="hw-note">Pick a device above to run this circuit on it for real.</p>
        : tooBig
          ? <p className="hw-note">A hardware run takes up to {status.max_qubits} qubits. This circuit has {circuit.numQubits}.</p>
          : open
            ? <p className="hw-note"><Clock size={13} /> Your run on {open.device} is {open.status}. IBM's queue can take minutes or hours; this page checks every {POLL_MS / 1000} s and the result is kept for you.</p>
            : (
              <button type="button" className="btn-primary btn-sm hw-go" disabled={busy} aria-busy={busy} onClick={go}>
                {busy ? <Loader2 size={14} className="spin" aria-hidden="true" /> : <Cpu size={14} aria-hidden="true" />}
                Run on {device}, {status.shots} shots
                {willCost > 0 && <span className="hw-cost"><Coins size={12} aria-hidden="true" /> {willCost} credits</span>}
                {willCost === 0 && <span className="hw-cost">free today</span>}
              </button>
            )}
      {error && <p className="hw-error" role="alert"><AlertTriangle size={13} /> {error}</p>}
      {jobs.filter(j => j.status === 'done' || j.status === 'failed').slice(0, 3).map(job => (
        <div key={job.id} className={`hw-job is-${job.status}`}>
          <div className="hw-job-head">
            <span>{new Date(job.created_at).toLocaleString()} · {job.device}</span>
            <span>{job.credits_spent ? `${job.credits_spent} credits` : 'free run'}</span>
          </div>
          {job.status === 'done' ? <Compare job={job} /> : <p className="hw-error">{job.error || 'The run failed.'}</p>}
          {job.status === 'done' && (
            <AddToNotebookButton
              className="btn-quiet btn-sm hw-to-note"
              what={`the ${job.device} run`}
              defaultTitle={`Hardware run on ${job.device}`}
              getBlocks={async () => (await import('../lib/notebook/appendToNote.js')).hardwareBlocks(job)}
            />
          )}
        </div>
      ))}
    </div>
  )
}
