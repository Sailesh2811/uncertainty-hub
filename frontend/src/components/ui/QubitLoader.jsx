/**
 * The app's loading mark: the qubit of Explore chapter 1, an arrow on a
 * quarter circle swinging between |0> (along the axis) and |1> (straight up),
 * its two shadows growing and shrinking as cos and sin of the angle. It is
 * the one thing every reader meets first, so a wait shows the subject rather
 * than a generic spinner.
 *
 * The motion is CSS only: a registered `--qa` angle animates, the arrow
 * rotates by it and each shadow scales by its cos or sin (`index.css`,
 * `.qloader`). Under reduced motion the global rule stops it at rest, a still
 * arrow beside its label.
 *
 *   <QubitLoader size="sm" />                inline, beside a sentence
 *   <LoadingState label="Loading the chapter" />   a whole region waiting
 *
 * The mark is decoration (`aria-hidden`); the words carry the meaning, so a
 * caller that shows the mark alone must give it a screen-reader label.
 */

const O = { x: 10, y: 38 }
const R = 28

export default function QubitLoader({ size = 'md', className = '' }) {
  return (
    <span className={`qloader qloader-${size}${className ? ` ${className}` : ''}`} aria-hidden="true">
      <svg viewBox="0 0 48 48" focusable="false">
        <path className="qloader-rim" d={`M${O.x + R} ${O.y} A${R} ${R} 0 0 0 ${O.x} ${O.y - R}`} />
        <line className="qloader-shadow qloader-zero" x1={O.x} y1={O.y} x2={O.x + R} y2={O.y} />
        <line className="qloader-shadow qloader-one" x1={O.x} y1={O.y} x2={O.x} y2={O.y - R} />
        <g className="qloader-arm">
          <line className="qloader-arrow" x1={O.x} y1={O.y} x2={O.x + R} y2={O.y} />
          <circle className="qloader-head" cx={O.x + R} cy={O.y} r="3.6" />
        </g>
        <circle className="qloader-pivot" cx={O.x} cy={O.y} r="2.6" />
      </svg>
    </span>
  )
}

/**
 * A region that is waiting: the mark above (or beside, `inline`) one plain
 * sentence, announced as a status. It fades in after a beat, so a load that
 * finishes quickly never flashes.
 */
export function LoadingState({ label, size = 'lg', inline = false, className = '' }) {
  return (
    <div
      className={`loading-state${inline ? ' is-inline' : ''}${className ? ` ${className}` : ''}`}
      role="status"
      aria-busy="true"
    >
      <QubitLoader size={inline ? 'sm' : size} />
      {label && <span className="loading-state-label">{label}</span>}
    </div>
  )
}
