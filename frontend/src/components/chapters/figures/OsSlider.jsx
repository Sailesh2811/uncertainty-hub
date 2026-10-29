/**
 * The slider row the Open Quantum Systems figures (Os...) share: label, range
 * input and the value printed at the end. `show` formats the printed value.
 */
export default function OsSlider({ label, value, min, max, step, onChange, aria, show = String, valueText }) {
  return (
    <label className="fig-dm-slider">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        aria-label={aria} aria-valuetext={valueText ?? show(value)} />
      <b>{show(value)}</b>
    </label>
  )
}
