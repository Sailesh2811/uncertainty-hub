import { useState } from 'react'
import SettledReadout from './SettledReadout'

/**
 * Fig. - five jobs, and which instrument does each today.
 *
 * Qualitative on purpose: this is a survey of where quantum sensors are the
 * instrument of choice, where they are a research tool, and where a
 * classical sensor still wins. No numbers are quoted, so none can drift.
 */

const JOBS = [
  {
    id: 'time',
    label: 'Keeping time',
    verdict: 'Quantum wins',
    tool: 'Atomic clocks',
    why: 'The second is defined by caesium. Every GPS satellite carries atomic clocks, and optical clocks are the best frequency standards built.',
    entangled: 'No. Independent atoms, read by Ramsey or Rabi spectroscopy.',
  },
  {
    id: 'brain',
    label: 'Fields of the brain',
    verdict: 'Shared, in research',
    tool: 'SQUIDs, and atomic magnetometers in research systems',
    why: 'Magnetoencephalography (MEG) measures femtotesla fields outside the head. SQUID systems are the established instrument; optically pumped atomic magnetometers can sit on the scalp without cryogenics and are used in research.',
    entangled: 'No. A spin-polarised vapour of independent atoms.',
  },
  {
    id: 'nano',
    label: 'Imaging at the nanoscale',
    verdict: 'Quantum wins',
    tool: 'NV centres in diamond',
    why: 'A single NV a few nanometres from a surface maps fields no other room temperature sensor can resolve at that distance: magnetic domains, currents in chips, spins in molecules.',
    entangled: 'No. One spin, or an ensemble of independent spins.',
  },
  {
    id: 'nav',
    label: 'Navigation',
    verdict: 'Classical, for now',
    tool: 'Satellite navigation, and classical inertial sensors',
    why: 'Atom interferometer accelerometers and gyroscopes are being trialled for navigation without satellites, but their size, bandwidth and robustness do not yet match classical inertial units for most uses.',
    entangled: 'No. Independent atoms.',
  },
  {
    id: 'gravity',
    label: 'Surveying gravity',
    verdict: 'Quantum competes',
    tool: 'Atom gravimeters, and classical falling-corner-cube and spring gravimeters',
    why: 'Commercial atom gravimeters measure absolute g continuously, for geophysics and volcano monitoring. Classical absolute and relative gravimeters remain in wide use.',
    entangled: 'No. Independent atoms.',
  },
]

export default function FieldWins() {
  const [id, setId] = useState('time')
  const job = JOBS.find((j) => j.id === id)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Choose a job">
        {JOBS.map((j) => (
          <button key={j.id} type="button" className={`fig-dm-chip${id === j.id ? ' is-on' : ''}`}
            aria-pressed={id === j.id} onClick={() => setId(j.id)}>{j.label}</button>
        ))}
      </div>
      <dl style={{ display: 'grid', gridTemplateColumns: 'minmax(6rem, auto) 1fr', gap: '0.45rem 0.9rem', margin: 0, fontSize: 'var(--text-2xs)', maxWidth: '30rem', marginInline: 'auto' }}>
        <dt style={{ color: 'var(--text-muted)' }}>Verdict</dt>
        <dd style={{ margin: 0, color: 'var(--text-primary)', fontWeight: 600 }}>{job.verdict}</dd>
        <dt style={{ color: 'var(--text-muted)' }}>Instrument</dt>
        <dd style={{ margin: 0 }}>{job.tool}</dd>
        <dt style={{ color: 'var(--text-muted)' }}>Why</dt>
        <dd style={{ margin: 0 }}>{job.why}</dd>
        <dt style={{ color: 'var(--text-muted)' }}>Entangled?</dt>
        <dd style={{ margin: 0 }}>{job.entangled}</dd>
      </dl>
      <SettledReadout text={`${job.label}: ${job.verdict}. ${job.tool}.`} />
    </div>
  )
}
