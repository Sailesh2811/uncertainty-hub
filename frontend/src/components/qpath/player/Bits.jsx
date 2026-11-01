// A classical bit drawn as a switch: a real toggle button, so a keyboard and
// a screen reader get it for free. The lit face shows the value in the
// billing face, large, because the value is the whole point of the figure.

export function BitSwitch({ value, onToggle, label = 'Bit', size = 'lg' }) {
  return (
    <button
      type="button"
      className={`qpc-switch qpc-switch-${size}${value ? ' is-on' : ''}`}
      aria-pressed={value === 1}
      aria-label={`${label}: ${value}. Press to flip.`}
      onClick={onToggle}
    >
      <span className="qpc-switch-track" aria-hidden="true">
        <span className="qpc-switch-knob" />
      </span>
      <span className="qpc-switch-value" aria-hidden="true">{value}</span>
    </button>
  )
}

/** A grid of patterns, each lit once it has been made. */
export function PatternGrid({ patterns, found, current }) {
  return (
    <ul className="qpc-patterns" aria-label={`${found.size} of ${patterns.length} patterns found`}>
      {patterns.map((p) => (
        <li
          key={p}
          className={`qpc-pattern${found.has(p) ? ' is-found' : ''}${p === current ? ' is-current' : ''}`}
        >
          {found.has(p) ? p : '???'}
          <span className="sr-only">{found.has(p) ? ' found' : ' not found yet'}</span>
        </li>
      ))}
    </ul>
  )
}
