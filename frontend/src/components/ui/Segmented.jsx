import { Children } from 'react'

// A bordered container that groups a few related actions into one segmented
// control, inserting hairline dividers between children (e.g. Undo | Redo).
export default function Segmented({ className = '', children }) {
  const items = Children.toArray(children)
  return (
    <div role="group" className={`flex h-11 shrink-0 items-center gap-0.5 whitespace-nowrap rounded border border-border bg-surface-soft p-1 ${className}`}>
      {items.map((child, i) => (
        <div key={i} className="flex items-center">
          {i > 0 && <span className="w-px h-5 bg-border/70 mx-0.5" aria-hidden="true" />}
          {child}
        </div>
      ))}
    </div>
  )
}
