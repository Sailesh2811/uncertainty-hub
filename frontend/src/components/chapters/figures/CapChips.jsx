import { CHANNELS } from '../../../lib/info/capacity.js'

/**
 * The channel picker the Quantum Channel Capacity figures (Cap...) share: one
 * chip per channel id in `ids`, pressed when chosen.
 */
export default function CapChips({ ids, value, onChange, label = 'Channel' }) {
  return (
    <div className="fig-dm-row" role="group" aria-label={label}>
      {ids.map((id) => (
        <button key={id} type="button" aria-pressed={value === id} className={`fig-dm-chip${value === id ? ' is-on' : ''}`} onClick={() => onChange(id)}>
          {CHANNELS[id].label}
        </button>
      ))}
    </div>
  )
}
