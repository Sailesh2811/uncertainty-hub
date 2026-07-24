// Tiny module-level toast bus for the notebook.
//
// Deep components (TextBlock, CodeBlock) can fire a toast without prop-drilling
// a handler down through the block model — they just call `toast(...)`. A single
// <ToastHost/> mounted on each notebook page renders whatever is emitted.

let listeners = new Set()
let seq = 0

// tone: 'info' | 'success' | 'error'. duration 0 = sticky (dismiss manually).
export function toast(message, { tone = 'info', duration = 3400 } = {}) {
  const item = { id: ++seq, message, tone, duration }
  listeners.forEach((fn) => fn(item))
  return item.id
}

export const toastSuccess = (m, o) => toast(m, { ...o, tone: 'success' })
export const toastError = (m, o) => toast(m, { ...o, tone: 'error', duration: 5200 })

export function subscribeToast(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
