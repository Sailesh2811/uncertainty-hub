import { useMemo, useState } from 'react'
import { TRIANGLE, landscape, maxCut, TRIANGLE_BEST } from './qaoa.js'

/**
 * Fig. — the surface the classical optimiser searches.
 *
 * F(beta, gamma) is the expected cut, and on the triangle it is a function of
 * two angles that can simply be drawn: one grid evaluation per pixel, using
 * the same `expectedCut` the depth curve and the sampling figure call later.
 * Nothing here is a contour plot of a formula; it is the same brute grid
 * search `bestOnGrid` runs, shown rather than only reported.
 *
 * The peak is marked, and it is worth the reader's attention that it is not
 * far from perfect on this graph: the triangle's diameter is 1, so a single
 * layer's light cone already reaches every edge, and part 6 is about what
 * happens on a graph where that stops being true.
 */

const RES = 41
const W = 200
const H = 200

export default function QaoaLandscape() {
  const { grid, gammaMax, betaMax } = useMemo(() => landscape(TRIANGLE, RES), [])
  const [selected, setSelected] = useState(null)
  const best = maxCut(TRIANGLE)

  const cell = W / RES
  const cellY = H / RES

  const pick = (bi, gi) => setSelected({
    bi, gi,
    beta: (bi / (RES - 1)) * betaMax,
    gamma: (gi / (RES - 1)) * gammaMax,
    value: grid[bi][gi],
  })

  const shown = selected ?? { ...TRIANGLE_BEST }

  return (
    <div className="fig12-panel fig-qaoa-landscape">
      <svg viewBox={`0 0 ${W + 30} ${H + 20}`} role="img" aria-label="The expected cut on the triangle graph, over every beta and gamma, with the best point marked">
        <g transform="translate(26,0)">
          {grid.map((row, bi) => row.map((v, gi) => {
            const t = v / best
            return (
              <rect
                key={`${bi}-${gi}`}
                x={gi * cell}
                y={H - (bi + 1) * cellY}
                width={cell + 0.6}
                height={cellY + 0.6}
                className="fig-qaoa-cell"
                style={{ fill: `color-mix(in srgb, var(--ch-accent) ${Math.round(t * 100)}%, var(--ch-hair))` }}
                onClick={() => pick(bi, gi)}
              />
            )
          }))}
          <circle
            className="fig-qaoa-peak"
            cx={(TRIANGLE_BEST.gi / (RES - 1)) * W}
            cy={H - (TRIANGLE_BEST.bi / (RES - 1)) * H}
            r="4.5"
          />
          {selected && (
            <circle className="fig-qaoa-picked" cx={(selected.gi / (RES - 1)) * W} cy={H - (selected.bi / (RES - 1)) * H} r="4" />
          )}
        </g>
        <text className="fig12-axis-label" x={26} y={H + 14}>gamma = 0</text>
        <text className="fig12-axis-label" x={W + 20} y={H + 14} textAnchor="end">gamma = pi</text>
        <text className="fig12-axis-label" x={0} y={12} transform={`rotate(-90 12 ${H})`}>beta</text>
      </svg>

      <p className="fig12-label">
        Click the surface to read a point. The marked peak is where the grid
        search lands.
      </p>

      <dl className="fig12-readout">
        <div><dt>beta</dt><dd>{shown.beta.toFixed(3)}</dd></div>
        <div><dt>gamma</dt><dd>{shown.gamma.toFixed(3)}</dd></div>
        <div><dt>Expected cut</dt><dd className="is-key">{shown.value.toFixed(3)} of {best}</dd></div>
      </dl>

      <p className="fig12-verdict is-on">
        The peak reaches {(TRIANGLE_BEST.value).toFixed(3)} of a possible {best},
        essentially every colouring that avoids the two monochromatic
        bitstrings. One layer already sees the whole triangle, so there is
        almost nothing left for a second layer to fix here.
      </p>
    </div>
  )
}
