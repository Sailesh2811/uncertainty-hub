// Single-document note editor (TipTap / ProseMirror).
//
// The whole note is ONE editor: prose flows continuously (cross-block selection,
// backspace-merge, Enter-to-split all come for free), while runnable code and
// embedded circuits are atom node-views living in the same document. On every
// change the doc is serialized back to the note's stored block array (docBlocks),
// so search / export / templates / backlinks keep working untouched.

import { useRef, useCallback, useEffect, useState } from 'react'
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
import { blocksToDoc, docToBlocks } from '../../lib/notebook/docBlocks.js'
import BubbleToolbar from './BubbleToolbar.jsx'
import WikiLink from './extensions/WikiLink.js'
import Callout from './extensions/Callout.js'
import RunnableCode from './extensions/RunnableCode.js'
import CircuitNode from './extensions/CircuitNode.js'
import { SlashCommand } from './extensions/SlashCommand.js'
import { WikiSuggestion } from './extensions/WikiSuggestion.js'
import { toastError } from './ui/toast.js'
import MathPopover from './MathPopover.jsx'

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

// Screen readers get nothing from a bare embedded image, so default the alt
// text to the file name — better than silence, even if not hand-written.
function altFromFileName(name) {
  return (name || '').replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ').trim() || 'Embedded image'
}

function insertImageFile(editor, file) {
  if (!file || !file.type.startsWith('image/')) return
  if (file.size > IMAGE_MAX_BYTES) {
    toastError('Image is too large to embed (max ~1.5 MB). Notes are stored locally in your browser.')
    return
  }
  const reader = new FileReader()
  reader.onload = () =>
    editor.chain().focus().setImage({ src: String(reader.result), alt: altFromFileName(file.name) }).run()
  reader.readAsDataURL(file)
}

export default function NoteDocument({ initialContent, onChange, autoFocus }) {
  const initial = useRef(initialContent) // captured once — never re-set (would reset the caret)
  const onChangeRef = useRef(onChange)
  const navigate = useNavigate()
  const fileRef = useRef(null)
  const editorRef = useRef(null)
  const mathClickRef = useRef(null)

  // Equation editor session: null | {mode:'insert'|'edit', display, latex, pos, typeName}
  const [mathEdit, setMathEdit] = useState(null)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  const closeMath = useCallback(() => setMathEdit(null), [])
  const handlePickImage = useCallback(() => fileRef.current?.click(), [])
  const handleInsertEquation = useCallback(
    () => setMathEdit({ mode: 'insert', display: 'block', latex: '', seq: Date.now() }),
    [],
  )

  // Clicking a rendered math node opens the editor on it.
  useEffect(() => {
    mathClickRef.current = (node, pos) =>
      setMathEdit({
        mode: 'edit',
        display: node.type.name === 'inlineMath' ? 'inline' : 'block',
        latex: node.attrs?.latex || '',
        pos,
        typeName: node.type.name,
        seq: Date.now(),
      })
  }, [])

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Placeholder.configure({
        placeholder: "Write, or press '/' for blocks · '[[' to link a note",
      }),
      // The extension has no built-in editor — route clicks (on both block and
      // inline math) to our popover. onClick lives under block/inlineOptions, not
      // at the top level. The ref is only read inside the click handler (a user
      // action), never in render.
      // eslint-disable-next-line react-hooks/refs
      Mathematics.configure({
        katexOptions: { macros: KATEX_MACROS, throwOnError: false },
        blockOptions: { onClick: (node, pos) => mathClickRef.current?.(node, pos) },
        inlineOptions: { onClick: (node, pos) => mathClickRef.current?.(node, pos) },
      }),
      Highlight,
      MdTaskList,
      MdTaskItem.configure({ nested: true }),
      Image.configure({ inline: false, allowBase64: true }),
      WikiLink,
      Callout,
      RunnableCode,
      CircuitNode,
      WikiSuggestion.configure({ getNotes: () => listNotes() }),
      // eslint-disable-next-line react-hooks/refs
      SlashCommand.configure({ onPickImage: handlePickImage, onInsertEquation: handleInsertEquation }),
      Markdown,
    ],
    autofocus: autoFocus ? 'end' : false,
    content: '',
    editorProps: {
      attributes: { class: 'nb-prose nb-doc-prose' },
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
        const img = Array.from(event.clipboardData?.files || []).find((f) => f.type.startsWith('image/'))
        if (img && editorRef.current) {
          event.preventDefault()
          insertImageFile(editorRef.current, img)
          return true
        }
        return false
      },
      handleDrop: (view, event) => {
        const img = Array.from(event.dataTransfer?.files || []).find((f) => f.type.startsWith('image/'))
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
      const manager = editor.storage.markdown?.manager
      if (!manager) return
      try {
        editor.commands.setContent(blocksToDoc(manager, initial.current), { emitUpdate: false })
      } catch {
        /* leave the empty doc if the stored content can't be parsed */
      }
    },
    onUpdate: ({ editor }) => {
      const manager = editor.storage.markdown?.manager
      if (!manager) return
      onChangeRef.current?.(docToBlocks(manager, editor.getJSON()))
    },
  })

  const onFilePick = useCallback(
    (e) => {
      const file = e.target.files?.[0]
      if (file && editor) insertImageFile(editor, file)
      e.target.value = ''
    },
    [editor],
  )

  const submitMath = (latex) => {
    if (!editor || !mathEdit) return
    if (mathEdit.mode === 'insert') {
      const chain = editor.chain().focus()
      if (mathEdit.display === 'inline') chain.insertInlineMath({ latex }).run()
      else chain.insertBlockMath({ latex }).run()
    } else {
      const { pos } = mathEdit
      editor
        .chain()
        .focus()
        .command(({ tr }) => {
          if (tr.doc.nodeAt(pos)) tr.setNodeAttribute(pos, 'latex', latex)
          return true
        })
        .run()
    }
    setMathEdit(null)
  }

  const deleteMath = () => {
    if (editor && mathEdit?.mode === 'edit') {
      const { pos } = mathEdit
      editor
        .chain()
        .focus()
        .command(({ tr }) => {
          const node = tr.doc.nodeAt(pos)
          if (node) tr.delete(pos, pos + node.nodeSize)
          return true
        })
        .run()
    }
    setMathEdit(null)
  }

  return (
    <div className="nb-doc">
      {editor && (
        <BubbleMenu
          editor={editor}
          options={{ placement: 'top' }}
          shouldShow={({ editor, state }) =>
            editor.isEditable &&
            !state.selection.empty &&
            !editor.isActive('image') &&
            !editor.isActive('runnableCode') &&
            !editor.isActive('circuitNode') &&
            !editor.isActive('codeBlock')
          }
        >
          <BubbleToolbar editor={editor} />
        </BubbleMenu>
      )}
      <EditorContent editor={editor} className="nb-doc-content" />
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFilePick} />
      {mathEdit && (
        <MathPopover key={mathEdit.seq} state={mathEdit} onSubmit={submitMath} onDelete={deleteMath} onClose={closeMath} />
      )}
    </div>
  )
}
