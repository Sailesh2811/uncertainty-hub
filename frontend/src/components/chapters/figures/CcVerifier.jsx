import { useState } from 'react'
import {
  EXAMPLE_CNF, EXAMPLE_VARS, verify, bruteForce, assignmentOf, clauseLabel,
} from '../../../lib/quantum/complexityClasses.js'
import SettledReadout from './SettledReadout'

/**
 * Fig. - checking a certificate against searching for one.
 *
 * The formula is lib/quantum/complexityClasses.js EXAMPLE_CNF: four variables,
 * seven clauses, two satisfying assignments. Toggling the variables runs the
 * verifier, one pass over the clauses. The grid shows all sixteen
 * assignments; pressing Search runs brute force over them in order and counts
 * the literals it reads.
 */

const N = EXAMPLE_VARS
const CELL = 30
const GAP = 4
const W = 8 * (CELL + GAP) + 8
const H = 2 * (CELL + GAP) + 26
const search = bruteForce(EXAMPLE_CNF, N)

export default function CcVerifier() {
  const [a, setA] = useState(0)
  const [searched, setSearched] = useState(false)
  const assignment = assignmentOf(a, N)
  const r = verify(EXAMPLE_CNF, assignment)
  const flip = (v) => setA((x) => x ^ (1 << v))
  const label = assignment.map((b, i) => `x${i + 1} = ${b ? 1 : 0}`).join(', ')

  return (
    <div className="fig-dm-panel">
      <div className="fig-dm-row" role="group" aria-label="Candidate assignment">
        {assignment.map((b, v) => (
          <button key={v} type="button" className={`fig-dm-chip${b ? ' is-on' : ''}`} aria-pressed={b} onClick={() => flip(v)}>
            x{v + 1} = {b ? 1 : 0}
          </button>
        ))}
        <button type="button" className="fig-dm-chip" onClick={() => setSearched(true)} disabled={searched}>
          {searched ? 'Searched all 16' : 'Search all 16'}
        </button>
      </div>

      <ol style={{ margin: 0, paddingLeft: '1.4rem', fontFamily: 'var(--font-mono)', fontSize: 'var(--text-2xs)' }}>
        {EXAMPLE_CNF.map((c, i) => {
          const bad = r.failed.includes(i)
          return (
            <li key={i} style={{ color: bad ? 'var(--text-primary)' : 'var(--text-muted)', fontWeight: bad ? 600 : 400 }}>
              {clauseLabel(c)} {bad ? 'fails' : 'holds'}
            </li>
          )
        })}
      </ol>

      <svg viewBox={`0 0 ${W} ${H}`} role="img" style={{ width: '100%', maxWidth: '20rem', display: 'block', margin: '0 auto' }}
        aria-label={`All sixteen assignments. The current one is number ${a + 1}.${searched ? ` Search found the satisfying ones at numbers ${search.satisfying.map((s) => s + 1).join(' and ')}.` : ''}`}>
        {Array.from({ length: 16 }, (_, i) => {
          const x = 4 + (i % 8) * (CELL + GAP)
          const y = 4 + Math.floor(i / 8) * (CELL + GAP)
          const sat = searched && search.satisfying.includes(i)
          return (
            <g key={i}>
              <rect x={x} y={y} width={CELL} height={CELL} rx="3"
                fill={sat ? 'var(--ch-accent)' : 'var(--surface-soft)'}
                stroke={i === a ? 'var(--text-primary)' : 'var(--border)'} strokeWidth={i === a ? 2 : 1} />
              <text x={x + CELL / 2} y={y + CELL / 2 + 4} fontSize="9" textAnchor="middle"
                fill={sat ? 'var(--on-accent)' : 'var(--text-muted)'}>{i + 1}</text>
            </g>
          )
        })}
        <text x={4} y={H - 6} fontSize="9" fill="var(--text-muted)">
          {searched ? `brute force read ${search.reads} literals; first hit at assignment ${search.firstAt}` : 'assignment number = 1 + x1 + 2·x2 + 4·x3 + 8·x4'}
        </text>
      </svg>

      <p className="fig-dm-readout">
        <span>Verifier read <b>{r.reads}</b> literals</span>
        <span>{r.ok ? <b>Satisfies every clause</b> : <>Fails clause <b>{r.failed.map((f) => f + 1).join(', ')}</b></>}</span>
      </p>
      <SettledReadout text={`${label}: the verifier read ${r.reads} literals. ${r.ok ? 'It satisfies the formula.' : `It fails clause ${r.failed.map((f) => f + 1).join(', ')}.`}`} />
    </div>
  )
}
