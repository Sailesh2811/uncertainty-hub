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
import {
  Cpu, X, Loader2, Clock, AlertTriangle, Coins, Check, Info,
} from 'lucide-react'
import { useSessionUser } from '../../lib/useSessionUser.js'
import { CODEGEN } from '../../lib/quantum/codegen.js'
import { sampleShots } from '../../lib/quantum/simulator.js'
import {
  hardwareStatus, listHardwareJobs, submitHardwareJob,
  toProbabilities, topLabels,
} from '../../lib/hardware.js'
import HardwareWeather from '../HardwareWeather.jsx'
import '../HardwareRun.css'

const POLL_MS = 15000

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

  // Poll only while there is an open job; the interval clears itself on any
  // status change. Kept simple: no visibilitychange gating because 15 s while
  // the tab is hidden is cheap and preserves the badge on return.
  useEffect(() => {
    if (!status?.enabled || !user) return undefined
    let alive = true
    const load = () => listHardwareJobs().then(j => { if (alive) setJobs(j) }).catch(() => {})
    load()
    if (openJobDep) {
      timer.current = setInterval(load, POLL_MS)
    }
    return () => { alive = false; if (timer.current) clearInterval(timer.current) }
    // openJobDep in the dep list resets the poller when a job moves from
    // running -> done, so the last poll after completion picks up the counts.
  }, [status?.enabled, user, openJobDep])

  // Esc closes; keeps the launcher one-handed like the paste dialog.
  useEffect(() => {
    if (!open) return undefined
    const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); setOpen(false) } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const device = deviceNoise?.device || null
  const enabled = !!status?.enabled && !!user
  const tooBig = status ? circuit.numQubits > status.max_qubits : false
  const usedToday = jobs.filter(
    j => j.created_at?.slice(0, 10) === new Date().toISOString().slice(0, 10),
  ).length
  const willCost = status && usedToday >= status.free_per_day ? status.extra_cost : 0
  const lastCompleted = jobs.find(j => j.status === 'done' || j.status === 'failed')

  const submit = useCallback(async () => {
    if (!device || tooBig || busy || openJob) return
    setBusy(true); setError(null)
    try {
      const qasm = CODEGEN.qasm(circuit)
      const predicted = toProbabilities(
        sampleShots(circuit, status.shots, { noise: deviceNoise }).counts,
      )
      const job = await submitHardwareJob({ device, qasm, predicted })
      setJobs(prev => [job, ...prev])
    } catch (e) {
      setError(e?.response?.data?.detail || e.message)
    } finally {
      setBusy(false)
    }
  }, [device, tooBig, busy, openJob, circuit, status, deviceNoise])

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
        {openJob ? <Loader2 size={13} className="spin" /> : <Cpu size={13} />}
        Real hardware
        {badge && <span className={`hw-launch-badge ${badge.cls}`}>{badge.text}</span>}
      </button>

      {open && (
        <div className="cs-modal-backdrop" onMouseDown={() => setOpen(false)}>
          <div
            className="cs-modal hw-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="hw-run-title"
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
                aria-label="Close"
                title="Close (Esc)"
              >
                <X size={14} />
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
                    <span className="hw-summary-num">{status.shots}</span>
                    <span className="hw-summary-lbl">shots per run</span>
                  </div>
                  <div className="hw-summary-cell">
                    <span className="hw-summary-num">{status.monthly_left}</span>
                    <span className="hw-summary-lbl">site runs left this month</span>
                  </div>
                </div>

                {tooBig && (
                  <div className="cs-note is-warning">
                    <AlertTriangle size={14} />
                    <span>
                      A hardware run takes up to {status.max_qubits} qubits; this circuit has {circuit.numQubits}.
                    </span>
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
                  <button
                    type="button"
                    className="cs-btn is-primary hw-submit"
                    disabled={busy || tooBig}
                    onClick={submit}
                  >
                    {busy ? <Loader2 size={14} className="spin" /> : <Cpu size={14} />}
                    Run on {device}, {status.shots} shots
                    <span className="hw-cost">
                      {willCost > 0
                        ? <><Coins size={12} /> {willCost} credits</>
                        : 'free today'}
                    </span>
                  </button>
                )}

                {error && (
                  <div className="cs-note is-error">
                    <AlertTriangle size={14} />
                    <span>{error}</span>
                  </div>
                )}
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
        </div>
      )}
    </>
  )
}
