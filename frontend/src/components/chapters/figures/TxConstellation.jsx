import { useState } from 'react'
import { constellation } from '../../../lib/comm/transmitters.js'
import { Chips } from './snShared.jsx'
import { num } from './nlShared.js'
import TxIq from './TxIq.jsx'

/**
 * Fig. - Constellations in the I-Q plane.
 *
 * Each format's symbols, scaled to average energy 1, with their Gray labels:
 * nearest neighbours differ in one bit. More points carry more bits per
 * symbol but sit closer together: the minimum distance falls from 2 for BPSK
 * to 0.309 for 64-QAM.
 */

const KEYS = [['ook', 'OOK'], ['bpsk', 'BPSK'], ['qpsk', 'QPSK'], ['qam16', '16-QAM'], ['qam64', '64-QAM']]

export default function TxConstellation() {
  const [key, setKey] = useState('qam16')
  const c = constellation(key)
  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Format" options={KEYS.map(([k, l]) => ({ value: k, label: l }))} value={key} onChange={setKey} />
      </div>
      <TxIq points={c.points} labels={c.M <= 16} span={key === 'ook' ? 1.6 : 1.4}
        ariaLabel={`${c.name}: ${c.M} points, ${c.bits} bits per symbol, minimum distance ${num(c.dmin, 3)} at average energy 1.`} />
      <p className="fig-dm-readout">
        <span>Points: <b>{c.M}</b></span>
        <span>Bits per symbol: <b>{c.bits}</b></span>
        <span>Minimum distance: <b>{num(c.dmin, 3)}</b></span>
      </p>
    </div>
  )
}
