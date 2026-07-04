// WYSIWYG text block for the notebook.
//
// A TipTap (ProseMirror) editor: bold looks bold, headings look like headings,
// and equations render live as you type — no Markdown syntax required. Storage
// stays plain Markdown (block.markdown) via @tiptap/markdown, so search,
// .md/PDF export and note-card previews keep working unchanged.

import { useState, useRef, useEffect, useCallback } from 'react'
import { useEditor, EditorContent, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import { Mathematics } from '@tiptap/extension-mathematics'
import { Markdown } from '@tiptap/markdown'
import 'katex/dist/katex.min.css'
import {
  Bold, Italic, Strikethrough, Code, Heading1, Heading2, List, ListOrdered,
  TextQuote, Braces, Link as LinkIcon, Sigma, SquareFunction, Superscript,
  Sparkles, ChevronDown,
} from 'lucide-react'
import { KATEX_MACROS } from '../../lib/mathNormalize.js'
import { SYMBOL_GROUPS, FORMULA_TEMPLATES } from './editorActions.js'

function TbButton({ title, active, disabled, onClick, children }) {
  return (
    <button
      type="button"
      className={`nb-tb-btn${active ? ' is-active' : ''}`}
      title={title}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()} // don't steal focus from the editor
      onClick={onClick}
    >
      {children}
    </button>
  )
}

