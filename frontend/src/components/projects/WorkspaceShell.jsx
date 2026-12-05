import { useRef, useState } from 'react'
import { BookOpen, FlaskConical, GripVertical, MonitorSmartphone, X } from 'lucide-react'
import { DEFAULT_BRIEF_PCT, MIN_BRIEF_PCT, MAX_BRIEF_PCT, PRESETS } from './workspaceState.js'

/*
 * The parts of the project workspace that ProjectWorkspace.jsx and
 * ResearchWorkspace.jsx share: the resizable split's divider and presets,
 * the phone pane switch and a keyboard-operable tab strip. They used to be
 * copied into both pages, and the research copy had already lost the phone
 * switch, so on a phone the studio sat under the whole theory column. The
 * state lives in workspaceState.js.
 */

const KEY_STEP = 2

/**
 * The divider between the brief and the workbench. A window splitter in the
 * ARIA sense: focusable, with a value, and moved by the arrow keys as well
 * as by dragging. The presets are the single-pointer path (WCAG 2.5.7).
 */
export function SplitDivider({ split, controls }) {
  const { briefPct, setBriefPct, startDrag } = split
  function onKeyDown(e) {
    let next = null
    if (e.key === 'ArrowLeft') next = briefPct - KEY_STEP
    else if (e.key === 'ArrowRight') next = briefPct + KEY_STEP
    else if (e.key === 'Home') next = MIN_BRIEF_PCT
    else if (e.key === 'End') next = MAX_BRIEF_PCT
    else if (e.key === 'Enter') next = DEFAULT_BRIEF_PCT
    if (next === null) return
    e.preventDefault()
    setBriefPct(next)
  }
  return (
    <div
      className="pw-divider"
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label="Resize the two panels"
      aria-controls={controls}
      aria-valuemin={MIN_BRIEF_PCT}
      aria-valuemax={MAX_BRIEF_PCT}
      aria-valuenow={Math.round(briefPct)}
      aria-valuetext={`Left panel ${Math.round(briefPct)} percent of the width`}
      onPointerDown={(e) => { e.preventDefault(); startDrag(e.currentTarget.parentElement) }}
      onDoubleClick={() => setBriefPct(DEFAULT_BRIEF_PCT)}
      onKeyDown={onKeyDown}
      title="Drag, or use the arrow keys, to resize. Double-click or Enter resets."
    >
      <span className="pw-divider-grip" aria-hidden="true"><GripVertical size={14} /></span>
    </div>
  )
}

/** Theory / Even / Lab width presets. Hidden below 900px, where panes stack. */
export function PresetButtons({ split, label = 'Panel width' }) {
  return (
    <div className="pw-presets" role="group" aria-label={label}>
      {PRESETS.map((p) => (
        <button
          key={p.key}
          type="button"
          className={`pw-preset${split.presetIsActive(p) ? ' is-active' : ''}`}
          aria-pressed={split.presetIsActive(p)}
          onClick={() => split.setBriefPct(p.pct)}
        >
          {p.label}
        </button>
      ))}
    </div>
  )
}

/**
 * Below 900px only one pane shows. Two toggle buttons rather than a tablist:
 * on a desktop both panes are visible and this control is not drawn, so
 * tabs would promise a relationship that only exists on phones.
 */
export function PaneSwitch({ pane, onChange, briefLabel = 'Guide', briefCount, workbenchLabel = 'Workbench' }) {
  return (
    <div className="pw-pane-switch" role="group" aria-label="Show on this screen">
      <button
        type="button"
        aria-pressed={pane === 'brief'}
        className={`pw-pane-btn${pane === 'brief' ? ' is-active' : ''}`}
        onClick={() => onChange('brief')}
      >
        <BookOpen size={14} aria-hidden="true" /> {briefLabel}
        {briefCount && <span className="pw-pane-count">{briefCount}</span>}
      </button>
      <button
        type="button"
        aria-pressed={pane === 'workbench'}
        className={`pw-pane-btn${pane === 'workbench' ? ' is-active' : ''}`}
        onClick={() => onChange('workbench')}
      >
        <FlaskConical size={14} aria-hidden="true" /> {workbenchLabel}
      </button>
    </div>
  )
}

const SMALL_SCREEN_KEY = 'qcb-pw-small-screen-note'

function noteDismissed() {
  try { return window.localStorage.getItem(SMALL_SCREEN_KEY) === '1' } catch { return false }
}

/**
 * Below 900px the page says once that a larger screen is the better place for
 * this work. CSS decides whether it shows (the same breakpoint as the pane
 * switch), so nothing here measures the window. Dismissal is kept per browser.
 */
export function SmallScreenNote({ kind = 'project' }) {
  const [hidden, setHidden] = useState(noteDismissed)
  if (hidden) return null
  const dismiss = () => {
    try { window.localStorage.setItem(SMALL_SCREEN_KEY, '1') } catch { /* private mode: hide for this visit */ }
    setHidden(true)
  }
  return (
    <div className="pw-small-note" role="note">
      <MonitorSmartphone size={16} aria-hidden="true" />
      <p>
        <strong>Best on a laptop or desktop.</strong>{' '}
        {kind === 'studio'
          ? 'The studio works by touch, but its charts and tables are easier to read on a larger screen.'
          : 'The lab works by touch, but writing code on a phone is slow. You can read the guide and use the lab here, then do the code steps on a computer.'}
      </p>
      <button type="button" className="pw-small-note-close" onClick={dismiss} aria-label="Dismiss this note">
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  )
}

/**
 * A real ARIA tablist: the chosen tab is the only one in the tab order, and
 * the arrow keys, Home and End move between tabs. Each tab names its panel
 * (`${idPrefix}-panel-${key}`), which the caller renders with
 * `tabPanelProps` from workspaceState.js.
 */
export function TabStrip({ tabs, value, onChange, label, idPrefix, className, tabClassName, renderTab, innerRef }) {
  const refs = useRef([])
  function onKeyDown(e, i) {
    const last = tabs.length - 1
    let next = null
    if (e.key === 'ArrowRight') next = i === last ? 0 : i + 1
    else if (e.key === 'ArrowLeft') next = i === 0 ? last : i - 1
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = last
    if (next === null) return
    e.preventDefault()
    onChange(tabs[next].key)
    refs.current[next]?.focus()
  }
  return (
    <div className={className} role="tablist" aria-label={label} ref={innerRef}>
      {tabs.map((t, i) => {
        const active = t.key === value
        return (
          <button
            key={t.key}
            ref={(el) => { refs.current[i] = el }}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${t.key}`}
            aria-selected={active}
            aria-controls={`${idPrefix}-panel-${t.key}`}
            tabIndex={active ? 0 : -1}
            className={`${tabClassName}${active ? ' is-active' : ''}`}
            onClick={() => onChange(t.key)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            {renderTab ? renderTab(t, active) : t.label}
          </button>
        )
      })}
    </div>
  )
}
