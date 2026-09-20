import { useState } from 'react'
import { MODALITIES } from './modalities.js'

/**
 * Fig. — Five platforms, three questions each.
 *
 * Every qubit technology answers the same three questions: what physical
 * thing holds the two levels, how do you push it, how do you read it. The
 * cards keep the questions in the same place on every card so the reader
 * compares answers rather than reading five unrelated descriptions.
 */
export default function ModalityCards() {
  const [key, setKey] = useState('transmon')
  const m = MODALITIES.find((x) => x.key === key)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {MODALITIES.map((x) => (
          <button
            key={x.key}
            type="button"
            aria-pressed={x.key === key}
            onClick={() => setKey(x.key)}
            style={{
              padding: '6px 12px', borderRadius: 9, cursor: 'pointer', fontSize: 12.5, fontWeight: 700,
              border: `1px solid ${x.key === key ? 'var(--accent)' : 'var(--border)'}`,
              background: x.key === key ? 'rgba(var(--accent-rgb),.12)' : 'var(--surface-soft)',
              color: x.key === key ? 'var(--accent-strong)' : 'var(--text-secondary)',
            }}
          >{x.short}</button>
        ))}
      </div>

      <div style={{ borderRadius: 12, border: '1px solid var(--border)', background: 'var(--surface-soft)', padding: '14px 16px' }}>
        <p style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 800, color: 'var(--text-primary)' }}>{m.name}</p>
        <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: '6px 14px', fontSize: 12.5, lineHeight: 1.55 }}>
          {[
            ['The qubit', m.qubit],
            ['How you push it', m.control],
            ['How you read it', m.readout],
            ['How many', m.scale],
            ['Who talks to whom', m.connectivity],
            ['Built by', m.who],
          ].map(([k, v]) => (
            <div key={k} style={{ display: 'contents' }}>
              <dt style={{ fontWeight: 700, color: 'var(--text-muted)', fontSize: 11, letterSpacing: '0.06em', textTransform: 'uppercase', paddingTop: 2 }}>{k}</dt>
              <dd style={{ margin: 0, color: 'var(--text-primary)' }}>{v}</dd>
            </div>
          ))}
        </dl>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 12 }}>
          <div style={{ padding: '8px 10px', borderRadius: 9, background: 'rgba(var(--accent-rgb),0.06)', border: '1px solid rgba(var(--accent-rgb),0.2)' }}>
            <p style={{ margin: '0 0 3px', fontSize: 10.5, fontWeight: 800, letterSpacing: '0.08em', color: 'var(--accent-strong)' }}>STRONG</p>
            <p style={{ margin: 0, fontSize: 12, color: 'var(--text-primary)' }}>{m.plus}</p>
          </div>
          <div style={{ padding: '8px 10px', borderRadius: 9, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
            <p style={{ margin: '0 0 3px', fontSize: 10.5, fontWeight: 800, letterSpacing: '0.08em', color: 'var(--text-secondary)' }}>WEAK</p>
            <p style={{ margin: 0, fontSize: 12, color: 'var(--text-primary)' }}>{m.minus}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
