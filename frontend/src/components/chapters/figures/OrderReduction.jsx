import { useState } from 'react'
import { TARGETS, baseCensus, coprimes, reductionChain } from './shor.js'

/**
 * Fig. - the whole of the factoring, done classically, with the period handed
 * to it as a given.
 *
 * This figure exists to remove a misconception before the quantum part starts.
 * A reader who meets Shor's algorithm as "the quantum factoring algorithm"
 * will spend the rest of the chapter looking for the step where a quantum
 * computer factors something, and there is no such step. Every line here is
 * ordinary arithmetic, and only one of them is expensive.
 *
 * The failure rows matter as much as the successful ones. Choose a = 4 with
 * N = 21 and the order is 3, which is odd, and the chain stops. Choose a = 14
 * with N = 15 and a^(r/2) comes back as -1, and the chain stops again. Neither
 * is a bug and neither is rare, which is why the algorithm is written as a
 * loop over random bases and why the census underneath is worth reading.
 */
export default function OrderReduction() {
  const [N, setN] = useState(15)
  const [a, setA] = useState(7)

  const bases = coprimes(N)
  const base = bases.includes(a) ? a : bases[0]
  const { rows, factors } = reductionChain(N, base)
  const census = baseCensus(N)

  return (
    <div className="fig12-panel fig-shor-reduce">
      <div className="fig12-chips" role="group" aria-label="Number to factor">
        {TARGETS.map((value) => (
          <button
            key={value}
            type="button"
            className={`fig12-chip${value === N ? ' is-active' : ''}`}
            onClick={() => { setN(value); setA(coprimes(value)[0]) }}
          >
            N = {value}
          </button>
        ))}
      </div>

      <p className="fig12-label">Base a, picked at random in a real run</p>
      <div className="fig12-chips" role="group" aria-label="Base a">
        {bases.map((value) => (
          <button
            key={value}
            type="button"
            className={`fig12-chip${value === base ? ' is-active' : ''}`}
            onClick={() => setA(value)}
          >
            {value}
          </button>
        ))}
      </div>

      <ol className="fig-shor-chain">
        {rows.map((row) => (
          <li key={row.id} className={row.holds ? 'is-ok' : 'is-stop'}>
            <span className="fig-shor-chain-label">{row.label}</span>
            <span className="fig-shor-chain-value">{row.value}</span>
            <p className="fig-shor-chain-note">{row.note}</p>
          </li>
        ))}
      </ol>

      <p className={`fig12-verdict${factors ? ' is-on' : ' is-warn'}`}>
        {factors
          ? `${N} = ${factors[0]} times ${factors[1]}. Every line above is arithmetic a pocket calculator can do, apart from the order, which is the one line a quantum computer is for.`
          : `This base fails, and failing is cheap. Pick another one and start again. Nothing about the failure depends on the quantum computer, which found the order correctly.`}
      </p>

      <dl className="fig12-readout">
        <div>
          <dt>Bases coprime to N</dt>
          <dd>{census.total}</dd>
        </div>
        <div>
          <dt>Bases that lead to factors</dt>
          <dd className="is-key">{census.good}</dd>
        </div>
        <div>
          <dt>Chance a random base works</dt>
          <dd>{(census.share * 100).toFixed(0)} percent</dd>
        </div>
        <div>
          <dt>Expected tries</dt>
          <dd>{census.share ? (1 / census.share).toFixed(1) : 'never'}</dd>
        </div>
      </dl>

      <p className="fig12-note">
        For numbers with two prime factors the share of useful bases is at
        least one half, whatever the number is. That bound is what makes the
        loop terminate quickly, and it is a theorem about integers with nothing
        quantum in it.
      </p>
    </div>
  )
}
