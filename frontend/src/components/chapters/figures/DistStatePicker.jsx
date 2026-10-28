import { PRESETS } from './distanceMeasures.js'

/**
 * Pick a qubit state in the x-z plane: a preset chip, then fine sliders for
 * the angle θ and the length. Shared by the Telling States Apart figures.
 */
export default function DistStatePicker({ name, value, onChange }) {
  const set = (patch) => onChange({ ...value, ...patch })
  return (
    <div className="fig-dm-controls">
      <div className="fig-dm-row" role="group" aria-label={`State ${name}`}>
        <span className="fig-dm-note" style={{ alignSelf: 'center', minWidth: '1.6rem' }}>{name}</span>
        {PRESETS.map((p) => {
          const on = p.len === value.len && (p.len === 0 || p.theta === value.theta)
          return (
            <button key={p.id} type="button" aria-pressed={on} className={`fig-dm-chip${on ? ' is-on' : ''}`}
              onClick={() => onChange({ theta: p.theta, len: p.len })}>
              {p.label}
            </button>
          )
        })}
      </div>
      <label className="fig-dm-slider">
        <span>{name}: θ</span>
        <input type="range" min="0" max="355" step="5" value={value.theta} onChange={(e) => set({ theta: Number(e.target.value) })}
          aria-label={`Angle of state ${name}`} aria-valuetext={`${value.theta} degrees`} />
        <b>{value.theta}°</b>
      </label>
      <label className="fig-dm-slider">
        <span>{name}: length</span>
        <input type="range" min="0" max="1" step="0.01" value={value.len} onChange={(e) => set({ len: Number(e.target.value) })}
          aria-label={`Bloch length of state ${name}`} aria-valuetext={value.len.toFixed(2)} />
        <b>{value.len.toFixed(2)}</b>
      </label>
    </div>
  )
}
