// Pointer-based drag controller shared between the gate palette (source for new
// gates), the circuit canvas (source for moving existing gates, and the drop
// target), and a floating ghost element.
//
// It uses Pointer Events (pointerdown/move/up) rather than the HTML5 drag-and-drop
// API, because mobile browsers do NOT synthesize HTML5 drag events from touch —
// so the old implementation was completely dead on phones. Pointer events fire
// uniformly for mouse, touch, and pen, so the same code path works everywhere.
//
// Drop targets opt in by rendering an element with `data-drop-cell` plus
// `data-drop-row` / `data-drop-col`; we hit-test with document.elementFromPoint.

const DRAG_THRESHOLD = 6 // px the pointer must travel before a drag "arms"

let state = {
  active: null, // { kind:'new'|'move', size, type?, gate?, grabRow?, glyph?, boxClass? }
  x: 0,
  y: 0,
  target: null, // { row, col } of the hovered drop cell, or null
}

const listeners = new Set()
let dropHandler = null // (active, target) => void — registered by the canvas
let pending = null // { descriptor, startX, startY } while a gesture is arming
let suppressClick = false // set right after a real drag so the trailing click is ignored

function emit() {
  listeners.forEach(l => l())
}

export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function getSnapshot() {
  return state
}

// The canvas registers how a completed drop should mutate the circuit.
export function registerDrop(fn) {
  dropHandler = fn
}

// True immediately after a drag so a source's onClick (append/select) is skipped.
export function consumeClickSuppression() {
  if (!suppressClick) return false
  suppressClick = false
  return true
}

function hitTest(x, y) {
  const el = document.elementFromPoint(x, y)
  const cell = el && el.closest ? el.closest('[data-drop-cell]') : null
  if (!cell) return null
  return { row: Number(cell.dataset.dropRow), col: Number(cell.dataset.dropCol) }
}

function onActiveMove(e) {
  state = { ...state, x: e.clientX, y: e.clientY, target: hitTest(e.clientX, e.clientY) }
  emit()
}

function onActiveUp(e) {
  const active = state.active
  const target = hitTest(e.clientX, e.clientY)
  teardownActive()
  suppressClick = true
  // The synthetic click fires on the same tick; clear the guard just after.
  setTimeout(() => { suppressClick = false }, 0)
  if (active && target && dropHandler) dropHandler(active, target)
}

function teardownActive() {
  window.removeEventListener('pointermove', onActiveMove)
  window.removeEventListener('pointerup', onActiveUp)
  window.removeEventListener('pointercancel', teardownActive)
  state = { active: null, x: 0, y: 0, target: null }
  emit()
}

function beginActive(descriptor, x, y) {
  state = { active: descriptor, x, y, target: hitTest(x, y) }
  window.addEventListener('pointermove', onActiveMove)
  window.addEventListener('pointerup', onActiveUp)
  window.addEventListener('pointercancel', teardownActive)
  emit()
}

// ── Arm phase: distinguishes a tap/click (select or append) from a drag ──
function onArmMove(e) {
  if (!pending) return
  const dx = e.clientX - pending.startX
  const dy = e.clientY - pending.startY
  if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return
  const descriptor = pending.descriptor
  disarm()
  beginActive(descriptor, e.clientX, e.clientY)
}

function onArmUp() {
  disarm() // no movement → it was a click; the source's onClick handles it
}

function disarm() {
  pending = null
  window.removeEventListener('pointermove', onArmMove)
  window.removeEventListener('pointerup', onArmUp)
  window.removeEventListener('pointercancel', disarm)
}

// Called from a source element's onPointerDown. Arms a potential drag; it only
// becomes a real drag (with ghost + drop) once the pointer moves past the
// threshold, so plain taps still fire the element's onClick.
export function armDrag(descriptor, e) {
  if (pending || state.active) return
  pending = { descriptor, startX: e.clientX, startY: e.clientY }
  window.addEventListener('pointermove', onArmMove)
  window.addEventListener('pointerup', onArmUp)
  window.addEventListener('pointercancel', disarm)
}
