import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Trash2, X } from 'lucide-react'
import MathText from './MathText.jsx'
import { GATE_DEFS, gateColor } from '../lib/quantum/gates.js'
import { gateMatrixLatex } from '../lib/quantum/stateLatex.js'

// The circuit is a sequence, not a row of fixed slots: you drop between gates
// and everything after shifts right. One rule, no silent failures.
//
// Dragging is built on pointer events, not the HTML5 drag-and-drop API. That
// API was the source of every drop that "did nothing": a palette tile declared
// `effectAllowed = 'copy'` while the row answered `dropEffect = 'move'`, and a
// dropEffect outside effectAllowed makes the browser cancel the drag before
// `drop` ever fires. It also never worked on touch at all, and its drag image
// is unstyleable. Pointer events are one code path for mouse, pen and touch,
// so what you see under the cursor is what lands.

const TILE = 46
// Vertical slack around the timeline. A drop should not need the pointer to
// stay inside a 46px band; anywhere near the row means "put it here".
const ROW_TOLERANCE = 90
const DRAG_THRESHOLD = 6

function gateMeta(type) {
  const def = GATE_DEFS[type]
  return {
    label: def?.label || type,
    glyph: def?.glyph || type,
    purpose: def?.purpose || '',
    example: def?.example || '',
    // CSS variable reference: the palette follows the active theme.
    accent: gateColor(type).accent,
  }
}

function insertAt(operations, position, operation) {
  const next = [...operations]
  next.splice(Math.max(0, Math.min(position, next.length)), 0, operation)
  return next
}

function moveTo(operations, from, position) {
  const next = [...operations]
  const [moved] = next.splice(from, 1)
  // Removing the gate shifts every gap after it one place left.
  const target = position > from ? position - 1 : position
  next.splice(Math.max(0, Math.min(target, next.length)), 0, moved)
  return next
}

function tileStyle({ accent, filled, grabbing }) {
  return {
    width: TILE,
    height: TILE,
    borderRadius: 11,
    border: `2px solid ${accent}`,
    background: filled ? accent : 'var(--surface-soft)',
    color: filled ? 'var(--text-inverse)' : accent,
    display: 'grid',
    placeItems: 'center',
    fontFamily: 'var(--font-mono)',
    fontWeight: 800,
    fontSize: 18,
    lineHeight: 1,
    flexShrink: 0,
    // Without this a touch drag scrolls the page and cancels the pointer.
    touchAction: 'none',
    userSelect: 'none',
    cursor: grabbing ? 'grabbing' : 'grab',
  }
}

// ── Palette tile ──────────────────────────────────────────────

function PaletteGate({ type, disabled, onAdd, onInspect, onDragStart, isDragSource }) {
  const meta = gateMeta(type)
  const [hovered, setHovered] = useState(false)
  const filled = hovered && !disabled && !isDragSource

  return (
    <button
      type="button"
      aria-label={`Add ${meta.label} gate`}
      title={disabled ? 'Circuit is full' : `${meta.label}, ${meta.purpose}`}
      disabled={disabled}
      onPointerDown={event => { if (!disabled) onDragStart(event, { source: 'palette', type }) }}
      // Pointer-up handles the tap-to-add case, so this only needs to catch
      // clicks the keyboard synthesised (Enter/Space), which carry detail 0.
      onClick={event => { if (!disabled && event.detail === 0) onAdd(type) }}
      onMouseEnter={() => { setHovered(true); onInspect(type) }}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => onInspect(type)}
      style={{
        ...tileStyle({ accent: meta.accent, filled, grabbing: isDragSource }),
        opacity: disabled ? 0.35 : isDragSource ? 0.4 : 1,
        cursor: disabled ? 'not-allowed' : 'grab',
        transition: 'background 0.15s ease, color 0.15s ease, opacity 0.15s ease',
      }}
    >
      {meta.glyph}
    </button>
  )
}

// ── Placed gate ───────────────────────────────────────────────