export default function TextBlock({ block, onChange, autoFocus }) {
  const initialMarkdown = useRef(block.markdown || '')
  const [active, setActive] = useState(Boolean(autoFocus))
  const [openMenu, setOpenMenu] = useState(null) // 'symbols' | 'formula' | null
  const containerRef = useRef(null)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Placeholder.configure({
        placeholder: 'Write here…  use the toolbar for formatting & formulas, or type $\\ket{\\psi}$ for math.',
      }),
      Mathematics.configure({
        katexOptions: { macros: KATEX_MACROS, throwOnError: false },
      }),
      Markdown,
    ],
    autofocus: autoFocus ? 'end' : false,
    content: '',
    editorProps: { attributes: { class: 'nb-prose' } },
    onCreate: ({ editor }) => {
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

  // Toolbar active-state, recomputed on every selection/content change.
  const st = useEditorState({
    editor,
    selector: ({ editor }) => (editor ? {
      bold: editor.isActive('bold'),
      italic: editor.isActive('italic'),
      strike: editor.isActive('strike'),
      code: editor.isActive('code'),
      h1: editor.isActive('heading', { level: 1 }),
      h2: editor.isActive('heading', { level: 2 }),
      bullet: editor.isActive('bulletList'),
      ordered: editor.isActive('orderedList'),
      quote: editor.isActive('blockquote'),
      codeblock: editor.isActive('codeBlock'),
      link: editor.isActive('link'),
    } : {}),
  }) || {}

  // Close an open palette when clicking outside of it.
  useEffect(() => {
    if (!openMenu) return
    function onDown(e) {
      if (!e.target.closest?.('.nb-tb-menu')) setOpenMenu(null)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [openMenu])

  const cmd = useCallback((fn) => {
    if (!editor) return
    fn(editor.chain().focus()).run()
  }, [editor])

  function setLink() {
    if (!editor) return
    const prev = editor.getAttributes('link').href
    const url = window.prompt('Link URL', prev || 'https://')
    if (url === null) return
    if (url === '') editor.chain().focus().unsetLink().run()
    else editor.chain().focus().toggleLink({ href: url }).run()
  }

  function insertSymbol(item) {
    cmd((c) => c.insertInlineMath({ latex: item.tex }))
  }

  function insertFormula(tpl) {
    cmd((c) => c.insertBlockMath({ latex: tpl.tex }))
    setOpenMenu(null)
  }

  function handleContainerBlur(e) {
    if (containerRef.current?.contains(e.relatedTarget)) return
    setActive(false)
    setOpenMenu(null)
  }

  return (
    <div
      className={`nb-rte${active ? ' is-active' : ''}`}
      ref={containerRef}
      onFocus={() => setActive(true)}
      onBlur={handleContainerBlur}
    >
      {active && (
        <div className="nb-rte-toolbar">
          <div className="nb-tb-group">
            <TbButton title="Bold (Ctrl+B)" active={st.bold} onClick={() => cmd((c) => c.toggleBold())}><Bold size={15} /></TbButton>
            <TbButton title="Italic (Ctrl+I)" active={st.italic} onClick={() => cmd((c) => c.toggleItalic())}><Italic size={15} /></TbButton>
            <TbButton title="Strikethrough" active={st.strike} onClick={() => cmd((c) => c.toggleStrike())}><Strikethrough size={15} /></TbButton>
            <TbButton title="Inline code" active={st.code} onClick={() => cmd((c) => c.toggleCode())}><Code size={15} /></TbButton>
            <TbButton title="Link (Ctrl+K)" active={st.link} onClick={setLink}><LinkIcon size={15} /></TbButton>
          </div>

          <div className="nb-tb-group">
            <TbButton title="Heading 1" active={st.h1} onClick={() => cmd((c) => c.toggleHeading({ level: 1 }))}><Heading1 size={15} /></TbButton>
            <TbButton title="Heading 2" active={st.h2} onClick={() => cmd((c) => c.toggleHeading({ level: 2 }))}><Heading2 size={15} /></TbButton>
          </div>

          <div className="nb-tb-group">
            <TbButton title="Bullet list" active={st.bullet} onClick={() => cmd((c) => c.toggleBulletList())}><List size={15} /></TbButton>
            <TbButton title="Numbered list" active={st.ordered} onClick={() => cmd((c) => c.toggleOrderedList())}><ListOrdered size={15} /></TbButton>
            <TbButton title="Quote" active={st.quote} onClick={() => cmd((c) => c.toggleBlockquote())}><TextQuote size={15} /></TbButton>
            <TbButton title="Code block" active={st.codeblock} onClick={() => cmd((c) => c.toggleCodeBlock())}><Braces size={15} /></TbButton>
          </div>

          <div className="nb-tb-group">
            <TbButton title="Inline equation" onClick={() => cmd((c) => c.insertInlineMath({ latex: '\\psi' }))}><Sigma size={15} /></TbButton>
            <TbButton title="Block equation" onClick={() => cmd((c) => c.insertBlockMath({ latex: 'E = mc^2' }))}><SquareFunction size={15} /></TbButton>
          </div>

          <div className="nb-tb-group">
            <div className="nb-tb-menu">
              <button
                type="button"
                className={`nb-tb-btn nb-tb-btn-wide${openMenu === 'symbols' ? ' is-open' : ''}`}
                title="Insert a symbol"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setOpenMenu((m) => (m === 'symbols' ? null : 'symbols'))}
              >
                <Superscript size={15} /> Symbols <ChevronDown size={12} />
              </button>
              {openMenu === 'symbols' && (
                <div className="nb-tb-pop nb-tb-pop-symbols">
                  {SYMBOL_GROUPS.map((grp) => (
                    <div className="nb-tb-popgroup" key={grp.label}>
                      <span className="nb-tb-poplabel">{grp.label}</span>
                      <div className="nb-tb-symgrid">
                        {grp.items.map((item) => (
                          <button
                            key={item.tex}
                            type="button"
                            className="nb-tb-sym"
                            title={item.tex}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => insertSymbol(item)}
                          >
                            {item.display}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="nb-tb-menu">
              <button
                type="button"
                className={`nb-tb-btn nb-tb-btn-wide${openMenu === 'formula' ? ' is-open' : ''}`}
                title="Insert a ready-made equation"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setOpenMenu((m) => (m === 'formula' ? null : 'formula'))}
              >
                <Sparkles size={15} /> Formulas <ChevronDown size={12} />
              </button>
              {openMenu === 'formula' && (
                <div className="nb-tb-pop nb-tb-pop-formula">
                  {FORMULA_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      className="nb-tb-formula"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => insertFormula(tpl)}
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <EditorContent editor={editor} className="nb-rte-content" />
    </div>
  )
}
