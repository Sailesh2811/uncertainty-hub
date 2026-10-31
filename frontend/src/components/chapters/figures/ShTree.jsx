import { useState } from 'react'
import { SOURCES, SYMBOLS, entropy, averageQuestions, huffmanLengths } from '../../../lib/info/shannon.js'
import { ShChips } from './ShControls.jsx'
import ShTreeDiagram from './ShTreeDiagram.jsx'
import { bits } from './shShared.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - the best question tree, and how close it gets to H.
 *
 * Huffman's tree for four symbols a to d: each cyan dot is one yes or no
 * question. The readout compares the average number of questions with the
 * entropy. They agree when every probability is a power of ½; otherwise the
 * tree needs a little more, never as much as one extra question.
 */

const KEYS = ['fair', 'dyadic', 'skewed']

export default function ShTree() {
  const [key, setKey] = useState('dyadic')
  const p = SOURCES[key].p
  const h = entropy(p)
  const L = averageQuestions(p)
  const lens = huffmanLengths(p)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <ShChips label="Source" options={KEYS.map((k) => [k, SOURCES[k].label])} value={key} onChange={setKey} />
      </div>
      <ShTreeDiagram probs={p} symbols={SYMBOLS} />
      <p className="fig-dm-readout">
        <span>Questions per symbol: <b>{SYMBOLS.map((sym, i) => `${sym} ${lens[i]}`).join(', ')}</b></span>
        <span>Average questions: <b>{bits(L)}</b></span>
        <span>Entropy H: <b>{bits(h)}</b></span>
      </p>
      <SettledReadout text={`${SOURCES[key].label}: ${bits(L)} questions on average against H = ${bits(h)} bits.`} />
    </div>
  )
}
