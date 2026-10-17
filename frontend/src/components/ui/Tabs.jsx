import { useRef } from 'react'

// A tab bar for parallel views of one object (code, output, circuit). It is a
// real ARIA tablist: the chosen tab carries aria-selected and is the only one
// in the tab order, and the arrow keys, Home and End move between tabs. The
// chosen tab is inverted (ground on ink), the Lineup rule for "active".
//
//   <Tabs tabs={[{key:'a',label:'A',icon:Foo}]} value={v} onChange={setV} label="View" />
//
// `accent` is accepted for older callers and ignored: hue no longer marks the
// active tab, so the bar reads the same in every section and both themes.
export default function Tabs({ tabs, value, onChange, label, idPrefix = 'tab', className = '' }) {
  const refs = useRef([])

  function onKeyDown(e, i) {
    const last = tabs.length - 1
    let next = null
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = i === last ? 0 : i + 1
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = i === 0 ? last : i - 1
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = last
    if (next === null) return
    e.preventDefault()
    onChange(tabs[next].key)
    refs.current[next]?.focus()
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      className={`inline-flex flex-wrap items-center gap-1 rounded border border-border bg-surface-soft p-1 ${className}`}
    >
      {tabs.map((t, i) => {
        const active = t.key === value
        const Icon = t.icon
        return (
          <button
            key={t.key}
            ref={el => { refs.current[i] = el }}
            type="button"
            role="tab"
            id={`${idPrefix}-${t.key}`}
            aria-selected={active}
            aria-controls={t.panelId}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(t.key)}
            onKeyDown={e => onKeyDown(e, i)}
            className={`inline-flex items-center gap-2 h-9 px-4 rounded text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              active
                ? 'bg-[var(--bill-night)] text-[var(--sheet)]'
                : 'text-text-secondary hover:bg-surface-muted hover:text-text-primary'
            }`}
          >
            {Icon && <Icon size={15} className="shrink-0" aria-hidden="true" />}
            {t.label}
          </button>
        )
      })}
    </div>
  )
}
