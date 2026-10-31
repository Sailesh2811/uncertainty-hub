// A promoted access point for a real hardware run.
//
// The Hardware Run panel already lives at the foot of VizDock, which is fine
// for lesson labs and contest questions but too easy to miss in the sandbox:
// a first-time visitor would never scroll past four state-analysis tabs to
// find "run this on IBM". This component surfaces the same machinery as a
// toolbar button + modal, with a live badge so a queued run is visible even
// when the user is deep in another edit.
//
// Only the sandbox mounts it; VizDock keeps its own copy for contests and
// assessment surfaces where a modal launcher would be out of place.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import {
  Cpu, X, Loader2, Clock, AlertTriangle, Coins, Check, Info,
} from 'lucide-react'
import { useSessionUser } from '../../lib/useSessionUser.js'
import { useDialog } from '../../lib/useDialog.js'
import { friendlyError } from '../../lib/apiError.js'
import { CODEGEN } from '../../lib/quantum/codegen.js'
import { sampleShots } from '../../lib/quantum/simulator.js'
import { circuitDepth } from '../../lib/quantum/analysis.js'
import { getCredits } from '../../lib/credits.js'
import {
  hardwareStatus, listHardwareJobs, submitHardwareJob,
  toProbabilities, topLabels,
} from '../../lib/hardware.js'
import HardwareWeather from '../HardwareWeather.jsx'
import AddToNotebookButton from '../notebook/AddToNotebookButton.jsx'
import '../HardwareRun.css'

const POLL_MS = 15000

// The server's MAX_DEPTH (services/hardware.py). /hardware/status does not
// send it, so the number is mirrored here and read from the payload first in
// case it ever does. The server re-checks either way; this only stops a
// reader from finding out after the click.
const MAX_DEPTH_FALLBACK = 40

// Depth as Qiskit counts it: a barrier is a directive, not a layer.
function hardwareDepth(circuit) {
  return circuitDepth({ ...circuit, gates: circuit.gates.filter(g => g.type !== 'BARRIER') })
}

function Compare({ job }) {
  const predicted = job.predicted || {}
  const real = toProbabilities(job.counts)
  const labels = topLabels(predicted, real)
  return (
    <div className="hw-compare" role="img" aria-label="Predicted against measured outcome probabilities">
      <div className="hw-legend">
        <span className="hw-key is-pred" /> Predicted for {job.device}
        <span className="hw-key is-real" style={{ marginLeft: 10 }} /> Measured on {job.device}
      </div>
      {labels.map(l => (
        <div key={l} className="hw-row">
          <span className="hw-label">|{l}⟩</span>
          <div className="hw-bars">
            <div className="hw-bar is-pred" style={{ width: `${(predicted[l] || 0) * 100}%` }} />
            <div className="hw-bar is-real" style={{ width: `${(real[l] || 0) * 100}%` }} />
          </div>
          <span className="hw-num">{((predicted[l] || 0) * 100).toFixed(1)}% / {((real[l] || 0) * 100).toFixed(1)}%</span>
        </div>
      ))}
      <p className="hw-foot">{job.shots} shots. The gap between the bars is the part of the noise the calibration did not predict.</p>
    </div>
  )
}

