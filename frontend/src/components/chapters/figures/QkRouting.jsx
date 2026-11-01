import { useState } from 'react'
import SettledReadout from './SettledReadout'
import QkCircuit from './QkCircuit.jsx'
import { GHZ_FAN, GHZ_CHAIN, routeOnLine, depth } from '../../../lib/programming/qasm.js'

/**
 * Fig. — routing on a line of three qubits, 0, 1 and 2.
 *
 * The device can only run a CX between neighbours: 0 with 1, and 1 with 2.
 * Two ways to write a three-qubit GHZ state are offered. The fan sends both
 * CX gates from qubit 0, so the second one, 0 with 2, is not between
 * neighbours and the router must add a SWAP, which costs three CX. The chain
 * passes the entanglement along, 0 to 1 then 1 to 2, and needs nothing added.
 * Both make the same state.
 */

const W = 260
const H = 70

export default function QkRouting() {
  const [which, setWhich] = useState('fan')
  const circ = which === 'fan' ? GHZ_FAN : GHZ_CHAIN
  const r = routeOnLine(circ)
  const far = circ.ops.filter((o) => o.name === 'cx' && Math.abs(o.qubits[0] - o.qubits[1]) > 1)

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="How the GHZ circuit is written">
        <button type="button" className={`fig-dm-chip${which === 'fan' ? ' is-on' : ''}`} aria-pressed={which === 'fan'} onClick={() => setWhich('fan')}>
          Fan: <code>cx(0, 1)</code>, <code>cx(0, 2)</code>
        </button>
        <button type="button" className={`fig-dm-chip${which === 'chain' ? ' is-on' : ''}`} aria-pressed={which === 'chain'} onClick={() => setWhich('chain')}>
          Chain: <code>cx(0, 1)</code>, <code>cx(1, 2)</code>
        </button>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ maxWidth: '16rem', width: '100%', display: 'block', margin: '0 auto' }}
        aria-label="The device: three qubits in a line, 0 to 1 to 2. Only neighbours are coupled.">
        <line x1="50" y1="30" x2="210" y2="30" stroke="var(--border-strong)" strokeWidth="3" />
        {[0, 1, 2].map((q) => (
          <g key={q}>
            <circle cx={50 + 80 * q} cy="30" r="15" fill="var(--surface-code)" stroke="var(--ch-accent)" strokeWidth="2" />
            <text x={50 + 80 * q} y="34" fontSize="12" textAnchor="middle" fill="var(--text-primary)" fontFamily="var(--font-mono)">{q}</text>
          </g>
        ))}
        {far.length > 0 && (
          <path d="M 50 50 Q 130 75 210 50" fill="none" stroke="var(--signal)" strokeDasharray="4 3" strokeWidth="2" />
        )}
        <text x="130" y="66" fontSize="9" textAnchor="middle" fill="var(--text-muted)">
          {far.length ? 'cx(0, 2) wants a link that is not there' : 'every CX is on a link'}
        </text>
      </svg>

      <QkCircuit circ={circ} label={`The ${which} circuit, before routing.`} maxWidth="16rem" />

      <p className="fig-dm-readout">
        <span>CX written: <b>{r.cx}</b></span>
        <span>SWAPs added: <b>{r.swaps}</b></span>
        <span>CX after routing: <b>{r.totalCx}</b></span>
        <span>Depth before: <b>{depth(circ)}</b></span>
      </p>
      <SettledReadout text={`${which === 'fan' ? 'Fan' : 'Chain'}: ${r.cx} CX written, ${r.swaps} SWAP added, ${r.totalCx} CX after routing.`} />
    </div>
  )
}
