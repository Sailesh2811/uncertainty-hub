import { useState } from 'react'
import { LANDSCAPE } from '../../../lib/quantum/dequantization.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - where the line is drawn today.
 *
 * Six problems in two columns: the ones whose exponential speedup was
 * dequantized (low rank, classical data, sampling access) and the ones that
 * no known dequantization reaches (sparse high rank, local dynamics, quantum
 * data). Pick one to read the result it rests on. The text is the literature's
 * claim, stated with its conditions; nothing here is computed.
 */

export default function DeqLandscape() {
  const [pick, setPick] = useState('rec')
  const item = LANDSCAPE.find((x) => x.id === pick)
  const col = (status, title) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
      <p className="fig-dm-grid-title">{title}</p>
      {LANDSCAPE.filter((x) => x.status === status).map((x) => (
        <button key={x.id} type="button" className={`fig-dm-chip${x.id === pick ? ' is-on' : ''}`} aria-pressed={x.id === pick}
          onClick={() => setPick(x.id)} style={{ textAlign: 'left' }}>
          {x.label}
        </button>
      ))}
    </div>
  )

  return (
    <div className="fig-dm-panel">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(12rem, 1fr))', gap: 14, maxWidth: '30rem', marginInline: 'auto', width: '100%' }}>
        {col('dequantized', 'Dequantized: classical within a polynomial')}
        {col('not', 'No dequantization known')}
      </div>
      <p className="fig-dm-readout">
        <span>Input: <b>{item.input}</b></span>
        <span>Status: <b>{item.status === 'dequantized' ? 'dequantized' : 'no dequantization known'}</b></span>
      </p>
      <p className="fig-dm-note">{item.note}</p>
      <SettledReadout text={`${item.label}. ${item.note}`} />
    </div>
  )
}
