import { palindromeSteps } from '../../../lib/complexity/turing.js'
import { svgStyle, scales, path } from './deShared.js'
import Axes from './DeAxes.jsx'

/**
 * Fig. - How long the palindrome machine takes.
 *
 * Steps the machine takes on a string of n zeros, for n from 0 to 32, as
 * dots, with the formula (n + 1)(n + 2)/2 drawn through them: 45 at n = 8,
 * 153 at 16, 561 at 32. Each doubling multiplies the steps towards 4.
 */

const NS = Array.from({ length: 17 }, (_, i) => 2 * i)

export default function TuQuadratic() {
  const s = scales({ W: 280, H: 170, padL: 32, padR: 10, padT: 10, padB: 26, x0: 0, x1: 32, y0: 0, y1: 600 })
  return (
    <svg viewBox="0 0 280 170" style={svgStyle(19)} role="img"
      aria-label="Steps of the palindrome machine against input length: 45 at 8, 153 at 16, 561 at 32, a parabola.">
      <Axes s={s} xTicks={[0, 8, 16, 24, 32]} yTicks={[0, 200, 400, 600]} xLabel="input length n" yLabel="steps" />
      <path d={path((n) => ((n + 1) * (n + 2)) / 2, 0, 32, s.sx, s.sy, 120)} fill="none" stroke="var(--text-secondary)" strokeDasharray="3 2" />
      {NS.map((n) => (
        <circle key={n} cx={s.sx(n)} cy={s.sy(palindromeSteps(n))} r="2.4" fill="var(--ch-accent, var(--accent))" />
      ))}
      {[8, 16, 32].map((n) => (
        <text key={n} x={s.sx(n) - 4} y={s.sy(palindromeSteps(n)) - 6} fontSize="8" textAnchor="end" fill="var(--text-primary)">
          {palindromeSteps(n)}
        </text>
      ))}
    </svg>
  )
}
