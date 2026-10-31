import { useState } from 'react'
import { hamEncode, hamSyndrome, hamDecode, str } from '../../../lib/pqc/codeHash.js'
import { svgStyle } from './deShared.js'
import OsSlider from './OsSlider.jsx'
import ChBitGrid from './ChBitGrid.jsx'
import SettledReadout from './SettledReadout.jsx'

/**
 * Fig. - the owner's shortcut: Hamming [7,4] syndrome decoding.
 *
 * The data 1101 encoded into 7 bits; a slider flips one position (or none).
 * The three parity checks, read as a binary number, name the flipped
 * position, so decoding costs three checks instead of a search.
 */

const DATA = [1, 1, 0, 1]
const W = 230
const H = 70

export default function ChSyndrome() {
  const [flip, setFlip] = useState(5)
  const word = hamEncode(3, DATA)
  const recv = [...word]
  if (flip) recv[flip - 1] ^= 1
  const s = hamSyndrome(3, recv)
  const dec = hamDecode(3, recv)
  const x0 = 30

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <OsSlider label="Flipped position" value={flip} min={0} max={7} step={1} onChange={setFlip} aria="Flipped position, 0 for none"
          show={(v) => (v ? String(v) : 'none')} />
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(18)} role="img"
        aria-label={`Codeword ${str(word)}, received ${str(recv)}. The syndrome is ${s}, so the decoder ${s ? `flips position ${s}` : 'changes nothing'} and reads ${str(dec.data)}.`}>
        {[1, 2, 3, 4, 5, 6, 7].map((p) => (
          <text key={p} x={x0 + (p - 1) * 22 + 8} y="10" fontSize="8" textAnchor="middle" fill="var(--text-muted)">{p}</text>
        ))}
        <text x="0" y="26" fontSize="8" fill="var(--text-secondary)">sent</text>
        <ChBitGrid rows={[word]} x={x0} y={16} cell={16} gap={6} />
        <text x="0" y="52" fontSize="8" fill="var(--text-secondary)">read</text>
        <ChBitGrid rows={[recv]} x={x0} y={42} cell={16} gap={6} mark={(i, j) => flip === j + 1} />
      </svg>
      <p className="fig-dm-readout">
        <span>Syndrome: <b>{s.toString(2).padStart(3, '0')}</b> = <b>{s}</b></span>
        <span>Decoded data: <b>{str(dec.data)}</b></span>
      </p>
      <SettledReadout text={`Syndrome ${s}. Decoded data ${str(dec.data)}.`} />
    </div>
  )
}
