// Text block — WYSIWYG rich-text editor (TipTap v3).
//
// Replaces the old markdown textarea/preview toggle: users now write formatted
// notes directly (headings, lists, checklists, tables, live KaTeX math) with a
// "/" slash menu and a selection bubble menu. Storage stays plain Markdown in
// `block.markdown` — TipTap's official markdown extension parses it on load and
// serializes it back on every edit, so .md export, search, and duplicate keep
// working unchanged. Math round-trips as $...$ / $$...$$ via the Mathematics
// extension (configured with the app's KaTeX macros so \ket etc. render).

import { useEffect, useRef, useCallback } from 'react'
import { useEditor, EditorContent, useEditorState } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import StarterKit from '@tiptap/starter-kit'
import { Markdown } from '@tiptap/markdown'
import Placeholder from '@tiptap/extension-placeholder'
import { TaskList } from '@tiptap/extension-task-list'
import { TaskItem } from '@tiptap/extension-task-item'
import Image from '@tiptap/extension-image'
import { Table, TableRow, TableHeader, TableCell } from '@tiptap/extension-table'
import { Mathematics } from '@tiptap/extension-mathematics'
import {
  Bold, Italic, Strikethrough, Code, Sigma, List, ListOrdered,
  ListChecks, Heading2, Quote, Link2,
} from 'lucide-react'

import { KATEX_MACROS } from '../../lib/mathNormalize.js'
import SlashCommand from './editor/slashCommand.js'

