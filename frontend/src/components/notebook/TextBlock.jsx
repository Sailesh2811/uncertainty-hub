// Text block: edit as markdown in a textarea, render with MarkdownView.
// Click the rendered note to edit; blur returns to the rendered view.

import { useState, useRef, useEffect } from 'react'
import MarkdownView from './MarkdownView.jsx'

export default function TextBlock({ block, onChange, autoFocus }) {
  const [editing, setEditing] = useState(autoFocus || !block.markdown)
  const [commandsOpen, setCommandsOpen] = useState(false)
  const ref = useRef(null)
  const stats = useMemo(() => getStats(block.markdown), [block.markdown])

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
    e.target.style.height = 'auto'
    e.target.style.height = `${e.target.scrollHeight}px`
  }

  function insertSnippet(apply) {
    setCommandsOpen(false)
    if (!editing) {
      setEditing(true)
      requestAnimationFrame(() => insertSnippet(apply))
      return
    }

    const el = ref.current
    if (!el) return

    const start = el.selectionStart ?? block.markdown.length
    const end = el.selectionEnd ?? start
    const selected = block.markdown.slice(start, end)
    const insertion = apply(selected)
    const next = `${block.markdown.slice(0, start)}${insertion}${block.markdown.slice(end)}`

    onChange({ markdown: next })

    requestAnimationFrame(() => {
      if (!ref.current) return
      const cursor = start + insertion.length
      ref.current.focus()
      ref.current.selectionStart = cursor
      ref.current.selectionEnd = cursor
      ref.current.style.height = 'auto'
      ref.current.style.height = `${ref.current.scrollHeight}px`
    })
  }

  function handleKeyDown(e) {
    if (e.key === '/' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const el = e.currentTarget
      const before = block.markdown.slice(0, el.selectionStart ?? 0)
      const lineStart = before.lastIndexOf('\n') + 1
      const currentLine = before.slice(lineStart)
      if (!currentLine.trim()) {
        e.preventDefault()
        setCommandsOpen(true)
      }
    }
    if (e.key === 'Escape') setCommandsOpen(false)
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
