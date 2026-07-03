import { useState, useRef, useEffect } from 'react'
import { Bold, Italic, Code2, List, ListOrdered, Link, Sigma, Eye, Pencil } from 'lucide-react'
import MarkdownView from './MarkdownView.jsx'

const TOOLS = [
  { label: 'Bold', icon: Bold, before: '**', after: '**', fallback: 'bold text' },
  { label: 'Italic', icon: Italic, before: '*', after: '*', fallback: 'italic text' },
  { label: 'Inline code', icon: Code2, before: '`', after: '`', fallback: 'code' },
  { label: 'Bullet list', icon: List, line: '- ' },
  { label: 'Numbered list', icon: ListOrdered, line: '1. ' },
  { label: 'Link', icon: Link, before: '[', after: '](https://)', fallback: 'link text' },
  { label: 'Math', icon: Sigma, before: '$', after: '$', fallback: '\\ket{\\psi}' },
]

export default function TextBlock({ block, onChange, autoFocus }) {
  const [editing, setEditing] = useState(autoFocus || !block.markdown)
  const ref = useRef(null)

  useEffect(() => {
    if (!editing || !ref.current) return
    const el = ref.current
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
    el.focus()
  }, [editing])

  function handleInput(e) {
    onChange({ markdown: e.target.value })
    e.target.style.height = 'auto'
    e.target.style.height = `${e.target.scrollHeight}px`
  }

  function format(tool) {
    const el = ref.current
    if (!el) return
    const start = el.selectionStart
    const end = el.selectionEnd
    if (tool.line) {
      const lineStart = block.markdown.lastIndexOf('\n', Math.max(0, start - 1)) + 1
      onChange({ markdown: block.markdown.slice(0, lineStart) + tool.line + block.markdown.slice(lineStart) })
      requestAnimationFrame(() => { el.focus(); el.selectionStart = el.selectionEnd = start + tool.line.length })
      return
    }
    const content = block.markdown.slice(start, end) || tool.fallback
    onChange({ markdown: block.markdown.slice(0, start) + tool.before + content + tool.after + block.markdown.slice(end) })
    requestAnimationFrame(() => { el.focus(); el.selectionStart = start + tool.before.length; el.selectionEnd = start + tool.before.length + content.length })
  }

  if (editing) return (
    <div className="nb-text-compose">
      <div className="nb-text-toolbar" aria-label="Text formatting">
        {TOOLS.map((tool) => { const Icon = tool.icon; return <button key={tool.label} type="button" onClick={() => format(tool)} title={tool.label} aria-label={tool.label}><Icon size={14} /></button> })}
        <span className="nb-text-toolbar-spacer" />
        <button type="button" className="nb-text-mode" onClick={() => setEditing(false)}><Eye size={14} /> Preview</button>
      </div>
      <textarea ref={ref} className="nb-text-editor" value={block.markdown} onChange={handleInput} placeholder="Write your notes… Use the toolbar or Markdown." spellCheck="true" />
    </div>
  )

  return (
    <div className="nb-text-view" role="button" tabIndex={0} onClick={() => setEditing(true)} onKeyDown={(e) => { if (e.key === 'Enter') setEditing(true) }}>
      <button type="button" className="nb-text-edit-btn" onClick={(e) => { e.stopPropagation(); setEditing(true) }}><Pencil size={13} /> Edit</button>
      <MarkdownView markdown={block.markdown} />
    </div>
  )
}