function PlacedGate({ type, index, isActive, isDragSource, onRemove, onMove, onInspect, onDragStart }) {
  const meta = gateMeta(type)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const showRemove = (hovered || focused) && !isDragSource

  return (
    <div
      data-gate-index={index}
      style={{ position: 'relative', flexShrink: 0 }}
      onMouseEnter={() => { setHovered(true); onInspect(type) }}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        role="button"
        tabIndex={0}
        aria-label={`${meta.label}, step ${index + 1}. Arrow keys move, Delete removes.`}
        title={`${meta.label} · drag to reorder`}
        onPointerDown={event => onDragStart(event, { source: 'circuit', type, index })}
        onFocus={() => { setFocused(true); onInspect(type) }}
        onBlur={() => setFocused(false)}
        onKeyDown={event => {
          if (event.key === 'Delete' || event.key === 'Backspace') {
            event.preventDefault()
            onRemove(index)
          } else if (event.key === 'ArrowLeft') {
            event.preventDefault()
            onMove(index, index - 1)
          } else if (event.key === 'ArrowRight') {
            event.preventDefault()
            onMove(index, index + 2)
          }
        }}
        style={{
          ...tileStyle({ accent: meta.accent, filled: isActive, grabbing: isDragSource }),
          opacity: isDragSource ? 0.35 : 1,
          boxShadow: isActive ? '0 0 0 4px rgba(var(--accent-rgb), 0.22)' : 'none',
          transition: 'background 0.15s ease, color 0.15s ease, box-shadow 0.2s ease, opacity 0.15s ease',
        }}
      >
        {meta.glyph}
      </div>

      <button
        type="button"
        aria-label={`Remove ${meta.label} at step ${index + 1}`}
        onClick={() => onRemove(index)}
        style={{
          position: 'absolute', top: -7, right: -7,
          width: 18, height: 18, borderRadius: 999,
          display: 'grid', placeItems: 'center',
          border: '1px solid var(--danger-border)',
          background: 'var(--danger-soft)', color: 'var(--danger)',
          cursor: 'pointer', padding: 0,
          opacity: showRemove ? 1 : 0,
          pointerEvents: showRemove ? 'auto' : 'none',
          transition: 'opacity 0.14s ease',
        }}
      >
        <X size={10} strokeWidth={3} />
      </button>
    </div>
  )
}

/**
 * A caret marking where a dropped gate will land.
 *
 * The slot keeps its width whether or not the caret is lit, so the timeline
 * never shifts sideways under the pointer while you are aiming at it — the
 * old marker grew from 2px to 4px and nudged every tile after it.
 */
