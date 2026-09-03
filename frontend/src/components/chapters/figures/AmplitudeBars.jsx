/**
 * The signed amplitude chart, shared by five figures in chapter 12.
 *
 * Grover is the first algorithm in the course where the reader has to watch a
 * number go negative and then watch that sign turn into height. That only
 * works if the chart has a zero line in the middle rather than at the bottom,
 * and it only works as a comparison across parts if the same chart is used
 * every time: the oracle figure, the mirror figure, the timeline, the circuit
 * and the several-solutions figure all draw the same quantity, and a reader
 * who is asked to check that the circuit agrees with the arithmetic cannot do
 * it if the two are drawn differently.
 *
 * Drawn as SVG rather than as divs because a bar that hangs below an axis needs
 * exact coordinates, and because the mean line has to sit on the same scale as
 * the bars to the pixel. The scale is fixed by `max` rather than by the tallest
 * bar present, so bars do not silently rescale between steps of an animation,
 * which would hide the very growth the figure exists to show.
 */

const W = 13
const H = 108

export default function AmplitudeBars({
  amplitudes,
  targets = [],
  mean = null,
  max = 1,
  ticks = true,
  signed = true,
  label = 'Amplitude of each candidate',
}) {
  const marks = new Set(targets)
  const width = amplitudes.length * W

  // A signed chart puts zero in the middle and keeps the lower half empty even
  // when nothing is negative yet, because the whole point is to watch a bar
  // cross that line. A chart of a quantity that cannot be negative, such as a
  // probability, would only be throwing half its height away, so it puts zero
  // at the foot instead.
  const MID = signed ? H / 2 : H - 8
  const SPAN = signed ? H / 2 - 10 : H - 18
  const y = (a) => MID - (a / max) * SPAN

  return (
    <svg
      viewBox={`0 0 ${width} ${H}`}
      className="fig-grv-amps"
      role="img"
      aria-label={label}
      preserveAspectRatio="none"
    >
      <line x1="0" y1={MID} x2={width} y2={MID} className="fig12-axis" />

      {ticks && (
        <>
          <line x1="0" y1={MID - SPAN} x2={width} y2={MID - SPAN} className="fig12-axis is-faint" />
          {signed && (
            <line x1="0" y1={MID + SPAN} x2={width} y2={MID + SPAN} className="fig12-axis is-faint" />
          )}
        </>
      )}

      {amplitudes.map((a, i) => {
        const top = Math.min(y(a), MID)
        const height = Math.max(Math.abs(y(a) - MID), 0.6)
        return (
          <rect
            key={i}
            x={i * W + 2}
            y={top}
            width={W - 4}
            height={height}
            className={`fig-grv-amp${marks.has(i) ? ' is-marked' : ''}${a < 0 ? ' is-down' : ''}`}
          />
        )
      })}

      {mean !== null && (
        <line x1="0" y1={y(mean)} x2={width} y2={y(mean)} className="fig-grv-mean" />
      )}
    </svg>
  )
}
