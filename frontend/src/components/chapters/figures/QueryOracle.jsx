import { useState } from 'react'
import SettledReadout from './SettledReadout'
import { bits, bitOracle } from '../../../lib/quantum/queryComplexity.js'

/**
 * Fig. - the oracle as a box you pay to open.
 *
 * A hidden two-bit function f. Each click on an input row is one call of
 * U_f|x⟩|y⟩ = |x⟩|y ⊕ f(x)⟩ and costs one query. The counter is the only
 * cost the query model keeps. Revealing f shows the whole table, which a
 * query algorithm never gets to see.
 */

const FUNCS = [
  { id: 'and', label: 'AND', f: (x) => (x === 3 ? 1 : 0) },
  { id: 'xor', label: 'XOR', f: (x) => ((x >> 1) ^ (x & 1)) },
  { id: 'first', label: 'first bit', f: (x) => x >> 1 },
  { id: 'one', label: 'constant 1', f: () => 1 },
]

export default function QueryOracle() {
  const [fid, setFid] = useState('and')
  const [y, setY] = useState(0)
  const [asked, setAsked] = useState([])
  const [reveal, setReveal] = useState(false)
  const { f, label } = FUNCS.find((x) => x.id === fid)

  const pick = (id) => { setFid(id); setAsked([]) }
  const ask = (x) => setAsked((a) => [...a, x])
  const known = new Set(asked)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <div className="fig-dm-row" role="group" aria-label="Hidden function">
          {FUNCS.map((x) => (
            <button key={x.id} type="button" className={`fig-dm-chip${fid === x.id ? ' is-on' : ''}`} aria-pressed={fid === x.id} onClick={() => pick(x.id)}>
              f = {reveal ? x.label : '?'}{reveal ? '' : ` (${FUNCS.indexOf(x) + 1})`}
            </button>
          ))}
        </div>
        <div className="fig-dm-row" role="group" aria-label="Target bit y">
          {[0, 1].map((v) => (
            <button key={v} type="button" className={`fig-dm-chip${y === v ? ' is-on' : ''}`} aria-pressed={y === v} onClick={() => setY(v)}>
              y = {v}
            </button>
          ))}
          <button type="button" className={`fig-dm-chip${reveal ? ' is-on' : ''}`} aria-pressed={reveal} onClick={() => setReveal((r) => !r)}>
            Reveal f
          </button>
          <button type="button" className="fig-dm-chip" onClick={() => setAsked([])}>Reset count</button>
        </div>
      </div>

      <table className="fig-dm-note" style={{ borderCollapse: 'collapse', margin: '0 auto', fontVariantNumeric: 'tabular-nums' }}>
        <thead>
          <tr>
            <th scope="col" style={{ padding: '4px 10px', textAlign: 'left' }}>Input |x⟩|y⟩</th>
            <th scope="col" style={{ padding: '4px 10px', textAlign: 'left' }}>Output |x⟩|y ⊕ f(x)⟩</th>
            <th scope="col" style={{ padding: '4px 10px' }}><span className="sr-only">Query</span></th>
          </tr>
        </thead>
        <tbody>
          {[0, 1, 2, 3].map((x) => {
            const out = bitOracle(f, x, y)
            const show = reveal || known.has(x)
            return (
              <tr key={x} style={{ borderTop: '1px solid var(--border)' }}>
                <td style={{ padding: '4px 10px' }}>|{bits(x, 2)}⟩|{y}⟩</td>
                <td style={{ padding: '4px 10px', color: show ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                  {show ? `|${bits(out.x, 2)}⟩|${out.y}⟩` : 'not asked'}
                </td>
                <td style={{ padding: '4px 10px' }}>
                  <button type="button" className="fig-dm-chip" onClick={() => ask(x)} aria-label={`Query the oracle on x = ${bits(x, 2)}`}>
                    Query
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      <p className="fig-dm-readout">
        <span>Queries used: <b>{asked.length}</b></span>
        <span>Inputs seen: <b>{known.size} of 4</b></span>
        {reveal && <span>f is <b>{label}</b></span>}
      </p>
      <SettledReadout text={`${asked.length} queries used, ${known.size} of 4 inputs seen.`} />
    </div>
  )
}
