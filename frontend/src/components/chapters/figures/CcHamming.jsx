import { useState } from 'react'
import { DATA_POS, PARITY_POS, checkedBy, hammingDecode, hammingEncode, strOf } from '../../../lib/info/coding.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the Hamming [7,4] code, one bit flip at a time.
 *
 * Top: the four data bits; press one to change it. Middle: the seven bit
 * codeword at positions 1 to 7, parity bits at 1, 2 and 4. Press a position
 * to flip that bit in the channel. Bottom: the three parity checks on the
 * received word and the syndrome s4 s2 s1, which names the flipped position
 * in binary, and the data read after correcting it.
 */

const cell = (on, kind) => ({
  width: 34,
  height: 34,
  borderRadius: 4,
  border: `1px solid ${kind === 'flip' ? 'var(--signal)' : 'var(--border-strong)'}`,
  background: kind === 'flip' ? 'var(--signal)' : kind === 'parity' ? 'var(--surface-muted)' : 'var(--surface-soft)',
  color: kind === 'flip' ? 'var(--on-accent)' : 'var(--text-primary)',
  fontFamily: 'var(--font-mono)',
  fontSize: 14,
  cursor: 'pointer',
  opacity: on === null ? 0.5 : 1,
})

export default function CcHamming() {
  const [data, setData] = useState([1, 0, 1, 1])
  const [flip, setFlip] = useState(5)
  const sent = hammingEncode(data)
  const recv = sent.map((b, i) => (i + 1 === flip ? b ^ 1 : b))
  const dec = hammingDecode(recv)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Data bits">
        <span style={{ minWidth: 70 }}>Data</span>
        {data.map((b, i) => (
          <button key={i} type="button" style={cell(b, 'data')} aria-label={`Data bit ${i + 1}, now ${b}`}
            onClick={() => setData(data.map((x, j) => (j === i ? x ^ 1 : x)))}>{b}</button>
        ))}
      </div>
      <div className="fig-dm-row" role="group" aria-label="Received word: press a position to flip it">
        <span style={{ minWidth: 70 }}>Received</span>
        {recv.map((b, i) => (
          <button key={i} type="button" style={cell(b, i + 1 === flip ? 'flip' : PARITY_POS.includes(i + 1) ? 'parity' : 'data')}
            aria-pressed={i + 1 === flip} aria-label={`Position ${i + 1}${PARITY_POS.includes(i + 1) ? ', parity' : ''}, ${b}`}
            onClick={() => setFlip(flip === i + 1 ? 0 : i + 1)}>{b}</button>
        ))}
      </div>
      <p className="fig-dm-note" style={{ margin: 0 }}>
        Positions 1 to 7, left to right. Shaded: parity bits at 1, 2 and 4. Cyan: the bit the channel flipped. Press it again for no error.
      </p>

      <p className="fig-dm-readout">
        {PARITY_POS.map((pb) => (
          <span key={pb}>Check {pb} on {checkedBy(pb).join(', ')}: <b>{checkedBy(pb).reduce((x, i) => x ^ recv[i - 1], 0)}</b></span>
        ))}
      </p>
      <p className="fig-dm-readout">
        <span>Sent: <b>{strOf(sent)}</b></span>
        <span>Syndrome: <b>{dec.syndrome.toString(2).padStart(3, '0')} = {dec.syndrome}</b></span>
        <span>Data read: <b>{strOf(dec.data)}</b></span>
        <span>Data bits at: <b>{DATA_POS.join(', ')}</b></span>
      </p>
      <SettledReadout text={`Data ${strOf(data)}, sent ${strOf(sent)}, received ${strOf(recv)}. Syndrome ${dec.syndrome}. Data read ${strOf(dec.data)}.`} />
    </div>
  )
}
