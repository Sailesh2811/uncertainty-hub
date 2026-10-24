// Find inside the open note.
//
// Why this exists rather than leaving it to the browser is in
// lib/notebook/findInNote.js: Monaco keeps a code cell's off-screen lines out
// of the DOM, so native find silently misses the notebook's most searchable
// material.
//
// The bar never takes the caret out of its own input. Stepping to a match
// paints it (see extensions/FindHighlight.js) and scrolls its element into
// view; it does not move the selection, so the reader can keep refining the
// query without clicking back into the box.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Search, X, ChevronUp, ChevronDown } from 'lucide-react'
import { findMatches, stepIndex, describeMatches, MATCH_LABEL } from '../../lib/notebook/findInNote.js'
import { setFindMatches, clearFindMatches } from './extensions/FindHighlight.js'

// Scroll a match into view without touching the selection. `nodeDOM` answers
// for an atom node; a text position lands inside a text node, whose element is
// the thing that can actually be scrolled.
function revealMatch(editor, match) {
  if (!editor || editor.isDestroyed || !match) return
  let el = null
  try {
    el = match.node ? editor.view.nodeDOM(match.from) : editor.view.domAtPos(match.from)?.node
  } catch {
    return // a position the view no longer has; the next recompute fixes it
  }
  if (el && el.nodeType === Node.TEXT_NODE) el = el.parentElement
  // Incremental search re-reveals on every keystroke, so a smooth scroll is a
  // lot of motion for someone who asked for less of it.
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
  el?.scrollIntoView?.({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
}

export default function NoteFindBar({ editor, onClose }) {
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  // Bumped on every editor update. It is a cache key, not a value anyone
  // reads: the document is outside React, so something has to say when the
  // memo below is stale.
  const [docVersion, setDocVersion] = useState(0)
  const inputRef = useRef(null)

  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  // The document can change under an open find bar: a code cell finishing a run
  // writes its output, and sync can adopt a newer version from another device.
  useEffect(() => {
    if (!editor) return undefined
    const bump = () => setDocVersion((v) => v + 1)
    editor.on('update', bump)
    return () => { editor.off('update', bump) }
  }, [editor])

  const matches = useMemo(
    () => (editor && !editor.isDestroyed ? findMatches(editor.state.doc, query) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- docVersion is the doc's cache key
    [editor, query, docVersion],
  )

  // Clamped at the point of use rather than corrected in an effect. Deleting
  // text can shorten the list under a reader sitting on the last hit, and
  // repairing that in state would be a second render for a number nobody saw.
  // It keeps their place where the list still has one: jumping back to the
  // first hit on every keystroke is what makes a find bar feel like it is
  // fighting them.
  const active = matches.length ? Math.min(index, matches.length - 1) : 0

  useEffect(() => {
    setFindMatches(editor, matches, matches.length ? active : -1)
    revealMatch(editor, matches[active])
  }, [editor, matches, active])

  // Leaving the bar must leave no paint behind, including when the note is
  // closed with it open.
  useEffect(() => () => clearFindMatches(editor), [editor])

  const step = useCallback((delta) => {
    setIndex((i) => stepIndex(matches.length ? Math.min(i, matches.length - 1) : 0, matches.length, delta))
  }, [matches.length])

  function onKeyDown(e) {
    if (e.key === 'Enter') {
      e.preventDefault()
      step(e.shiftKey ? -1 : 1)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    }
  }

  const count = describeMatches(active, matches.length, query)
  const where = matches[active] ? MATCH_LABEL[matches[active].kind] : ''

  return (
    <div className="nb-find-bar" role="search" aria-label="Find in this note">
      <Search size={14} aria-hidden="true" />
      <input
        ref={inputRef}
        type="text"
        className="nb-find-input"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Find in this note, including code and output"
        aria-label="Find in this note"
      />
      {/* Live, because the number is the answer to what was typed. */}
      <span className="nb-find-count" role="status" aria-live="polite">
        {count}
        {/* Which kind of block the current hit is in. A match the reader
            cannot see on screen is explained by this rather than looking
            like the bar counting something that is not there. */}
        {where && matches.length > 0 && <span className="nb-find-where"> {where}</span>}
      </span>
      <button
        type="button"
        className="nb-find-step"
        onClick={() => step(-1)}
        disabled={matches.length === 0}
        aria-label="Previous match"
        title="Previous match (Shift+Enter)"
      >
        <ChevronUp size={15} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="nb-find-step"
        onClick={() => step(1)}
        disabled={matches.length === 0}
        aria-label="Next match"
        title="Next match (Enter)"
      >
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      <button type="button" className="nb-find-step" onClick={onClose} aria-label="Close find" title="Close (Esc)">
        <X size={15} aria-hidden="true" />
      </button>
    </div>
  )
}
