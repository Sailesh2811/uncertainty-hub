// WikiLink — inline `[[Note Title]]` node for the notebook editor.
//
// Renders as a clickable chip. Typing `[[` opens an autocomplete over existing
// notes (see TextBlock, which wires the suggestion + click navigation). Storage
// stays plain Markdown: the node round-trips as `[[Label]]` through
// @tiptap/markdown via parseMarkdown/renderMarkdown, so search/export keep
// working. Structured for future backlinks (label is the stable key).

import { Node, mergeAttributes } from '@tiptap/core'

export const WikiLink = Node.create({
  name: 'wikiLink',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,
  draggable: false,

  addAttributes() {
    return {
      label: { default: '' },
      noteId: { default: null },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'a[data-type="wiki-link"]',
        getAttrs: (el) => ({
          label: el.getAttribute('data-label') || el.textContent || '',
          noteId: el.getAttribute('data-note-id') || null,
        }),
      },
    ]
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      'a',
      mergeAttributes(
        { 'data-type': 'wiki-link', class: 'nb-wiki-link', href: '#' },
        HTMLAttributes,
        { 'data-label': node.attrs.label, 'data-note-id': node.attrs.noteId || '' },
      ),
      node.attrs.label,
    ]
  },

  // Markdown round-trip: `[[Label]]`
  markdownTokenizer: {
    name: 'wikiLink',
    level: 'inline',
    start: (src) => src.indexOf('[['),
    tokenize: (src) => {
      const match = src.match(/^\[\[([^\]\n]+?)\]\]/)
      if (!match) return undefined
      return { type: 'wikiLink', raw: match[0], label: match[1].trim() }
    },
  },

  parseMarkdown: (token) => ({
    type: 'wikiLink',
    attrs: { label: token.label },
  }),

  renderMarkdown: (node) => `[[${node.attrs?.label || ''}]]`,
})

export default WikiLink
