import { useState } from 'react'
import { TRIANGLE, costTable, maxCut } from './qaoa.js'

/**
 * Fig. — a bitstring, drawn as a coloring of the graph.
 *
 * The cost Hamiltonian is an abstraction on top of something a reader can
 * just look at: a bitstring is a two-coloring of the graph's nodes, and the
 * cost is how many edges join two different colors. This figure makes that
 * literal rather than describing it. Selecting a row colors the triangle and
 * marks each edge as cut or not, so "the cost Hamiltonian's eigenvalue on
 * this basis state" and "count the edges with mismatched colors" are visibly
 * the same number before either phrase is trusted.
 *
 * The triangle is used here rather than the single edge because it is the
 * smallest graph where the table is worth reading: two colors can satisfy at
 * most two of the three edges, and every row below makes that visible rather
 * than asserted.
 */

const POS = [
  { x: 90, y: 20 },
  { x: 20, y: 130 },
  { x: 160, y: 130 },
]

const ROWS = costTable(TRIANGLE)
const BEST = maxCut(TRIANGLE)

export default function QaoaCostTable() {
  const [index, setIndex] = useState(3) // '011'
  const row = ROWS[index]
  const bits = Array.from({ length: TRIANGLE.n }, (_, q) => (index >> q) & 1)

  return (
    <div className="fig12-panel fig-qaoa-cost">
      <div className="fig-qaoa-cost-layout">
        <svg viewBox="0 0 180 150" role="img" aria-label="The triangle graph, colored by the selected bitstring, with cut edges marked">
          {TRIANGLE.edges.map(([i, j]) => {
            const cut = bits[i] !== bits[j]
            return (
              <line
                key={`${i}-${j}`}
                className={`fig-qaoa-edge${cut ? ' is-cut' : ''}`}
                x1={POS[i].x} y1={POS[i].y} x2={POS[j].x} y2={POS[j].y}
              />
            )
          })}
          {POS.map((p, q) => (
            <g key={q}>
              <circle className={`fig-qaoa-node${bits[q] ? ' is-one' : ''}`} cx={p.x} cy={p.y} r="16" />
              <text className="fig-qaoa-node-label" x={p.x} y={p.y + 4} textAnchor="middle">q{q}</text>
            </g>
          ))}
        </svg>

        <table className="fig12-table fig-qaoa-cost-table">
          <thead>
            <tr><th>Bitstring</th><th>Cut edges</th></tr>
          </thead>
          <tbody>
            {ROWS.map((r, i) => (
              <tr key={r.label} className={i === index ? 'is-current' : ''}>
                <th scope="row">
                  <button type="button" className="chapter-row-pick" aria-pressed={i === index} onClick={() => setIndex(i)}>{r.label}</button>
                </th>
                <td className={r.cut === BEST ? 'is-key' : ''}>{r.cut}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="fig12-label">
        Select a row. Colour marks which side of the cut each node is on;
        a solid edge joins two different colours and counts toward the cost.
      </p>

      <p className={`fig12-verdict${row.cut === BEST ? ' is-on' : ''}`}>
        {row.label} cuts {row.cut} of the triangle's 3 edges.
        {row.cut === BEST
          ? ' This is one of the six best colourings: any two colours leave at least one edge uncut on a triangle.'
          : ' A better colouring exists for this graph, three edges up from a plain guess.'}
      </p>
    </div>
  )
}
