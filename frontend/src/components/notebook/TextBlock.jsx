// Text block: edit as markdown in a textarea, render with MarkdownView.
// Click the rendered note to edit; blur returns to the rendered view.

import { useState, useRef, useEffect } from 'react'
import MarkdownView from './MarkdownView.jsx'

export default function TextBlock({ block, onChange, autoFocus }) {
  const [editing, setEditing] = useState(autoFocus || !block.markdown)
  const ref = useRef(null)

  // Auto-grow the textarea to fit content.
  useEffect(() => {
    if (editing && ref.current) {
      const el = ref.current
      el.style.height = 'auto'
      el.style.height = `${el.scrollHeight}px`
      el.focus()
    }
  }, [editing])

  function handleInput(e) {
    onChange({ markdown: e.target.value })
    const el = e.target
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }

  if (editing) {
    return (
      <textarea
        ref={ref}
        className="nb-text-editor"
        value={block.markdown}
        onChange={handleInput}
        onBlur={() => setEditing(false)}
        placeholder="Write in markdown… # heading, **bold**, - list, $\ket{\psi}$ for math"
        spellCheck="true"
      />
    )
  }

  return (
    <div
      className="nb-text-view"
      role="button"
      tabIndex={0}
      onClick={() => setEditing(true)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') setEditing(true)
      }}
    >
      <MarkdownView markdown={block.markdown} />
    </div>
  )
}
