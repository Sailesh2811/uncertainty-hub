// Bridge a TipTap Suggestion plugin to a React dropdown (SuggestionList).
// Mounts the component in a body-level popup positioned at the caret; no tippy
// dependency. Shared by the slash menu and wiki-link autocomplete.

import { ReactRenderer } from '@tiptap/react'

export function createSuggestionRender(Component) {
  return () => {
    let renderer
    let el

    const place = (clientRect) => {
      if (!el || !clientRect) return
      const rect = clientRect()
      if (!rect) return
      const margin = 6
      // default: below the caret
      let top = rect.bottom + window.scrollY + margin
      const left = rect.left + window.scrollX
      // flip above if it would overflow the viewport bottom
      const popupH = el.offsetHeight || 0
      if (rect.bottom + popupH + margin > window.innerHeight && rect.top - popupH - margin > 0) {
        top = rect.top + window.scrollY - popupH - margin
      }
      el.style.top = `${top}px`
      el.style.left = `${left}px`
    }

    return {
      onStart: (props) => {
        renderer = new ReactRenderer(Component, { props, editor: props.editor })
        el = document.createElement('div')
        el.className = 'nb-suggest-popup'
        document.body.appendChild(el)
        el.appendChild(renderer.element)
        place(props.clientRect)
      },
      onUpdate: (props) => {
        renderer?.updateProps(props)
        place(props.clientRect)
      },
      onKeyDown: (props) => {
        if (props.event.key === 'Escape') return false
        return renderer?.ref?.onKeyDown?.(props) ?? false
      },
      onExit: () => {
        el?.remove()
        el = null
        renderer?.destroy()
        renderer = null
      },
    }
  }
}
