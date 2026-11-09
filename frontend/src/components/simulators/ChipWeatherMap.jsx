import { useEffect, useMemo, useState } from 'react'
import GuidedExperiments from './GuidedExperiments.jsx'
import { bestChain, fetchDevices } from '../../lib/quantum/calibration.js'
import { LoadingState } from '../ui/QubitLoader'

// Read a real chip the way its operators do: as a map of today's calibration.
// The same /api/devices feed that drives Hardware Weather, drawn as the chip.
// Qubit positions are schematic (rows by index); the coupler lines are real.

const METRICS = [
  { key: 't1_us', label: 'T1', unit: 'µs', better: 'high', fmt: (v) => v?.toFixed(0) },
  { key: 't2_us', label: 'T2', unit: 'µs', better: 'high', fmt: (v) => v?.toFixed(0) },
  { key: 'readout_error', label: 'Readout error', unit: '', better: 'low', fmt: (v) => (v * 100).toFixed(2) + '%' },
  { key: 'sx_error', label: '1q gate error', unit: '', better: 'low', fmt: (v) => (v * 100).toFixed(3) + '%' },
]
const COLS = 16

export default function ChipWeatherMap({ lesson }) {
  const [data, setData] = useState(null)
  const [name, setName] = useState(null)
  const [metric, setMetric] = useState(METRICS[0])
  const [picked, setPicked] = useState(null)
  const [attempt, setAttempt] = useState(0)
  // A failed request is its own state, never an empty map: "no devices" and
  // "could not ask" mean different things to the reader.
  useEffect(() => { fetchDevices().then((d) => { setData(d); setName(d.devices[0]?.name) }).catch(() => setData({ devices: [], failed: true })) }, [attempt])
  const dev = data?.devices.find((d) => d.name === name)
  const chain = useMemo(() => (dev ? bestChain(dev, 3) : []), [dev])

  if (!data) return <LoadingState inline className="cs-caption" label="Loading today's calibration…" />
  if (data.failed) {
    return (
      <div role="alert" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
        <p className="cs-caption" style={{ margin: 0 }}>Could not load the chip calibration. Check your connection and try again.</p>
        <button type="button" className="btn-secondary btn-sm" onClick={() => { setData(null); setAttempt((a) => a + 1) }}>Try again</button>
      </div>
    )
  }
  if (!dev) return <p className="cs-caption">No device calibration is published right now.</p>

  const vals = dev.qubit_props.map((q) => q[metric.key]).filter((v) => v != null)
  const lo = Math.min(...vals), hi = Math.max(...vals)
  const score = (v) => { if (v == null) return 0.5; const t = (Math.log(v) - Math.log(lo)) / Math.max(Math.log(hi) - Math.log(lo), 1e-9); return metric.better === 'high' ? t : 1 - t }
  const color = (v) => `color-mix(in srgb, var(--accent) ${Math.round(score(v) * 100)}%, var(--danger))`
  const n = dev.qubit_props.length, rows = Math.ceil(n / COLS), CELL = 34, PAD = 18
  const pos = (i) => ({ x: PAD + (i % COLS) * CELL + CELL / 2, y: PAD + Math.floor(i / COLS) * CELL + CELL / 2 })
  const W = PAD * 2 + COLS * CELL, H = PAD * 2 + rows * CELL
  const q = picked != null ? dev.qubit_props[picked] : null
  const worst = [...dev.qubit_props.keys()].sort((a, b) => score(dev.qubit_props[a][metric.key]) - score(dev.qubit_props[b][metric.key])).slice(0, 3)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="section-heading">
        <p className="section-eyebrow">Chip Weather Map</p>
        <h3 className="section-title">Read a real chip's calibration</h3>
        <p className="section-subtitle">{dev.qubits} qubits, {dev.processor?.family} {dev.processor?.revision}, {data.source === 'snapshot' ? 'saved calibration' : 'calibrated'} {dev.calibration_at?.slice(0, 10)}.</p>
      </div>
      <GuidedExperiments experiments={lesson?.guided_experiments} footnote="Switch metric, then click the qubits the colours single out." />

      <div className="soft-panel p-4" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <div className="cs-tabs" role="group" aria-label="Device">{data.devices.map((d) => <button key={d.name} type="button" aria-pressed={d.name === name} className={`cs-tab${d.name === name ? ' is-active' : ''}`} onClick={() => { setName(d.name); setPicked(null) }}>{d.name.replace(/^ibm_/, '')}</button>)}</div>
          <div className="cs-tabs" role="group" aria-label="Colour the map by">{METRICS.map((m) => <button key={m.key} type="button" aria-pressed={m.key === metric.key} className={`cs-tab${m.key === metric.key ? ' is-active' : ''}`} onClick={() => setMetric(m)}>{m.label}</button>)}</div>
          {/* The map is a picture of up to 156 qubits, each clickable; this is
              the keyboard and screen reader way to the same readout. */}
          <label className="cs-caption" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            Inspect qubit
            <select
              value={picked ?? ''}
              onChange={(e) => setPicked(e.target.value === '' ? null : Number(e.target.value))}
              style={{ minHeight: 32, padding: '4px 8px', borderRadius: 4, border: '1px solid var(--border-strong)', background: 'var(--bg-card)', color: 'var(--text-primary)', font: 'inherit' }}
            >
              <option value="">None</option>
              {dev.qubit_props.map((_, i) => <option key={i} value={i}>Q{i}{chain.includes(i) ? ' (best chain)' : ''}</option>)}
            </select>
          </label>
          <span className="cs-caption" style={{ margin: 0 }}>{metric.better === 'high' ? 'brighter = longer' : 'brighter = lower error'} · range {metric.fmt(lo)}{metric.unit} to {metric.fmt(hi)}{metric.unit}</span>
        </div>
        {/* Focusable because the map keeps a 520px minimum and scrolls
            sideways on a phone (WCAG 2.1.1). */}
        <div style={{ overflowX: 'auto' }} tabIndex={0} role="group" aria-label="Device map, scrolls sideways">
          <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', minWidth: 520, display: 'block' }} role="img" aria-label={`${dev.name} coloured by ${metric.label}`}>
            {dev.couplers.map((c) => { const a = pos(c.pair[0]), b = pos(c.pair[1]); const inChain = chain.includes(c.pair[0]) && chain.includes(c.pair[1]); return <line key={c.pair.join('-')} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={inChain ? 'var(--accent-strong)' : 'var(--border-strong)'} strokeWidth={inChain ? 2.5 : 0.8} opacity={inChain ? 1 : 0.6} /> })}
            {dev.qubit_props.map((qp, i) => { const p = pos(i); const sel = picked === i; return (
              <g key={i} onClick={() => setPicked(i)} style={{ cursor: 'pointer' }}>
                <circle cx={p.x} cy={p.y} r={sel ? 12 : 10} fill={color(qp[metric.key])} stroke={sel ? 'var(--text-primary)' : chain.includes(i) ? 'var(--accent-strong)' : 'var(--bg-card)'} strokeWidth={sel ? 2.5 : 1.5} />
                <text x={p.x} y={p.y + 3} textAnchor="middle" fontSize="8" fontFamily="var(--font-mono)" fill="var(--text-inverse)" style={{ pointerEvents: 'none' }}>{i}</text>
              </g>) })}
          </svg>
        </div>
        <div className="lab-grid" data-min="narrow">
          <div className="value-card" aria-live="polite">
            <span className="value-label">{q ? `Qubit ${picked}` : 'Click a qubit'}</span>
            {q ? <p className="font-mono" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.7, color: 'var(--text-primary)' }}>T1 {q.t1_us?.toFixed(0)} µs · T2 {q.t2_us?.toFixed(0)} µs<br />readout {(q.readout_error * 100).toFixed(2)}% · 1q gate {(q.sx_error * 100).toFixed(3)}%<br />f01 {q.frequency_ghz?.toFixed(3)} GHz</p> : <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>Every qubit on a real chip has its own numbers. The colour is today's {metric.label}.</p>}
          </div>
          <div className="value-card">
            <span className="value-label">Best 3 qubit chain today</span>
            <p className="font-mono" style={{ margin: 0, fontSize: 13, fontWeight: 700, color: 'var(--accent-strong)' }}>Q{chain.join(', Q')}</p>
            <p style={{ margin: '4px 0 0', fontSize: 11.5, color: 'var(--text-muted)' }}>The couplers with the lowest two qubit error, highlighted on the map. A compiler picks these for you; this is what it is picking.</p>
          </div>
          <div className="value-card">
            <span className="value-label">Worst three on {metric.label}</span>
            <p className="font-mono" style={{ margin: 0, fontSize: 13, fontWeight: 700, color: 'var(--danger)' }}>Q{worst.join(', Q')}</p>
            <p style={{ margin: '4px 0 0', fontSize: 11.5, color: 'var(--text-muted)' }}>A real calibration always has a few. Routing around them is half of what a good compiler does.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
