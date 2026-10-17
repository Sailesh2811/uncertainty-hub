import { MODALITIES, opsPerLifetime } from './modalities.js'

/**
 * Fig. — The scorecard, five criteria, no winner.
 *
 * Each row is one thing a machine needs and each cell is a rank among the
 * platforms, 1 best. The point is the shape of each column: no
 * platform is first in more than two rows, and the platform that leads
 * fidelity trails speed by a factor of a thousand. This is why five
 * companies can each be right that theirs is the way.
 */
const ROWS = [
  { k: 'Gate speed', v: (m) => (m.gate2 ? -m.gate2 : null), fmt: (m) => (m.gate2 ? human(m.gate2) : 'n/a') },
  { k: 'Coherence', v: (m) => m.t2, fmt: (m) => (m.t2 ? human(m.t2) : 'none idle') },
  { k: 'Gates per lifetime', v: (m) => opsPerLifetime(m), fmt: (m) => { const n = opsPerLifetime(m); return n ? `~10^${Math.round(Math.log10(n))}` : 'n/a' } },
  { k: '2 qubit fidelity', v: (m) => m.fid2, fmt: (m) => (m.fid2 ? `${(m.fid2 * 100).toFixed(1)}%` : 'probabilistic') },
  { k: 'Qubits today', v: (m) => ({ transmon: 4, ion: 2, atom: 5, photon: 3, spin: 1, nv: 0, topo: null })[m.key], fmt: (m) => m.scale.split(' ').slice(0, 2).join(' ') },
]

function human(s) {
  if (s >= 3600) return `${(s / 3600).toFixed(0)} h`
  if (s >= 1) return `${s.toFixed(0)} s`
  if (s >= 1e-3) return `${(s * 1e3).toFixed(0)} ms`
  if (s >= 1e-6) return `${(s * 1e6).toFixed(0)} µs`
  return `${(s * 1e9).toFixed(0)} ns`
}

function ranks(row) {
  const vals = MODALITIES.map((m) => ({ key: m.key, v: row.v(m) }))
  const sorted = vals.filter((x) => x.v != null).sort((a, b) => b.v - a.v)
  const out = {}
  sorted.forEach((x, i) => { out[x.key] = i + 1 })
  return out
}

export default function Scorecard() {
  const tone = (r) => (r == null ? 'var(--surface-muted)' : r === 1 ? 'var(--accent)' : r === 2 ? 'rgba(var(--accent-rgb),0.55)' : r === 3 ? 'rgba(var(--accent-rgb),0.3)' : 'var(--surface-muted)')
  const ink = (r) => (r === 1 || r === 2 ? 'var(--text-inverse)' : 'var(--text-secondary)')

  return (
    // Focusable because the table scrolls sideways on a phone (WCAG 2.1.1).
    <div style={{ overflowX: 'auto' }} tabIndex={0} role="group" aria-label="Platform scorecard, scrolls sideways">
      <table style={{ borderCollapse: 'separate', borderSpacing: 4, width: '100%', fontSize: 12 }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left', fontSize: 10.5, letterSpacing: '0.08em', color: 'var(--text-muted)', fontWeight: 700, padding: '0 4px 4px' }}>CRITERION</th>
            {MODALITIES.map((m) => (
              <th key={m.key} style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--text-primary)', padding: '0 4px 4px' }}>{m.short}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => {
            const r = ranks(row)
            return (
              <tr key={row.k}>
                <td style={{ fontWeight: 700, color: 'var(--text-secondary)', padding: '0 4px', whiteSpace: 'nowrap' }}>{row.k}</td>
                {MODALITIES.map((m) => (
                  <td key={m.key} style={{ textAlign: 'center', padding: '7px 4px', borderRadius: 7, background: tone(r[m.key]), color: ink(r[m.key]) }} title={`${m.name}: ${row.fmt(m)}`}>
                    <span className="font-mono" style={{ fontWeight: 800, fontSize: 13 }}>{r[m.key] ?? '·'}</span>
                    <br />
                    <span style={{ fontSize: 10, opacity: 0.9 }}>{row.fmt(m)}</span>
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
      <p style={{ margin: '8px 0 0', fontSize: 11.5, color: 'var(--text-muted)' }}>
        Rank among the seven, 1 is best. A dot means the number does not apply, or does not exist yet. Order of magnitude figures for 2023 to 2026 devices; the ranking is stable even where a single number is not.
      </p>
    </div>
  )
}
