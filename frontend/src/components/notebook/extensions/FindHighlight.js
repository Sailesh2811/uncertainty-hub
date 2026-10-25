// Marks find results in the note document.
//
// Decorations rather than a selection, for two reasons. A selection shows one
// match and the reader wants to see where the others are, and moving the
// selection from a find bar means either stealing the caret out of the input
// they are typing in or dispatching a selection the unfocused editor does not
// render. A decoration is neither: it paints, it does not move anything, and
// the caret stays where the reader put it.
//
// The matches are plugin state, pushed in with a meta transaction, so nothing
// here recomputes them. Positions stop being true the moment the document
// changes under them, so a doc change clears the set rather than painting the
// wrong characters; the find bar is listening for the same event and puts a
// fresh set back.

import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'

export const findHighlightKey = new PluginKey('findHighlight')

const EMPTY = { matches: [], active: -1 }

export const FindHighlight = Extension.create({
  name: 'findHighlight',

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: findHighlightKey,
        state: {
          init: () => EMPTY,
          apply(tr, value) {
            const meta = tr.getMeta(findHighlightKey)
            if (meta) return meta
            return tr.docChanged ? EMPTY : value
          },
        },
        props: {
          decorations(state) {
            const { matches, active } = findHighlightKey.getState(state) || EMPTY
            if (!matches.length) return null
            const decorations = []
            for (let i = 0; i < matches.length; i++) {
              const m = matches[i]
              const attrs = { class: `nb-find-hit${i === active ? ' is-active' : ''}` }
              // An atom node has no inside to decorate, so the node itself
              // carries the class; a text range is decorated where it sits.
              decorations.push(
                m.node
                  ? Decoration.node(m.from, m.to, attrs)
                  : Decoration.inline(m.from, m.to, attrs),
              )
            }
            return DecorationSet.create(state.doc, decorations)
          },
        },
      }),
    ]
  },
})

/** Paint this set of matches, with `active` the one being stepped to. */
export function setFindMatches(editor, matches = [], active = -1) {
  if (!editor || editor.isDestroyed) return
  editor.view.dispatch(editor.state.tr.setMeta(findHighlightKey, { matches, active }))
}

/** Stop painting. Called when the find bar closes. */
export function clearFindMatches(editor) {
  setFindMatches(editor, [], -1)
}
