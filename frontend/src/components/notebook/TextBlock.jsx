// WYSIWYG text block for the notebook (TipTap / ProseMirror).
//
// Notion-style editing: a floating toolbar on selection (no persistent chrome),
// `/` slash menu for blocks, `[[` wiki-link autocomplete, live Markdown input
// rules, task lists, highlight, callouts and images. Storage stays plain
// Markdown in block.markdown via @tiptap/markdown, so search / .md + PDF export
// and note-card previews keep working. Every custom node round-trips to Markdown.

import { useRef, useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useEditor, EditorContent } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import { Mathematics } from '@tiptap/extension-mathematics'
import { Markdown } from '@tiptap/markdown'
import Highlight from '@tiptap/extension-highlight'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import Image from '@tiptap/extension-image'
import 'katex/dist/katex.min.css'
import { KATEX_MACROS } from '../../lib/mathNormalize.js'
import { listNotes } from '../../lib/notebook/notebookStore.js'
import BubbleToolbar from './BubbleToolbar.jsx'
import WikiLink from './extensions/WikiLink.js'
import Callout from './extensions/Callout.js'
import { SlashCommand } from './extensions/SlashCommand.js'
import { WikiSuggestion } from './extensions/WikiSuggestion.js'

const IMAGE_MAX_BYTES = 1.5 * 1024 * 1024 // keep localStorage sane (~5 MB cap)

// Task nodes: parsing is native to @tiptap/markdown, rendering is not — add it.
const MdTaskList = TaskList.extend({
  renderMarkdown(node, helpers) {
    return helpers.renderChildren(node.content, '\n')
  },
})
const MdTaskItem = TaskItem.extend({
  renderMarkdown(node, helpers) {
    const box = node.attrs.checked ? '[x]' : '[ ]'
    return `- ${box} ${helpers.renderChildren(node.content).trim()}`
  },
})

function insertImageFile(editor, file) {
  if (!file || !file.type.startsWith('image/')) return
  if (file.size > IMAGE_MAX_BYTES) {
    window.alert('Image is too large to embed (max ~1.5 MB). Notes are stored locally in your browser.')
    return
  }
  const reader = new FileReader()
  reader.onload = () => editor.chain().focus().setImage({ src: String(reader.result) }).run()
  reader.readAsDataURL(file)
}

export default function TextBlock({ block, onChange, onInsertOuter, autoFocus }) {
  const initialMarkdown = useRef(block.markdown || '')
  const navigate = useNavigate() // stable across renders (react-router)
  const insertOuterRef = useRef(onInsertOuter)
  const fileRef = useRef(null)
  const editorRef = useRef(null)

  // Keep the latest outer-insert callback without recreating the editor.
  useEffect(() => {
    insertOuterRef.current = onInsertOuter
  }, [onInsertOuter])

  const handleInsertOuter = useCallback((type) => insertOuterRef.current?.(type), [])
  const handlePickImage = useCallback(() => fileRef.current?.click(), [])

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Placeholder.configure({
        placeholder: "Write, or press '/' for blocks · '[[' to link a note",
      }),
      Mathematics.configure({ katexOptions: { macros: KATEX_MACROS, throwOnError: false } }),
      Highlight,
      MdTaskList,
      MdTaskItem.configure({ nested: true }),
      Image.configure({ inline: false, allowBase64: true }),
      WikiLink,
      Callout,
      WikiSuggestion.configure({ getNotes: () => listNotes() }),
      // These handlers read refs only when a slash item is chosen (user action),
      // never during render; the refs keep the post-reorder index/target correct.
      // eslint-disable-next-line react-hooks/refs
      SlashCommand.configure({
        onInsertOuter: handleInsertOuter,
        onPickImage: handlePickImage,
      }),
      Markdown,
    ],
    autofocus: autoFocus ? 'end' : false,
    content: '',
    editorProps: {
      attributes: { class: 'nb-prose' },
      handleClickOn: (view, pos, node, nodePos, event) => {
        if (node.type.name !== 'wikiLink') return false
        event.preventDefault()
        const { label, noteId } = node.attrs
        const notes = listNotes()
        const target =
          (noteId && notes.find((n) => n.id === noteId)) ||
          notes.find((n) => (n.title || '').trim().toLowerCase() === (label || '').trim().toLowerCase())
        navigate(target ? `/notebook/${target.id}` : `/notebook?search=${encodeURIComponent(label || '')}`)
        return true
      },
      handlePaste: (view, event) => {
        const files = Array.from(event.clipboardData?.files || [])
        const img = files.find((f) => f.type.startsWith('image/'))
        if (img && editorRef.current) {
          event.preventDefault()
          insertImageFile(editorRef.current, img)
          return true
        }
        return false
      },
      handleDrop: (view, event) => {
        const files = Array.from(event.dataTransfer?.files || [])
        const img = files.find((f) => f.type.startsWith('image/'))
        if (img && editorRef.current) {
          event.preventDefault()
          insertImageFile(editorRef.current, img)
          return true
        }
        return false
      },
    },
    onCreate: ({ editor }) => {
      editorRef.current = editor
      const md = initialMarkdown.current
      if (!md) return
      try {
        editor.commands.setContent(editor.markdown.parse(md), { emitUpdate: false })
      } catch {
        editor.commands.setContent(md, { emitUpdate: false })
      }
    },
    onUpdate: ({ editor }) => onChange({ markdown: editor.getMarkdown() }),
  })

  const onFilePick = useCallback(
    (e) => {
      const file = e.target.files?.[0]
      if (file && editor) insertImageFile(editor, file)
      e.target.value = ''
    },
    [editor],
  )

  return (
    <div className="nb-rte">
      {editor && (
        <BubbleMenu
          editor={editor}
          options={{ placement: 'top' }}
          shouldShow={({ editor, state }) =>
            editor.isEditable &&
            !state.selection.empty &&
            !editor.isActive('image') &&
            !editor.isActive('codeBlock')
          }
        >
          <BubbleToolbar editor={editor} />
        </BubbleMenu>
      )}
      <EditorContent editor={editor} className="nb-rte-content" />
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFilePick} />
    </div>
  )
}
