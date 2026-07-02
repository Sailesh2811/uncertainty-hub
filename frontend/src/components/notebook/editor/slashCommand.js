// Slash-command menu for the notebook rich-text editor.
//
// Type "/" to open a Notion-style block menu. Built on @tiptap/suggestion with a
// dependency-free floating DOM popup (no tippy/floating-ui popover) so it stays
// in the codebase's lightweight grain. Each command deletes the "/query" range
// and runs a chain command.

import { Extension } from '@tiptap/core'
import { Suggestion } from '@tiptap/suggestion'
import { PluginKey } from '@tiptap/pm/state'

// ── command catalog ──────────────────────────────────────────────────────────
// `hint` is the small mono glyph shown on the left; `keywords` widen search.
const COMMANDS = [
  {
    title: 'Heading 1', hint: 'H1', keywords: 'title big heading h1',
    run: (c) => c.setNode('heading', { level: 1 }).run(),
  },
  {
    title: 'Heading 2', hint: 'H2', keywords: 'section heading h2',
    run: (c) => c.setNode('heading', { level: 2 }).run(),
  },
  {
    title: 'Heading 3', hint: 'H3', keywords: 'subsection heading h3',
    run: (c) => c.setNode('heading', { level: 3 }).run(),
  },
  {
    title: 'Text', hint: '¶', keywords: 'paragraph body plain text',
    run: (c) => c.setParagraph().run(),
  },
  {
    title: 'Bullet list', hint: '•', keywords: 'unordered bullet list points',
    run: (c) => c.toggleBulletList().run(),
  },
  {
    title: 'Numbered list', hint: '1.', keywords: 'ordered numbered list steps',
    run: (c) => c.toggleOrderedList().run(),
  },
  {
    title: 'To-do list', hint: '☑', keywords: 'task todo checklist checkbox',
    run: (c) => c.toggleTaskList().run(),
  },
  {
    title: 'Quote', hint: '❝', keywords: 'blockquote quote callout',
    run: (c) => c.toggleBlockquote().run(),
  },
  {
    title: 'Code block', hint: '</>', keywords: 'code snippet monospace pre',
    run: (c) => c.toggleCodeBlock().run(),
  },
  {
    title: 'Inline math', hint: '$x$', keywords: 'math latex equation inline formula ket',
    run: (c) => c.insertInlineMath({ latex: '\\ket{\\psi}' }).run(),
  },
  {
    title: 'Equation block', hint: '∑', keywords: 'math latex equation display block formula',
    run: (c) => c.insertBlockMath({ latex: '|\\alpha|^2 + |\\beta|^2 = 1' }).run(),
  },
  {
    title: 'Table', hint: '⊞', keywords: 'table grid rows columns',
    run: (c) => c.insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
  },
  {
    title: 'Divider', hint: '—', keywords: 'divider rule horizontal separator line',
    run: (c) => c.setHorizontalRule().run(),
  },
  {
    title: 'Image', hint: '🖼', keywords: 'image picture photo embed',
    run: (c) => {
      const src = window.prompt('Image URL')
      if (src) c.setImage({ src }).run()
      else c.run()
    },
  },
]

function filterCommands(query) {
  const q = (query || '').trim().toLowerCase()
  if (!q) return COMMANDS
  return COMMANDS.filter(
    (item) => item.title.toLowerCase().includes(q) || item.keywords.includes(q),
  )
}

// ── floating DOM popup (no external popover lib) ──────────────────────────────
function createMenuRenderer() {
  let el = null
  let items = []
  let selected = 0
  let onPick = () => {}

  function paint() {
    if (!el) return
    el.innerHTML = ''
    if (!items.length) {
      const empty = document.createElement('div')
      empty.className = 'nb-slash-empty'
      empty.textContent = 'No matching blocks'
      el.appendChild(empty)
      return
    }
    items.forEach((item, i) => {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = `nb-slash-item${i === selected ? ' is-active' : ''}`
      btn.innerHTML = `<span class="nb-slash-hint">${item.hint}</span><span class="nb-slash-title">${item.title}</span>`
      btn.addEventListener('mousedown', (e) => {
        e.preventDefault()
        onPick(item)
      })
      btn.addEventListener('mouseenter', () => {
        selected = i
        paint()
      })
      el.appendChild(btn)
    })
  }

  function position(rect) {
    if (!el || !rect) return
    const margin = 6
    const menuH = el.offsetHeight || 260
    const below = rect.bottom + menuH + margin < window.innerHeight
    el.style.left = `${Math.round(rect.left)}px`
    el.style.top = below
      ? `${Math.round(rect.bottom + margin)}px`
      : `${Math.round(rect.top - menuH - margin)}px`
  }

  return {
    onStart(props) {
      selected = 0
      items = props.items
      onPick = (item) => props.command(item)
      el = document.createElement('div')
      el.className = 'nb-slash-menu'
      document.body.appendChild(el)
      paint()
      position(props.clientRect?.())
    },
    onUpdate(props) {
      items = props.items
      if (selected >= items.length) selected = 0
      paint()
      position(props.clientRect?.())
    },
    onKeyDown(props) {
      const { key } = props.event
      if (key === 'Escape') {
        return true
      }
      if (!items.length) return false
      if (key === 'ArrowDown') {
        selected = (selected + 1) % items.length
        paint()
        return true
      }
      if (key === 'ArrowUp') {
        selected = (selected - 1 + items.length) % items.length
        paint()
        return true
      }
      if (key === 'Enter') {
        onPick(items[selected])
        return true
      }
      return false
    },
    onExit() {
      el?.remove()
      el = null
      items = []
    },
  }
}

// ── extension ────────────────────────────────────────────────────────────────
export const SlashCommand = Extension.create({
  name: 'slashCommand',

  addProseMirrorPlugins() {
    return [
      Suggestion({
        editor: this.editor,
        char: '/',
        pluginKey: new PluginKey('nb-slash'),
        // Only trigger at the start of a line / after whitespace.
        allowSpaces: false,
        startOfLine: false,
        items: ({ query }) => filterCommands(query),
        command: ({ editor, range, props }) => {
          const chain = editor.chain().focus().deleteRange(range)
          props.run(chain, editor)
        },
        render: createMenuRenderer,
      }),
    ]
  },
})

export default SlashCommand