export default function HardwareRunLauncher({ circuit }) {
  const user = useSessionUser()
  const [status, setStatus] = useState(null)
  const [jobs, setJobs] = useState([])
  const [open, setOpen] = useState(false)
  const [deviceNoise, setDeviceNoise] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const timer = useRef(null)

  useEffect(() => { hardwareStatus().then(setStatus).catch(() => {}) }, [])

  const openJob = useMemo(
    () => jobs.find(j => j.status === 'queued' || j.status === 'running') || null,
    [jobs],
  )
  const openJobDep = openJob ? openJob.id + ':' + openJob.status : ''

  // Poll only while there is an open job, and only while the tab is visible;
  // the interval clears itself on any status change. A hidden tab asks
  // nothing (the server would ask IBM on every poll), and coming back to it
  // reloads at once, so the badge is current on return.
  useEffect(() => {
    if (!status?.enabled || !user) return undefined
    let alive = true
    const load = () => listHardwareJobs().then(j => { if (alive) setJobs(j) }).catch(() => {})
    load()
    let onShow = null
    if (openJobDep) {
      timer.current = setInterval(() => { if (document.visibilityState === 'visible') load() }, POLL_MS)
      onShow = () => { if (document.visibilityState === 'visible') load() }
      document.addEventListener('visibilitychange', onShow)
    }
    return () => {
      alive = false
      if (timer.current) clearInterval(timer.current)
      if (onShow) document.removeEventListener('visibilitychange', onShow)
    }
    // openJobDep in the dep list resets the poller when a job moves from
    // running -> done, so the last poll after completion picks up the counts.
  }, [status?.enabled, user, openJobDep])

  // Focus in, Escape, inert page behind, focus back to the launcher button.
  const panelRef = useRef(null)
  const close = useCallback(() => setOpen(false), [])
  useDialog(panelRef, { open, onClose: close })

  const device = deviceNoise?.device || null
  const enabled = !!status?.enabled && !!user
  const tooBig = status ? circuit.numQubits > status.max_qubits : false
  const maxDepth = status?.max_depth ?? MAX_DEPTH_FALLBACK
  const depth = useMemo(() => hardwareDepth(circuit), [circuit])
  const isEmpty = !circuit.gates.some(g => g.type !== 'BARRIER' && g.type !== 'MEASURE')
  const tooDeep = depth > maxDepth
  const usedToday = jobs.filter(
    j => j.created_at?.slice(0, 10) === new Date().toISOString().slice(0, 10),
  ).length
  const willCost = status && usedToday >= status.free_per_day ? status.extra_cost : 0
  const freeLeft = status ? Math.max(0, status.free_per_day - usedToday) : 0
  const lastCompleted = jobs.find(j => j.status === 'done' || j.status === 'failed')

  // The balance, read when the dialog opens on a run that will be charged, so
  // the price line can say what is left after it. A failed read just leaves
  // the line without a balance; the server still refuses a short wallet.
  const [balance, setBalance] = useState(null)
  useEffect(() => {
    if (!open || !willCost) return undefined
    let alive = true
    getCredits().then(c => { if (alive) setBalance(c.balance) }).catch(() => {})
    return () => { alive = false }
  }, [open, willCost])
  const cannotPay = willCost > 0 && balance != null && balance < willCost

  // One reason, said next to the disabled button, rather than a button that
  // greys out with nothing to say why.
  const blocked = isEmpty
    ? 'Add at least one gate first. An empty circuit has nothing to run.'
    : tooBig
      ? `A hardware run takes up to ${status?.max_qubits} qubits; this circuit has ${circuit.numQubits}.`
      : tooDeep
        ? `A hardware run is at most ${maxDepth} layers deep; this circuit is ${depth}. Try Arrange or Optimize.`
        : cannotPay
          ? `This run costs ${willCost} credits and you have ${balance}.`
          : null

  // A run lands minutes or hours after it is sent, usually while the reader
  // is doing something else, so its arrival is announced, not only drawn.
  const [landed, setLanded] = useState('')
  const watchedRef = useRef(null)
  useEffect(() => {
    if (openJob) { watchedRef.current = openJob.id; return }
    if (!watchedRef.current) return
    const job = jobs.find(j => j.id === watchedRef.current)
    if (job && (job.status === 'done' || job.status === 'failed')) {
      watchedRef.current = null
      setLanded(job.status === 'done'
        ? `Your hardware run on ${job.device} finished. Open Real hardware to compare it with the prediction.`
        : `Your hardware run on ${job.device} failed. Open Real hardware for the reason.`)
    }
  }, [openJob, jobs])

  const submit = useCallback(async () => {
    if (!device || blocked || busy || openJob) return
    setBusy(true); setError(null)
    try {
      const qasm = CODEGEN.qasm(circuit)
      const predicted = toProbabilities(
        sampleShots(circuit, status.shots, { noise: deviceNoise }).counts,
      )
      const job = await submitHardwareJob({ device, qasm, predicted })
      setJobs(prev => [job, ...prev])
    } catch (e) {
      setError(friendlyError(e, 'The run was not submitted. Try again in a moment.'))
    } finally {
      setBusy(false)
    }
  }, [device, blocked, busy, openJob, circuit, status, deviceNoise])

  if (!enabled) return null

  const badge = openJob
    ? { text: openJob.status, cls: 'is-live' }
    : (lastCompleted?.status === 'done' && !open ? { text: 'done', cls: 'is-done' } : null)

  return (
    <>
      <button
        type="button"
        className={`cs-btn hw-launch${openJob ? ' is-live' : ''}`}
        onClick={() => setOpen(true)}
        title={openJob
          ? `Your run on ${openJob.device} is ${openJob.status}. Click to check on it.`
          : 'Submit this circuit to a real IBM quantum computer'}
      >
        {openJob ? <Loader2 size={16} className="spin" aria-hidden="true" /> : <Cpu size={16} aria-hidden="true" />}
        Real hardware
        {badge && <span className={`hw-launch-badge ${badge.cls}`}>{badge.text}</span>}
      </button>
      <span className="sr-only" role="status">{landed}</span>

      {/* Portalled: .sandbox-page is a size container, which makes it the
          containing block for position:fixed, so a modal rendered in place
          was positioned against the page instead of the viewport. */}
      {open && createPortal(
        <div className="cs-modal-backdrop" onMouseDown={() => setOpen(false)}>
          <div
            ref={panelRef}
            className="cs-modal hw-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hw-run-title"
            tabIndex={-1}
            onMouseDown={e => e.stopPropagation()}
          >
            <header className="cs-modal-head">
              <div>
                <h2 id="hw-run-title" className="cs-modal-title">
                  Run on real quantum hardware
                </h2>
                <p className="cs-modal-sub">
                  Submit this circuit to a real IBM quantum computer. The predicted
                  distribution is the noisy simulation for the same device; the gap
                  after the run is the part of the noise its calibration did not predict.
                </p>
              </div>
              <button
                type="button"
                className="cs-btn is-icon"
                onClick={() => setOpen(false)}
                aria-label="Close the hardware run dialog"
                title="Close (Esc)"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </header>

            <div className="cs-modal-body hw-modal-body">
              <section className="hw-modal-section">
                <h3 className="hw-modal-label">1. Pick a device</h3>
                <HardwareWeather
                  numQubits={circuit.numQubits}
                  value={deviceNoise}
                  onChange={setDeviceNoise}
                />
              </section>

              <section className="hw-modal-section">
                <h3 className="hw-modal-label">2. This circuit</h3>
                <div className="hw-summary">
                  <div className="hw-summary-cell">
                    <span className="hw-summary-num">{circuit.numQubits}</span>
                    <span className="hw-summary-lbl">qubit{circuit.numQubits === 1 ? '' : 's'}</span>
                  </div>
                  <div className="hw-summary-cell">
                    <span className="hw-summary-num">{circuit.gates.length}</span>
                    <span className="hw-summary-lbl">gate{circuit.gates.length === 1 ? '' : 's'}</span>
                  </div>
                  <div className="hw-summary-cell">
                    <span className="hw-summary-num">{depth}</span>
                    <span className="hw-summary-lbl">layers deep, {maxDepth} at most</span>
                  </div>
                  <div className="hw-summary-cell">
                    <span className="hw-summary-num">{status.shots}</span>
                    <span className="hw-summary-lbl">shots per run</span>
                  </div>
                  <div className="hw-summary-cell">
                    <span className="hw-summary-num">{status.monthly_left}</span>
                    <span className="hw-summary-lbl">site runs left this month</span>
                  </div>
                </div>

                {blocked && !cannotPay && (
                  <div className="cs-note is-warning" id="hw-blocked">
                    <AlertTriangle size={14} aria-hidden="true" />
                    <span>{blocked}</span>
                  </div>
                )}
              </section>

              <section className="hw-modal-section">
                <h3 className="hw-modal-label">3. Submit</h3>

                {openJob ? (
                  <div className="cs-note is-info">
                    <Clock size={14} />
                    <span>
                      Your run on <strong>{openJob.device}</strong> is <strong>{openJob.status}</strong>.
                      IBM's queue can take minutes or hours; this page checks every {POLL_MS / 1000} s
                      and the result is kept for you. You can close this dialog and come back later,
                      the button in the toolbar will show when it lands.
                    </span>
                  </div>
                ) : !device ? (
                  <div className="cs-note is-info">
                    <Info size={14} />
                    <span>Pick a device above first, that is where the job will run.</span>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      className="cs-btn is-primary hw-submit"
                      disabled={busy || !!blocked}
                      aria-busy={busy}
                      aria-describedby="hw-cost-line"
                      onClick={submit}
                    >
                      {busy ? <Loader2 size={16} className="spin" aria-hidden="true" /> : <Cpu size={16} aria-hidden="true" />}
                      {busy ? `Submitting to ${device}` : `Run on ${device}, ${status.shots} shots`}
                    </button>
                    {/* The price, said before the click, in words. */}
                    <p className="hw-cost-line" id="hw-cost-line">
                      {blocked && !cannotPay
                        ? 'Fix the circuit above to run it.'
                        : willCost > 0
                          ? (
                            <>
                              <Coins size={14} aria-hidden="true" />{' '}
                              {status.free_per_day === 1
                                ? 'Your free run today is used.'
                                : `Your ${status.free_per_day} free runs today are used.`}{' '}
                              This run costs {willCost} credits.
                              {balance != null && (cannotPay
                                ? <> You have {balance}. <Link to="/pricing">Get credits</Link></>
                                : ` You have ${balance}, so ${balance - willCost} will be left.`)}
                            </>
                          )
                          : `Free: ${freeLeft} of ${status.free_per_day} free run${status.free_per_day === 1 ? '' : 's'} left today.`}
                    </p>
                  </>
                )}

                <div role="alert">
                  {error && (
                    <div className="cs-note is-error">
                      <AlertTriangle size={14} aria-hidden="true" />
                      <span>{error}</span>
                    </div>
                  )}
                </div>
              </section>

              {jobs.length > 0 && (
                <section className="hw-modal-section">
                  <h3 className="hw-modal-label">Recent runs</h3>
                  <div className="hw-history">
                    {jobs.slice(0, 4).map(job => (
                      <div key={job.id} className={`hw-history-row is-${job.status}`}>
                        <div className="hw-job-head">
                          <span>
                            {job.status === 'done' && <Check size={12} />}
                            {job.status === 'failed' && <AlertTriangle size={12} />}
                            {(job.status === 'queued' || job.status === 'running') && <Loader2 size={12} className="spin" />}
                            {' '}{new Date(job.created_at).toLocaleString()} · {job.device}
                          </span>
                          <span>{job.credits_spent ? `${job.credits_spent} credits` : 'free run'}</span>
                        </div>
                        {job.status === 'done' && <Compare job={job} />}
                        {job.status === 'done' && (
                          <AddToNotebookButton
                            className="btn-quiet btn-sm hw-to-note"
                            what={`the ${job.device} run`}
                            defaultTitle={`Hardware run on ${job.device}`}
                            getBlocks={async () => (await import('../../lib/notebook/appendToNote.js')).hardwareBlocks(job)}
                          />
                        )}
                        {job.status === 'failed' && (
                          <p className="hw-error">{job.error || 'The run failed.'}</p>
                        )}
                        {(job.status === 'queued' || job.status === 'running') && (
                          <p className="hw-note">Waiting for IBM; this refreshes automatically.</p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>

            <footer className="cs-modal-foot">
              <span className="cs-modal-hint">
                {status.free_per_day} free per day · {status.extra_cost} credits after
              </span>
              <div className="cs-modal-actions">
                <button type="button" className="cs-btn" onClick={() => setOpen(false)}>
                  Close
                </button>
              </div>
            </footer>
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
