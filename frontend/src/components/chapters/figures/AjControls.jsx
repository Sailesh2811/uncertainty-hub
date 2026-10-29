/**
 * Controls shared by the Angular Momentum and Spin figures (Aj*.jsx): a row
 * of mutually exclusive chips and a labelled slider.
 */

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

export function Slider({ label, value, min, max, step, onChange, aria, shown }) {
  return (
    <label className="fig-dm-slider">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={shown ?? String(value)} />
      <b>{shown ?? value}</b>
    </label>
  )
}
