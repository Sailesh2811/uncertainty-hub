import { useState } from 'react'
import { JOINTS, infoSummary } from '../../../lib/info/shannon.js'
import { ShChips } from './ShControls.jsx'
import ShInfoBars from './ShInfoBars.jsx'
import { bits } from './shShared.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - joint and conditional entropy, and the chain rule.
 *
 * A joint table of two bits X (rows) and Y (columns), and the bar that splits
 * H(X, Y) into H(Y) and the rest, H(X | Y). The chain rule says the pieces
 * add: H(X, Y) = H(Y) + H(X | Y).
 */

const KEYS = ['independent', 'weather', 'copy']

export default function ShChain() {
  const [key, setKey] = useState('weather')
  const t = JOINTS[key].table
  const sm = infoSummary(t)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-controls">
        <ShChips label="Joint table" options={KEYS.map((k) => [k, JOINTS[k].label])} value={key} onChange={setKey} />
      </div>
      <table className="fig-dm-table" aria-label="Joint distribution of X and Y" style={{ margin: '0 auto', fontFamily: 'var(--font-mono)', fontSize: 13 }}>
        <thead>
          <tr><th scope="col" /><th scope="col">Y = 0</th><th scope="col">Y = 1</th></tr>
        </thead>
        <tbody>
          {t.map((r, i) => (
            <tr key={i}>
              <th scope="row">X = {i}</th>
              {r.map((v, j) => <td key={j} style={{ padding: '2px 10px', textAlign: 'right' }}>{v.toFixed(2)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <ShInfoBars summary={sm} />
      <p className="fig-dm-readout">
        <span>H(X, Y): <b>{bits(sm.hxy)}</b></span>
        <span>H(Y): <b>{bits(sm.hy)}</b></span>
        <span>H(X | Y): <b>{bits(sm.hxGivenY)}</b></span>
      </p>
      <SettledReadout text={`${JOINTS[key].label}: H(X, Y) ${bits(sm.hxy)} equals H(Y) ${bits(sm.hy)} plus H(X | Y) ${bits(sm.hxGivenY)}.`} />
    </div>
  )
}
