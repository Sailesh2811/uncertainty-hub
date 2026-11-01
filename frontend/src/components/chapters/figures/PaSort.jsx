import { useState } from 'react'
import { SORT_INPUTS, insertionSort, mergeSort, worstSteps } from '../../../lib/programming/algorithms.js'
import SettledReadout from './SettledReadout'
import { svgStyle } from './deShared.js'
import { Chips } from './snShared.jsx'

/**
 * Fig. comparisons made by insertion sort and merge sort.
 *
 * Choose a length (8 or 16) and an input: already sorted, reversed, or a fixed
 * shuffle. The input is drawn as bars of its values; the two counts are the
 * comparisons each function in the chapter makes on it, beside the worst case
 * for that length.
 */

const W = 260
const H = 90

export default function PaSort() {
  const [n, setN] = useState(8)
  const [kind, setKind] = useState('shuffled')
  const input = SORT_INPUTS[n][kind]
  const ins = insertionSort(input)
  const mer = mergeSort(input)
  const worst = worstSteps(n)
  const bw = (W - 20) / n

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <Chips label="Length" value={n} onChange={setN} options={[{ value: 8, label: '8 items' }, { value: 16, label: '16 items' }]} />
        <Chips label="Input" value={kind} onChange={setKind}
          options={[{ value: 'sorted', label: 'Sorted' }, { value: 'reversed', label: 'Reversed' }, { value: 'shuffled', label: 'Shuffled' }]} />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={svgStyle(18)} role="img" aria-label={`Input ${input.join(', ')}.`}>
        {input.map((v, i) => (
          <rect key={i} x={10 + i * bw + 1} y={H - 8 - (v / n) * (H - 16)} width={bw - 2} height={(v / n) * (H - 16)}
            fill="var(--ch-accent)" opacity="0.8" />
        ))}
        <line x1="10" y1={H - 8} x2={W - 10} y2={H - 8} stroke="var(--border-strong)" />
      </svg>
      <p className="fig-dm-readout"><code>[{input.join(', ')}]</code></p>

      <p className="fig-dm-readout">
        <span><code>insertion_sort</code>: <b>{ins.comparisons}</b> (worst {worst.insertion})</span>
        <span><code>merge_sort</code>: <b>{mer.comparisons}</b> (worst {worst.merge})</span>
      </p>
      <SettledReadout text={`${n} items, ${kind}: insertion sort ${ins.comparisons} comparisons, merge sort ${mer.comparisons}.`} />
    </div>
  )
}
