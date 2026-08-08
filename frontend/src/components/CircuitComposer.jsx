import { useCallback, useEffect, useRef, useState } from 'react'
import { Trash2, X } from 'lucide-react'
import MathText from './MathText.jsx'
import { GATE_DEFS, gateColor } from '../lib/quantum/gates.js'

// The circuit is a sequence, not a row of fixed slots: you drop between gates
// and everything after shifts right. One rule, no silent failures.
//
// Drag targeting is done by pointer position against a single handler on the
// row, not by a drop handler per gap. Per-gap handlers meant `dragleave` fired
// every time the cursor crossed into a gap's own child element, so the
// insertion marker flickered and a drop landing on the marker itself could be
// swallowed. One handler measuring tile centres has neither problem.

const TILE = 46

function gateMeta(type) {
  const def = GATE_DEFS[type]
  return {
    label: def?.label || type,
    glyph: def?.glyph || type,
    purpose: def?.purpose || '',
    // CSS variable reference: the palette follows the active theme.
    accent: gateColor(type).accent,
  }
}

function encode(payload) {
  return JSON.stringify(payload)
}

function decode(event) {
  const raw =
    event.dataTransfer.getData('application/quantum-gate') ||
    event.dataTransfer.getData('text/plain')
  if (!raw) return null
  try {
    const payload = JSON.parse(raw)
    return payload && (payload.source === 'palette' || payload.source === 'circuit') ? payload : null
  } catch {
    return null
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

// ── Palette tile ──────────────────────────────────────────────

function PaletteGate({ type, disabled, onAdd, onDragStart, onDragEnd }) {
  const meta = gateMeta(type)
  const [hovered, setHovered] = useState(false)

  return (
    <button
      type="button"
      draggable={!disabled}
      aria-label={`Add ${meta.label} gate`}
      title={disabled ? 'Circuit is full' : `${meta.label} — ${meta.purpose}`}
      onDragStart={event => {
        const payload = encode({ source: 'palette', type })
        event.dataTransfer.effectAllowed = 'copy'
        event.dataTransfer.setData('application/quantum-gate', payload)
        event.dataTransfer.setData('text/plain', payload)
        onDragStart()
      }}
      onDragEnd={onDragEnd}
      onClick={() => { if (!disabled) onAdd(type) }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      disabled={disabled}
      style={{
        width: TILE, height: TILE, borderRadius: 11,
        border: `2px solid ${meta.accent}`,
        background: hovered && !disabled ? meta.accent : 'var(--surface-soft)',
        color: hovered && !disabled ? 'var(--text-inverse)' : meta.accent,
        cursor: disabled ? 'not-allowed' : 'grab',
        opacity: disabled ? 0.35 : 1,
        display: 'grid', placeItems: 'center',
        fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: 18, lineHeight: 1,
        transition: 'background 0.15s ease, color 0.15s ease, opacity 0.15s ease',
        flexShrink: 0,
      }}
    >
      {meta.glyph}
    </button>
  )
}

// ── Placed gate ───────────────────────────────────────────────

function PlacedGate({ type, index, isActive, onRemove, onMove, onDragStart, onDragEnd }) {
  const meta = gateMeta(type)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const showRemove = hovered || focused

  return (
    <div
      data-gate-index={index}
      style={{ position: 'relative', flexShrink: 0 }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        role="button"
        tabIndex={0}
        draggable
        aria-label={`${meta.label}, step ${index + 1}. Arrow keys move, Delete removes.`}
        title={`${meta.label} · drag to reorder`}
        onDragStart={event => {
          const payload = encode({ source: 'circuit', type, index })
          event.dataTransfer.effectAllowed = 'move'
          event.dataTransfer.setData('application/quantum-gate', payload)
          event.dataTransfer.setData('text/plain', payload)
          onDragStart()
        }}
        onDragEnd={onDragEnd}
        onFocus={() => setFocused(true)}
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
          width: TILE, height: TILE, borderRadius: 11,
          border: `2px solid ${meta.accent}`,
          background: isActive ? meta.accent : 'var(--surface-soft)',
          color: isActive ? 'var(--text-inverse)' : meta.accent,
          boxShadow: isActive ? '0 0 0 4px rgba(var(--accent-rgb), 0.22)' : 'none',
          cursor: 'grab',
          display: 'grid', placeItems: 'center',
          fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: 18, lineHeight: 1,
          transition: 'background 0.15s ease, color 0.15s ease, box-shadow 0.2s ease',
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

/** A caret marking where a dropped gate will land. */
function Marker({ visible }) {
  return (
    <div aria-hidden="true" style={{
      width: visible ? 4 : 2,
      height: TILE + 6,
      borderRadius: 999,
      background: visible ? 'var(--accent)' : 'transparent',
      transition: 'width 0.12s ease, background 0.12s ease',
      flexShrink: 0,
    }} />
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
  const [isDragging, setIsDragging] = useState(false)
  const [dropIndex, setDropIndex] = useState(null)
  const [isTrashActive, setIsTrashActive] = useState(false)
  const [notice, setNotice] = useState(null)

  const placed = operations.filter(Boolean)
  const isFull = placed.length >= maxGates

  const endDrag = useCallback(() => {
    setIsDragging(false)
    setDropIndex(null)
    setIsTrashActive(false)
  }, [])

  // `dragend` on the source element does not fire reliably when a drop is
  // handled by another window or cancelled by Escape, which used to leave the
  // insertion marker stuck on screen. A document-level listener always clears.
  useEffect(() => {
    if (!isDragging) return undefined
    window.addEventListener('dragend', endDrag)
    window.addEventListener('drop', endDrag)
    return () => {
      window.removeEventListener('dragend', endDrag)
      window.removeEventListener('drop', endDrag)
    }
  }, [isDragging, endDrag])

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
  function indexForPointer(clientX) {
    const row = rowRef.current
    if (!row) return placed.length
    const tiles = row.querySelectorAll('[data-gate-index]')
    for (let i = 0; i < tiles.length; i += 1) {
      const rect = tiles[i].getBoundingClientRect()
      if (clientX < rect.left + rect.width / 2) return i
    }
    return tiles.length
  }

  function handleRowDragOver(event) {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    setIsDragging(true)
    setDropIndex(indexForPointer(event.clientX))
  }

  function handleRowDrop(event) {
    event.preventDefault()
    const payload = decode(event)
    const position = indexForPointer(event.clientX)
    endDrag()
    if (!payload) return
    if (payload.source === 'palette') addGate(payload.type, position)
    else moveGate(payload.index, position)
  }

  function handleTrashDrop(event) {
    event.preventDefault()
    const payload = decode(event)
    endDrag()
    if (payload?.source === 'circuit') removeGate(payload.index)
  }

  return (
    <div className="space-y-3">
      {/* ── Palette ── */}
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
              onDragStart={() => setIsDragging(true)}
              onDragEnd={endDrag}
            />
          ))}
        </div>

        <p style={{ margin: '10px 0 0', fontSize: 11.5, color: 'var(--text-muted)' }}>
          Click to append. Drag to place.
        </p>

        {notice && (
          <p role="status" style={{ margin: '8px 0 0', fontSize: 12.5, fontWeight: 600, color: 'var(--danger)' }}>
            {notice}
          </p>
        )}
      </div>

      {/* ── Timeline ── */}
      <div className="soft-panel p-4">
        <div className="lab-strip">
          <div
            ref={rowRef}
            onDragOver={handleRowDragOver}
            onDragLeave={event => {
              // Only clear when the pointer actually leaves the row, not when it
              // crosses into one of the row's own children.
              if (!event.currentTarget.contains(event.relatedTarget)) setDropIndex(null)
            }}
            onDrop={handleRowDrop}
            style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 4, minWidth: 'max-content', padding: '6px 0' }}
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
              <span key={`gate-${index}`} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <Marker visible={isDragging && dropIndex === index} />
                <PlacedGate
                  type={operation.gate}
                  index={index}
                  isActive={activeStep === index}
                  onRemove={removeGate}
                  onMove={moveGate}
                  onDragStart={() => setIsDragging(true)}
                  onDragEnd={endDrag}
                />
              </span>
            ))}

            <Marker visible={isDragging && dropIndex === placed.length} />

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
            Drag to reorder. ✕ or Delete to remove.
          </p>
          <div
            onDragOver={event => { event.preventDefault(); setIsTrashActive(true) }}
            onDragLeave={() => setIsTrashActive(false)}
            onDrop={handleTrashDrop}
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
    </div>
  )
}
