// Text block: one focused writing surface with an explicit rendered preview.
// No split-screen editor. The preview renders KaTeX through MarkdownView so
// learners can confirm \ket{\psi}, fractions, matrices, and Greek symbols.

import { useState, useRef, useEffect, useMemo } from 'react'
import { Eye, PencilLine, Type } from 'lucide-react'
import MarkdownView from './MarkdownView.jsx'

const QUICK_INSERTS = [
  {
    id: 'heading',
    label: 'H2',
    title: 'Insert section heading',
    apply: (selected) => `\n## ${selected || 'Heading'}\n`,
  },
  {
    id: 'bullet',
    label: '• List',
    title: 'Insert bullet list',
    apply: (selected) => selected
      ? selected.split('\n').map((line) => `- ${line || 'Point'}`).join('\n')
      : '- First point\n- Second point',
  },
  {
    id: 'check',
    label: '☑ Task',
    title: 'Insert checklist',
    apply: (selected) => selected
      ? selected.split('\n').map((line) => `- [ ] ${line || 'Task'}`).join('\n')
      : '- [ ] Task',
  },
  {
    id: 'inline-math',
    label: '$ψ$',
    title: 'Insert inline math',
    apply: (selected) => `$${selected || '\\ket{\\psi}'}$`,
  },
  {
    id: 'block-math',
    label: '$$',
    title: 'Insert display math',
    apply: (selected) => `\n$$\n${selected || '\\ket{\\psi} = \\alpha\\ket{0} + \\beta\\ket{1}'}\n$$\n`,
  },
  {
    id: 'normalization',
    label: '|α|²',
    title: 'Insert normalization equation',
    apply: () => '$$ |\\alpha|^2 + |\\beta|^2 = 1 $$',
  },
  {
    id: 'matrix',
    label: 'Matrix',
    title: 'Insert column vector',
    apply: () => '$$ \\ket{0} = \\begin{bmatrix} 1 \\\\ 0 \\end{bmatrix} $$',
  },
]

function getStats(markdown = '') {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$[^$\n]+?\$/g, ' ')
    .replace(/[#>*_`[\](){}\\|-]/g, ' ')
    .trim()

  const words = plain ? plain.split(/\s+/).filter(Boolean).length : 0
  return { words, chars: markdown.length }
}

export default function TextBlock({ block, onChange, autoFocus }) {
  const [editing, setEditing] = useState(autoFocus || !block.markdown)
  const ref = useRef(null)
  const stats = useMemo(() => getStats(block.markdown), [block.markdown])

  useEffect(() => {
    if (editing && ref.current) {
      const el = ref.current
      el.style.height = 'auto'
      el.style.height = `${el.scrollHeight}px`
      if (autoFocus || !block.markdown) el.focus()
    }
  }, [editing, autoFocus, block.markdown])

  function handleInput(e) {
    onChange({ markdown: e.target.value })
    const el = e.target
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }

  function insertSnippet(apply) {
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

  if (editing) {
    return (
      <div className="nb-text-shell is-editing nb-text-single-screen">
        <div className="nb-text-toolbar">
          <span className="nb-text-toolbar-label">
            <Type size={13} /> Markdown editor
          </span>
          <div className="nb-text-toolbar-actions">
            <span className="nb-text-stats">
              {stats.words} words · {stats.chars} chars
            </span>
            <button className="nb-text-mode-btn" onClick={() => setEditing(false)}>
              <Eye size={13} /> Render preview
            </button>
          </div>
        </div>

        <div className="nb-insert-toolbar" aria-label="Markdown and math shortcuts">
          {QUICK_INSERTS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="nb-insert-chip"
              title={item.title}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insertSnippet(item.apply)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <textarea
          ref={ref}
          className="nb-text-editor nb-text-editor-single"
          value={block.markdown}
          onChange={handleInput}
          placeholder="Write notes here… Try $\ket{\psi}$, $$ |\alpha|^2 + |\beta|^2 = 1 $$, headings, lists, and checklists."
          spellCheck="true"
        />

        <div className="nb-text-help">
          Press <strong>Render preview</strong> to view formatted Markdown and KaTeX. Use <code>$...$</code> inline and <code>$$...$$</code> for display equations.
        </div>
      </div>
    )
  }

  return (
    <div className="nb-text-shell nb-text-single-screen">
      <div className="nb-text-toolbar">
        <span className="nb-text-toolbar-label">
          <Eye size={13} /> Rendered preview
        </span>
        <div className="nb-text-toolbar-actions">
          <span className="nb-text-stats">
            {stats.words} words · {stats.chars} chars
          </span>
          <button className="nb-text-mode-btn" onClick={() => setEditing(true)}>
            <PencilLine size={13} /> Edit
          </button>
        </div>
      </div>

      <div
        className="nb-text-view nb-text-preview-full"
        role="button"
        tabIndex={0}
        onClick={() => setEditing(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') setEditing(true)
        }}
      >
        <MarkdownView markdown={block.markdown} />
      </div>
    </div>
  )
}