function Marker({ visible }) {
  return (
    <div aria-hidden="true" style={{ width: 6, height: TILE + 6, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
      <div style={{
        width: 4, height: '100%', borderRadius: 999,
        background: visible ? 'var(--accent)' : 'transparent',
        transform: visible ? 'scaleY(1)' : 'scaleY(0.6)',
        transition: 'background 0.12s ease, transform 0.12s ease',
      }} />
    </div>
  )
}

/** The tile that rides the pointer during a drag. */
function DragGhost({ type, x, y }) {
  const meta = gateMeta(type)

  return createPortal(
    <div
      aria-hidden="true"
      style={{
        ...tileStyle({ accent: meta.accent, filled: true, grabbing: true }),
        position: 'fixed',
        left: x,
        top: y,
        transform: 'translate(-50%, -50%) scale(1.08)',
        pointerEvents: 'none',
        zIndex: 9999,
        // A floating thing takes the floating shadow token (navy-tinted, with
        // its own dark value) rather than a black literal.
        boxShadow: 'var(--shadow-lg)',
      }}
    >
      {meta.glyph}
    </div>,
    document.body,
  )
}

/** One line of real mathematics for whichever gate the reader is pointing at. */
function GateInspector({ type }) {
  if (!type) return null
  const meta = gateMeta(type)
  const matrix = gateMatrixLatex(type)

  return (
    <div style={{
      display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px 12px',
      marginTop: 12, padding: '9px 12px', borderRadius: 10,
      background: 'var(--surface-muted)', border: '1px solid var(--border)',
      minHeight: 44,
    }}>
      <span style={{ fontSize: 12, fontWeight: 800, color: meta.accent, letterSpacing: '0.02em' }}>
        {meta.label}
      </span>
      {/* Measurement has no unitary to show, and its example line ("~50/50",
          "0 or 1") is prose — pushing it through the math renderer turned it
          into a fraction and a run of italic variables. */}
      <span
        className={matrix ? undefined : 'font-mono'}
        style={{ fontSize: matrix ? 14 : 12.5, color: matrix ? 'var(--text-primary)' : 'var(--text-secondary)' }}
      >
        {matrix ? <MathText raw value={`${type} = ${matrix}`} /> : meta.example}
      </span>
      <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{meta.purpose}</span>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────

export default function CircuitComposer({
  availableGates = [],
  operations = [],
  initialState = '|0>',
  maxGates = 4,
  activeStep = null,
  onChange,
  onResetResult,
}) {
  const rowRef = useRef(null)
  const trashRef = useRef(null)
  // Live drag bookkeeping. It lives in a ref because the window listeners are
  // registered once per drag and must read the newest targets on pointerup
  // without re-subscribing on every move.
  const dragRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [ghost, setGhost] = useState(null)
  const [dropIndex, setDropIndex] = useState(null)
  const [isTrashActive, setIsTrashActive] = useState(false)
  const [notice, setNotice] = useState(null)
  const [inspected, setInspected] = useState(availableGates[0] || null)

  const placed = operations.filter(Boolean)
  const isFull = placed.length >= maxGates

  function commit(next) {
    setNotice(null)
    onChange(next.slice(0, maxGates))
    onResetResult?.()
  }

  function addGate(type, position = placed.length) {
    if (isFull) {
      setNotice(`Limit is ${maxGates} gates.`)
      return
    }
    commit(insertAt(placed, position, { gate: type, target: 0 }))
  }

  function moveGate(from, position) {
    if (from < 0 || from >= placed.length) return
    // Dropping a gate back where it already is is a no-op, not an error.
    if (position === from || position === from + 1) return
    commit(moveTo(placed, from, position))
  }

  function removeGate(index) {
    commit(placed.filter((_, i) => i !== index))
  }

  /** Insertion index for a pointer position: count tiles whose centre is left of it. */
  const indexForPointer = useCallback(clientX => {
    const row = rowRef.current
    if (!row) return 0
    const tiles = row.querySelectorAll('[data-gate-index]')
    for (let i = 0; i < tiles.length; i += 1) {
      const rect = tiles[i].getBoundingClientRect()
      if (clientX < rect.left + rect.width / 2) return i
    }
    return tiles.length
  }, [])

  const clearDrag = useCallback(() => {
    dragRef.current = null
    setDragging(false)
    setGhost(null)
    setDropIndex(null)
    setIsTrashActive(false)
  }, [])

  /** Resolve what is under the pointer: the trash, a gap in the row, or nothing. */
  const updateTargets = useCallback((clientX, clientY) => {
    const drag = dragRef.current
    if (!drag) return

    const trash = trashRef.current?.getBoundingClientRect()
    if (trash
      && clientX >= trash.left - 8 && clientX <= trash.right + 8
      && clientY >= trash.top - 8 && clientY <= trash.bottom + 8) {
      drag.overTrash = true
      drag.dropIndex = null
      setIsTrashActive(true)
      setDropIndex(null)
      return
    }

    drag.overTrash = false
    setIsTrashActive(false)

    const row = rowRef.current?.getBoundingClientRect()
    if (!row || clientY < row.top - ROW_TOLERANCE || clientY > row.bottom + ROW_TOLERANCE) {
      drag.dropIndex = null
      setDropIndex(null)
      return
    }

    const index = indexForPointer(clientX)
    drag.dropIndex = index
    setDropIndex(index)
  }, [indexForPointer])

  const startDrag = useCallback((event, payload) => {
    if (event.button !== undefined && event.button > 0) return
    dragRef.current = {
      ...payload,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      active: false,
      dropIndex: null,
      overTrash: false,
    }
    setDragging(true)
  }, [])

  // One subscription per drag. `pointermove` is non-passive so the gesture can
  // preventDefault and stop touch scrolling once it has become a real drag.
  useEffect(() => {
    if (!dragging) return undefined

    function handleMove(event) {
      const drag = dragRef.current
      if (!drag || event.pointerId !== drag.pointerId) return

      if (!drag.active) {
        const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY)
        if (distance < DRAG_THRESHOLD) return
        drag.active = true
      }

      event.preventDefault()
      setGhost({ type: drag.type, x: event.clientX, y: event.clientY })
      updateTargets(event.clientX, event.clientY)
    }

    function handleUp(event) {
      const drag = dragRef.current
      if (!drag || event.pointerId !== drag.pointerId) return
      clearDrag()

      // Under the threshold the gesture was a tap, which appends — the same
      // thing a click on a palette tile has always done.
      if (!drag.active) {
        if (drag.source === 'palette') addGate(drag.type)
        return
      }

      if (drag.overTrash) {
        if (drag.source === 'circuit') removeGate(drag.index)
        return
      }

      if (drag.dropIndex === null) return
      if (drag.source === 'palette') addGate(drag.type, drag.dropIndex)
      else moveGate(drag.index, drag.dropIndex)
    }

    function handleCancel() {
      clearDrag()
    }

    window.addEventListener('pointermove', handleMove, { passive: false })
    window.addEventListener('pointerup', handleUp)
    window.addEventListener('pointercancel', handleCancel)
    return () => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
      window.removeEventListener('pointercancel', handleCancel)
    }
  })

  const dragSource = dragRef.current?.active ? dragRef.current : null

  return (
    <div className="space-y-3">
      {/* ── Palette + timeline ── */}
      <div className="soft-panel p-4">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
          <p className="section-eyebrow" style={{ margin: 0 }}>Gates</p>
          <span style={{
            borderRadius: 999, border: '1px solid var(--border)',
            background: isFull ? 'var(--accent)' : 'var(--surface-muted)',
            color: isFull ? 'var(--text-inverse)' : 'var(--text-muted)',
            padding: '4px 10px', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em',
            fontFamily: 'var(--font-mono)',
          }}>
            {placed.length}/{maxGates}
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {availableGates.map(type => (
            <PaletteGate
              key={type}
              type={type}
              disabled={isFull}
              onAdd={addGate}
              onInspect={setInspected}
              onDragStart={startDrag}
              isDragSource={dragSource?.source === 'palette' && dragSource.type === type}
            />
          ))}
        </div>

        <GateInspector type={inspected} />

        {notice && (
          <p role="status" style={{ margin: '8px 0 0', fontSize: 12.5, fontWeight: 600, color: 'var(--danger)' }}>
            {notice}
          </p>
        )}

        {/* ── Timeline, directly under the palette. Picking a gate and putting
              it down is one motion, so the two live on one surface; the old
              second card put a full panel gap in the middle of that motion. ── */}
        <p className="section-eyebrow" style={{ margin: '16px 0 8px' }}>Circuit</p>
        <div className="lab-strip">
          <div
            ref={rowRef}
            style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 2, minWidth: 'max-content', padding: '6px 0' }}
          >
            <div aria-hidden="true" style={{
              position: 'absolute', left: 46, right: 46, top: '50%',
              height: 2, background: 'var(--diagram-wire)', borderRadius: 999, pointerEvents: 'none',
            }} />

            <div style={{
              position: 'relative', borderRadius: 9, border: '1px solid var(--border)',
              background: 'var(--surface-muted)', color: 'var(--text-primary)',
              padding: '7px 9px', textAlign: 'center', flexShrink: 0,
              fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 12,
            }}>
              <MathText value={initialState} />
            </div>

            {placed.map((operation, index) => (
              <span key={`gate-${index}`} style={{ display: 'flex', alignItems: 'center' }}>
                <Marker visible={dropIndex === index} />
                <PlacedGate
                  type={operation.gate}
                  index={index}
                  isActive={activeStep === index}
                  isDragSource={dragSource?.source === 'circuit' && dragSource.index === index}
                  onRemove={removeGate}
                  onMove={moveGate}
                  onInspect={setInspected}
                  onDragStart={startDrag}
                />
              </span>
            ))}

            <Marker visible={dropIndex === placed.length} />

            {placed.length === 0 && (
              <div style={{
                width: TILE * 2, height: TILE, borderRadius: 11,
                border: '2px dashed var(--border)',
                display: 'grid', placeItems: 'center',
                color: 'var(--text-muted)', fontSize: 11.5, fontWeight: 600,
                background: 'var(--surface-soft)', flexShrink: 0,
              }}>
                empty
              </div>
            )}

            <div style={{
              position: 'relative', marginLeft: 8, borderRadius: 9, border: '1px solid var(--border)',
              background: 'var(--bg-card)', color: 'var(--text-primary)',
              padding: '7px 9px', textAlign: 'center', flexShrink: 0,
              fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: 12,
            }}>
              <MathText value="|\psi\rangle" />
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 12 }}>
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: 11.5 }}>
            Tap a gate to append · drag to place or reorder
          </p>
          <div
            ref={trashRef}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 7,
              borderRadius: 999,
              border: `1px solid ${isTrashActive ? 'var(--danger)' : 'var(--border)'}`,
              background: isTrashActive ? 'var(--danger-soft)' : 'var(--surface-soft)',
              color: isTrashActive ? 'var(--danger)' : 'var(--text-muted)',
              padding: '6px 12px', fontSize: 11.5, fontWeight: 700,
              transition: 'all 0.15s',
            }}
          >
            <Trash2 size={12} />
            Drop to remove
          </div>
        </div>
      </div>

      {ghost && <DragGhost type={ghost.type} x={ghost.x} y={ghost.y} />}
    </div>
  )
}
