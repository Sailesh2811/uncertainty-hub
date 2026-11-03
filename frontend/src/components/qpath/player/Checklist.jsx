import { useState } from 'react'

// A list the reader ticks off: for steps that send them to another tool
// (the Sandbox, the Compiler, a 3D lab) where nothing records the visit.
// Honest about what it is: the step completes when every box is ticked,
// and nothing is scored or stored.

export default function Checklist({ items, complete, label = 'Checklist' }) {
  const [done, setDone] = useState(() => new Set())
  function toggle(i) {
    const next = new Set(done)
    if (next.has(i)) next.delete(i)
    else next.add(i)
    setDone(next)
    if (next.size === items.length) complete?.()
  }
  return (
    <ul className="qpc-ticks" aria-label={label}>
      {items.map((text, i) => (
        <li key={i} className={done.has(i) ? 'is-done' : ''}>
          <label>
            <input type="checkbox" checked={done.has(i)} onChange={() => toggle(i)} />
            <span>{text}</span>
          </label>
        </li>
      ))}
    </ul>
  )
}
