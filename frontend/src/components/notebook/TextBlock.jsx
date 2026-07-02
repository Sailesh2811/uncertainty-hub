// Text block: one focused writing surface with an explicit rendered preview.
// No split-screen editor. The preview renders KaTeX through MarkdownView so
// learners can confirm \ket{\psi}, fractions, matrices, and Greek symbols.

import { useState, useRef, useEffect, useMemo } from 'react'
import { Eye, PencilLine, Sparkles, Type } from 'lucide-react'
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
    id: 'link-note',
    label: '[[Note]]',
    title: 'Insert linked note',
    apply: (selected) => `[[${selected || 'Related note'}]]`,
  },
  {
    id: 'tip',
    label: 'Tip',
    title: 'Insert callout',
    apply: (selected) => `\n> [!tip] Study tip\n> ${selected || 'Write the key reminder here.'}\n`,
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
    id: 'born-rule',
    label: 'Born',
    title: 'Insert Born rule',
    apply: () => '$$ P(x) = |\\langle x | \\psi \\rangle|^2 $$',
  },
  {
    id: 'hadamard',
    label: 'H gate',
    title: 'Insert Hadamard transform',
    apply: () => '$$ H\\ket{0} = \\frac{\\ket{0} + \\ket{1}}{\\sqrt{2}} $$',
  },
  {
    id: 'matrix',
    label: 'Matrix',
    title: 'Insert column vector',
    apply: () => '$$ \\ket{0} = \\begin{bmatrix} 1 \\\\ 0 \\end{bmatrix} $$',
  },
]

const COMMAND_INSERTS = [
  { id: 'h1', label: 'Heading 1', hint: '# Big section', apply: (selected) => `\n# ${selected || 'Heading'}\n` },
  { id: 'h2', label: 'Heading 2', hint: '## Section', apply: QUICK_INSERTS[0].apply },
  { id: 'bullets', label: 'Bullet list', hint: 'Clean study bullets', apply: QUICK_INSERTS[1].apply },
  { id: 'tasks', label: 'Checklist', hint: 'Revision tasks', apply: QUICK_INSERTS[2].apply },
  { id: 'inline-math', label: 'Inline math', hint: '$\\ket{\\psi}$', apply: QUICK_INSERTS[3].apply },
  { id: 'display-math', label: 'Display equation', hint: '$$...$$', apply: QUICK_INSERTS[6].apply },
  { id: 'callout-tip', label: 'Tip callout', hint: 'Highlighted reminder', apply: QUICK_INSERTS[5].apply },
  {
    id: 'callout-formula',
    label: 'Formula callout',
    hint: 'Important equation',
    apply: (selected) => `\n> [!formula] Formula\n> ${selected || '$$ |\\alpha|^2 + |\\beta|^2 = 1 $$'}\n`,
  },
  {
    id: 'callout-question',
    label: 'Question callout',
    hint: 'What to revise',
    apply: (selected) => `\n> [!question] Check yourself\n> ${selected || 'What does this result mean?'}\n`,
  },
  { id: 'note-link', label: 'Linked note', hint: '[[Quantum Measurement]]', apply: QUICK_INSERTS[4].apply },
  { id: 'born', label: 'Born rule', hint: 'Measurement probability', apply: QUICK_INSERTS[8].apply },
  { id: 'matrix', label: 'Column vector', hint: 'bmatrix', apply: QUICK_INSERTS[10].apply },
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
  const [commandsOpen, setCommandsOpen] = useState(false)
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
            <button
              type="button"
              className="nb-text-mode-btn nb-command-menu-btn"
              onClick={() => setCommandsOpen((open) => !open)}
            >
              <Sparkles size={13} /> Commands
            </button>
          </div>
        </div>

        {commandsOpen && (
          <div className="nb-slash-menu" role="menu">
            <div className="nb-slash-menu-head">Insert block content</div>
            {COMMAND_INSERTS.map((item) => (
              <button
                key={item.id}
                type="button"
                className="nb-slash-item"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertSnippet(item.apply)}
              >
                <span>{item.label}</span>
                <small>{item.hint}</small>
              </button>
            ))}
          </div>
        )}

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
          onKeyDown={handleKeyDown}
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
