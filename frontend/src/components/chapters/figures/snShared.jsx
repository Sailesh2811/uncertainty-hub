/**
 * Small components shared by the Statistics and Noise figures (Sn*.jsx): a
 * row of chips and a power of ten in SVG. The scales are in snScales.js.
 */

/** One row of mutually exclusive chips. */
export function Chips({ label, options, value, onChange }) {
  return (
    <div className="fig-dm-row" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" className={`fig-dm-chip${o.value === value ? ' is-on' : ''}`}
          aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** A power of ten as SVG text: "10" with a raised exponent. */
export function Pow10({ x, y, e, anchor = 'middle' }) {
  return (
    <text x={x} y={y} fontSize="8" textAnchor={anchor} fill="var(--text-muted)">
      10<tspan dy="-3" fontSize="6">{e}</tspan>
    </text>
  )
}