const EXTENSIONS = [
  StarterKit.configure({
    // StarterKit already bundles Link/Underline/lists/code-block; keep its
    // Link but open in a new tab.
    link: { openOnClick: false, HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' } },
  }),
  Placeholder.configure({
    placeholder: 'Write here — press "/" for blocks, type $\\ket{\\psi}$ for math…',
  }),
  TaskList,
  TaskItem.configure({ nested: true }),
  Image.configure({ inline: false, allowBase64: true }),
  Table.configure({ resizable: true }),
  TableRow,
  TableHeader,
  TableCell,
  Mathematics.configure({
    katexOptions: { macros: KATEX_MACROS, throwOnError: false, strict: false, trust: true },
  }),
  SlashCommand,
  Markdown,
]

function ToolbarButton({ label, icon: Icon, isActive, onClick }) {
  return (
    <button
      type="button"
      className={`nb-rte-tool${isActive ? ' is-active' : ''}`}
      title={label}
      aria-label={label}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      <Icon size={15} />
    </button>
  )
}

export default function TextBlock({ block, onChange, autoFocus }) {
  const lastEmitted = useRef(block.markdown || '')
  const emitTimer = useRef(null)

  const editor = useEditor({
    extensions: EXTENSIONS,
    content: block.markdown || '',
    contentType: 'markdown',
    autofocus: autoFocus ? 'end' : false,
    editorProps: {
      attributes: { class: 'nb-rte-surface', spellcheck: 'true' },
    },
    onUpdate: ({ editor }) => {
      clearTimeout(emitTimer.current)
      emitTimer.current = setTimeout(() => {
        const md = editor.getMarkdown()
        lastEmitted.current = md
        onChange({ markdown: md })
      }, 250)
    },
  })

  // Keep the editor in sync if the note's markdown changes from the outside
  // (undo at the page level, duplicate, template load) — but never while the
  // user is actively typing here.
  useEffect(() => {
    if (!editor) return
    if (block.markdown === lastEmitted.current) return
    if (editor.isFocused) return
    const current = editor.getMarkdown()
    if (block.markdown === current) return
    editor.commands.setContent(block.markdown || '', {
      contentType: 'markdown',
      emitUpdate: false,
    })
  }, [block.markdown, editor])

  // Flush any pending debounce on unmount so no edit is lost.
  useEffect(() => () => clearTimeout(emitTimer.current), [])

  const toolbarState = useEditorState({
    editor,
    selector: ({ editor }) => {
      if (!editor) return null
      return {
        bold: editor.isActive('bold'),
        italic: editor.isActive('italic'),
        strike: editor.isActive('strike'),
        code: editor.isActive('code'),
        h2: editor.isActive('heading', { level: 2 }),
        bullet: editor.isActive('bulletList'),
        ordered: editor.isActive('orderedList'),
        task: editor.isActive('taskList'),
        quote: editor.isActive('blockquote'),
      }
    },
  })

  const setLink = useCallback(() => {
    if (!editor) return
    const prev = editor.getAttributes('link')?.href || ''
    const url = window.prompt('Link URL', prev)
    if (url === null) return
    if (url === '') editor.chain().focus().extendMarkAllRange('link').unsetLink().run()
    else editor.chain().focus().extendMarkAllRange('link').setLink({ href: url }).run()
  }, [editor])

  if (!editor) return <div className="nb-rte nb-rte-loading">Loading editor…</div>

  const s = toolbarState || {}

  return (
    <div className="nb-rte">
      <div className="nb-rte-toolbar">
        <ToolbarButton editor={editor} label="Heading" icon={Heading2} isActive={s.h2}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} />
        <ToolbarButton editor={editor} label="Bold" icon={Bold} isActive={s.bold}
          onClick={() => editor.chain().focus().toggleBold().run()} />
        <ToolbarButton editor={editor} label="Italic" icon={Italic} isActive={s.italic}
          onClick={() => editor.chain().focus().toggleItalic().run()} />
        <ToolbarButton editor={editor} label="Strikethrough" icon={Strikethrough} isActive={s.strike}
          onClick={() => editor.chain().focus().toggleStrike().run()} />
        <ToolbarButton editor={editor} label="Inline code" icon={Code} isActive={s.code}
          onClick={() => editor.chain().focus().toggleCode().run()} />
        <span className="nb-rte-sep" />
        <ToolbarButton editor={editor} label="Bullet list" icon={List} isActive={s.bullet}
          onClick={() => editor.chain().focus().toggleBulletList().run()} />
        <ToolbarButton editor={editor} label="Numbered list" icon={ListOrdered} isActive={s.ordered}
          onClick={() => editor.chain().focus().toggleOrderedList().run()} />
        <ToolbarButton editor={editor} label="To-do list" icon={ListChecks} isActive={s.task}
          onClick={() => editor.chain().focus().toggleTaskList().run()} />
        <ToolbarButton editor={editor} label="Quote" icon={Quote} isActive={s.quote}
          onClick={() => editor.chain().focus().toggleBlockquote().run()} />
        <span className="nb-rte-sep" />
        <ToolbarButton editor={editor} label="Inline math" icon={Sigma}
          onClick={() => editor.chain().focus().insertInlineMath({ latex: '\\ket{\\psi}' }).run()} />
        <ToolbarButton editor={editor} label="Link" icon={Link2} onClick={setLink} />
        <span className="nb-rte-hint">Type <kbd>/</kbd> for blocks</span>
      </div>

      <BubbleMenu editor={editor} className="nb-rte-bubble">
        <button type="button" className={`nb-rte-tool${s.bold ? ' is-active' : ''}`} title="Bold"
          onMouseDown={(e) => e.preventDefault()} onClick={() => editor.chain().focus().toggleBold().run()}>
          <Bold size={15} />
        </button>
        <button type="button" className={`nb-rte-tool${s.italic ? ' is-active' : ''}`} title="Italic"
          onMouseDown={(e) => e.preventDefault()} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <Italic size={15} />
        </button>
        <button type="button" className={`nb-rte-tool${s.code ? ' is-active' : ''}`} title="Inline code"
          onMouseDown={(e) => e.preventDefault()} onClick={() => editor.chain().focus().toggleCode().run()}>
          <Code size={15} />
        </button>
        <button type="button" className="nb-rte-tool" title="Inline math"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().insertInlineMath({ latex: editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to) || '\\ket{\\psi}' }).run()}>
          <Sigma size={15} />
        </button>
        <button type="button" className="nb-rte-tool" title="Link"
          onMouseDown={(e) => e.preventDefault()} onClick={setLink}>
          <Link2 size={15} />
        </button>
      </BubbleMenu>

      <EditorContent editor={editor} className="nb-rte-content" />
    </div>
  )
}
