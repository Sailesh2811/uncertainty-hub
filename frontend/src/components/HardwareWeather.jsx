import { useEffect, useMemo, useState } from 'react'
import { CloudSun } from 'lucide-react'
import { fetchDevices, noiseFromDevice } from '../lib/quantum/calibration.js'

// Hardware Weather: run this lab on a real machine's calibration from today.
//
// One row: Ideal, then a tab per device. Picking a device hands the parent a
// noise object built from that device's per-qubit readout and gate errors,
// mapped onto the lab's logical qubits along the lowest-error chain. The
// chips underneath say which physical qubit each logical one became and what
// that qubit's numbers are, so "noise" stops being an abstract percentage.

const fmt = (x, d = 1) => (x == null ? '·' : Number(x).toFixed(d))
const pct = x => (x == null ? '·' : `${(x * 100).toFixed(x < 0.01 ? 2 : 1)}%`)

function dateLabel(iso, source) {
  if (!iso) return source === 'snapshot' ? 'saved calibration' : ''
  const d = new Date(iso)
  const day = d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
  const time = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  return source === 'snapshot' ? `snapshot · ${day}` : `calibrated ${day} ${time}`
}

export default function HardwareWeather({ numQubits, value, onChange }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchDevices().then(setData).catch(() => setError('Device calibration unavailable'))
  }, [])

  const selected = value?.device || null
  const device = useMemo(() => data?.devices.find(d => d.name === selected) || null, [data, selected])

  // Re-map when the register grows or shrinks so a new qubit gets real numbers.
  useEffect(() => {
    if (!device) return
    onChange(noiseFromDevice(device, numQubits))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numQubits, device?.name])

  if (error) return null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span className="section-eyebrow" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <CloudSun size={13} /> Device
        </span>
        <div className="cs-tabs">
          <button type="button" className={`cs-tab${!selected ? ' is-active' : ''}`} onClick={() => onChange(null)} title="A perfect machine">
            Ideal
          </button>
          {(data?.devices || []).map(d => (
            <button
              key={d.name}
              type="button"
              className={`cs-tab${selected === d.name ? ' is-active' : ''}`}
              onClick={() => onChange(noiseFromDevice(d, numQubits))}
              title={`${d.processor?.family || ''} ${d.processor?.revision || ''} · ${d.qubits} qubits · ${dateLabel(d.calibration_at, data.source)}`}
            >
              {d.name.replace(/^ibm_/, '')}
            </button>
          ))}
          {!data && <span className="cs-caption" style={{ margin: 0 }}>loading…</span>}
        </div>
        {device && (
          <span className="cs-caption" style={{ margin: 0 }}>
            {device.processor?.family} {device.processor?.revision} · {dateLabel(device.calibration_at, data.source)}
          </span>
        )}
      </div>

      {device && value?.perQubit && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {Object.entries(value.perQubit).map(([logical, q]) => (
            <span
              key={logical}
              className="font-mono"
              title={`Logical q${logical} runs on physical qubit ${q.phys}. T1 ${fmt(q.t1_us, 0)} µs · T2 ${fmt(q.t2_us, 0)} µs · readout error ${pct(q.readout)} · 1-qubit gate error ${pct(q.p1)}`}
              style={{ fontSize: 11, padding: '3px 8px', borderRadius: 999, border: '1px solid var(--border)', background: 'var(--surface-soft)', color: 'var(--text-secondary)' }}
            >
              q{logical}→Q{q.phys} · T1 {fmt(q.t1_us, 0)}µs · read {pct(q.readout)}
            </span>
          ))}
          {Object.entries(value.perPair || {}).map(([k, e]) => (
            <span
              key={k}
              className="font-mono"
              title={`2-qubit gate error between logical q${k.replace('-', ' and q')}`}
              style={{ fontSize: 11, padding: '3px 8px', borderRadius: 999, border: '1px solid var(--border)', background: 'var(--surface-soft)', color: 'var(--text-muted)' }}
            >
              q{k.replace('-', '-q')} · 2q {pct(e)}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
