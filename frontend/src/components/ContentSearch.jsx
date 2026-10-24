import { useEffect, useId, useRef } from 'react'
import { Search, X } from 'lucide-react'
import './contentSearch.css'

/**
 * The filter box above a list of contents, shared by Learn, Projects and
 * Assessment so the three cannot drift on behaviour or wording.
 *
 * Shortcuts, which is most of why this is one component rather than three
 * inputs: "/" from anywhere on the page focuses the box (skipped while the
 * reader is already typing in a field, or the shortcut would eat the
 * slash), and Escape clears it and gives focus back to the page.
 *
 * The result count is in an aria-live region rather than only on screen,
 * because filtering a list is a change a screen reader otherwise has no way
 * to notice: the DOM quietly gets shorter and nothing is announced.
 */
export default function ContentSearch({
  value,
  onChange,
  placeholder,
  label,
  resultText,
  className = '',
}) {
  const inputRef = useRef(null)
  const describedBy = useId()

  useEffect(() => {
    function onKey(e) {
      if (e.key !== '/') return
      const el = document.activeElement
      const tag = el?.tagName
      const typing =
        tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el?.isContentEditable
      if (typing) return
      e.preventDefault()
      inputRef.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function onInputKey(e) {
    if (e.key !== 'Escape') return
    e.preventDefault()
    if (value) onChange('')
    else inputRef.current?.blur()
  }

  return (
    <div className={`csearch ${className}`.trim()}>
      <div className="csearch-field">
        <Search size={15} className="csearch-icon" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          className="csearch-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onInputKey}
          placeholder={placeholder}
          aria-label={label}
          aria-describedby={describedBy}
          autoComplete="off"
          spellCheck="false"
        />
        {value ? (
          <button
            type="button"
            className="csearch-clear"
            onClick={() => { onChange(''); inputRef.current?.focus() }}
            aria-label="Clear search"
          >
            <X size={14} aria-hidden="true" />
          </button>
        ) : (
          <kbd className="csearch-key" aria-hidden="true">/</kbd>
        )}
      </div>
      <p
        id={describedBy}
        className={`csearch-count${value ? ' is-active' : ''}`}
        role="status"
        aria-live="polite"
      >
        {value ? resultText : ''}
      </p>
    </div>
  )
}
