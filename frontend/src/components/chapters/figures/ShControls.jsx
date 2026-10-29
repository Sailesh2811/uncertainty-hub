/**
 * Controls the Shannon Entropy figures (Sh...) share: a slider row and a row
 * of preset chips. Formatting helpers live in shShared.js.
 */
export function ShSlider({ label, value, min, max, step, onChange, aria, show = (v) => v.toFixed(2) }) {
  return (
    <label className="fig-dm-slider">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={show(value)} />
      <b>{show(value)}</b>
    </label>
  )
}

export function ShChips({ label, options, value, onChange }) {
  return (
    <div className="fig-dm-row" role="group" aria-label={label}>
      {options.map(([k, text]) => (
        <button key={k} type="button" className={`fig-dm-chip${value === k ? ' is-on' : ''}`} aria-pressed={value === k} onClick={() => onChange(k)}>
          {text}
        </button>
      ))}
    </div>
  )
}
