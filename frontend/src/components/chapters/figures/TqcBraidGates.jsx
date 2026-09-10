import { useMemo, useState } from 'react'
import { braidGate, gateDistance, nameOf, T_GATE } from './topological.js'

/**
 * Fig. - a gate is a path, and here is the path.
 *
 * The reader builds a braid one crossing at a time and watches the gate it
 * performs. Two things are meant to land. The first is that the picture is
 * the program: nothing is being pulsed, tuned or timed, and the only thing
 * that decided the matrix on the right is which strand went around which.
 * The second is that the matrix keeps coming back to gates the reader
 * already knows by name, and never to the one named at the bottom.
 *
 * Strands are drawn with the over-strand continuous and the under-strand
 * broken, because the two ways of crossing are different operations: they
 * are a generator and its inverse, and a picture that cannot tell them apart
 * would be a picture of a permutation rather than of a braid.
 */

const LANES = 3
const LANE_GAP = 30
const COL = 34
const PAD_X = 22
const TOP = 16
const MAX_CROSSINGS = 10

const GENERATOR_UI = [
  { id: 's1', label: 'cross 1 over 2', short: 'b1', pair: [0, 1], over: true },
  { id: 's1i', label: 'cross 1 under 2', short: 'b1 inverse', pair: [0, 1], over: false },
  { id: 's2', label: 'cross 2 over 3', short: 'b2', pair: [1, 2], over: true },
  { id: 's2i', label: 'cross 2 under 3', short: 'b2 inverse', pair: [1, 2], over: false },
]

const laneY = (lane) => TOP + lane * LANE_GAP

/** One strand's path across one crossing, as a flat-ended S curve. */
const curve = (s) =>
  `M ${s.x0} ${s.y0} C ${s.x0 + COL / 2} ${s.y0}, ${s.x1 - COL / 2} ${s.y1}, ${s.x1} ${s.y1}`

/** One complex entry, printed the way a reader can compare two of them. */
function entry(c) {
  const re = Math.abs(c.re) < 5e-4 ? 0 : c.re
  const im = Math.abs(c.im) < 5e-4 ? 0 : c.im
  const sign = im < 0 ? '-' : '+'
  return `${re.toFixed(2)} ${sign} ${Math.abs(im).toFixed(2)}i`
}

export default function TqcBraidGates() {
  const [word, setWord] = useState(['s1', 's2'])

  const gate = useMemo(() => braidGate('ising', word), [word])
  const name = nameOf(gate)
  const toT = gateDistance(gate, T_GATE)

  const push = (id) => setWord((w) => (w.length >= MAX_CROSSINGS ? w : [...w, id]))

  const width = PAD_X * 2 + Math.max(word.length, 3) * COL
  const height = TOP + (LANES - 1) * LANE_GAP + 22

  // Each crossing swaps two adjacent lanes, so the strand sitting in a lane
  // changes as the braid runs. The drawing only needs the lane pairs, but
  // tracking the strands is what makes the labels at the right edge correct.
  const segments = []
  const order = [0, 1, 2]
  word.forEach((id, step) => {
    const g = GENERATOR_UI.find((x) => x.id === id)
    const x0 = PAD_X + step * COL
    const x1 = x0 + COL
    const [a, b] = g.pair
    for (let lane = 0; lane < LANES; lane += 1) {
      if (lane !== a && lane !== b) {
        segments.push({ key: `${step}-${lane}`, x0, x1, y0: laneY(lane), y1: laneY(lane), over: true })
      }
    }
    segments.push({ key: `${step}-a`, x0, x1, y0: laneY(a), y1: laneY(b), over: g.over })
    segments.push({ key: `${step}-b`, x0, x1, y0: laneY(b), y1: laneY(a), over: !g.over })
    const tmp = order[a]
    order[a] = order[b]
    order[b] = tmp
  })

  return (
    <div className="fig12-panel fig-tqc-braid">
      <div className="fig12-chips" role="group" aria-label="Add a crossing to the braid">
        {GENERATOR_UI.map((g) => (
          <button
            key={g.id}
            type="button"
            className="fig12-chip"
            onClick={() => push(g.id)}
            disabled={word.length >= MAX_CROSSINGS}
          >
            {g.label}
          </button>
        ))}
        <button
          type="button"
          className="fig12-chip"
          onClick={() => setWord((w) => w.slice(0, -1))}
          disabled={word.length === 0}
        >
          undo
        </button>
        <button type="button" className="fig12-chip" onClick={() => setWord([])} disabled={word.length === 0}>
          clear
        </button>
      </div>

      <svg
        className="fig-tqc-braid-svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`A braid of ${word.length} crossings on three anyon worldlines`}
      >
        {[0, 1, 2].map((lane) => (
          <line
            key={lane}
            className="fig-tqc-braid-rail"
            x1={PAD_X - 14} y1={laneY(lane)} x2={width - PAD_X + 14} y2={laneY(lane)}
          />
        ))}

        {/* Three passes, and the order is the whole point: every strand, then
            a halo in the page's own ground colour under the strands that pass
            in front, then those strands again. The halo is what breaks the
            line underneath, which is how a crossing is drawn. */}
        {segments.filter((s) => !s.over).map((s) => (
          <path key={s.key} className="fig-tqc-braid-strand" d={curve(s)} />
        ))}
        {segments.filter((s) => s.over).map((s) => (
          <path key={`${s.key}-halo`} className="fig-tqc-braid-halo" d={curve(s)} />
        ))}
        {segments.filter((s) => s.over).map((s) => (
          <path key={s.key} className="fig-tqc-braid-strand" d={curve(s)} />
        ))}

        {[0, 1, 2].map((lane) => (
          <circle key={`s${lane}`} className="fig-tqc-braid-anyon" cx={PAD_X - 14} cy={laneY(lane)} r={4} />
        ))}
        {[0, 1, 2].map((lane) => (
          <circle key={`e${lane}`} className="fig-tqc-braid-anyon" cx={width - PAD_X + 14} cy={laneY(lane)} r={4} />
        ))}

        <text className="fig12-axis-label" x={width / 2} y={height - 4} textAnchor="middle">time</text>
      </svg>

      <p className="fig12-label">
        Three anyon worldlines running left to right in time. A crossing where
        the line is unbroken passes in front; a broken line passes behind.
      </p>

      <div className="fig-tqc-matrix" aria-label="The gate this braid performs">
        <span>{entry(gate[0][0])}</span>
        <span>{entry(gate[0][1])}</span>
        <span>{entry(gate[1][0])}</span>
        <span>{entry(gate[1][1])}</span>
      </div>

      <dl className="fig12-readout">
        <div>
          <dt>Crossings</dt>
          <dd>{word.length}</dd>
        </div>
        <div>
          <dt>Gate performed</dt>
          <dd className="is-key">{name ?? 'a Clifford gate with no common name'}</dd>
        </div>
        <div>
          <dt>Distance to T</dt>
          <dd className="is-bad">{toT.toFixed(4)}</dd>
        </div>
      </dl>

      <p className="fig12-verdict is-on">
        Nothing here is a pulse. The braid has no duration to get wrong, no
        amplitude to calibrate and no shape to distort. Slow the whole thing
        down, wobble the paths, take a detour: as long as no strand crosses a
        different strand, the matrix above does not move. That is what people
        mean when they say the gate is protected by topology.
      </p>

      <p className="fig12-note">
        Try to reach a distance of zero to T. You cannot, and part four says
        exactly why: the reachable set has 24 elements in it, T is not one of
        them, and the closest any braid ever comes is 0.2759.
      </p>
    </div>
  )
}
