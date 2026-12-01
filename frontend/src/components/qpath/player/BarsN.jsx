import { meanOf, patternsN, qubitsOf } from '../../../lib/qpathMany'
import SignedBars from './SignedBars'

// The signed bars of an n-qubit state from lib/qpathMany.js, one per
// pattern. `measured` lights one pattern (an index or a string), `marked`
// outlines the patterns an oracle has flipped, and `mean` draws the
// average line for the diffusion step.

export default function BarsN({ state, measured = null, marked = [], mean = false, label = 'The qubits', showChance = true }) {
  const n = qubitsOf(state)
  const names = patternsN(n)
  const measuredIndex = typeof measured === 'string' ? parseInt(measured, 2) : measured
  const markedSet = new Set(marked.map((m) => (typeof m === 'string' ? parseInt(m, 2) : m)))
  return (
    <SignedBars
      label={label}
      showChance={showChance}
      mean={mean ? meanOf(state) : null}
      items={names.map((p, i) => ({ key: p, value: state[i], measured: measuredIndex === i, marked: markedSet.has(i) }))}
    />
  )
}
