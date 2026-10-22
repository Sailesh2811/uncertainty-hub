import { useRef, useState } from 'react'
import { DATA_QUBITS } from './surfaceCode.js'

/**
 * Roving tabindex over the surface code's data qubits.
 *
 * The lattice figures used to make every data qubit its own tab stop, so a
 * keyboard reader had to press Tab nine times to get past one drawing, and
 * twice that for the chapter's two lattices. The grid is one widget: Tab
 * enters it on one qubit (the last one used), the arrow keys move between
 * neighbours on the 3 by 3 grid, Home and End jump to the corners, and Enter
 * or Space does what a click does.
 *
 * Returns `propsFor(id)`, to be spread onto the element for data qubit `id`.
 */

const SIDE = Math.round(Math.sqrt(DATA_QUBITS.length))
const LAST = DATA_QUBITS.length - 1

export function useQubitRoving(initial, activate) {
  const [active, setActive] = useState(initial)
  const nodes = useRef([])

  const moveTo = (to) => {
    setActive(to)
    nodes.current[to]?.focus()
  }

  return (id) => ({
    ref: (el) => { nodes.current[id] = el },
    tabIndex: id === active ? 0 : -1,
    onFocus: () => setActive(id),
    onKeyDown: (e) => {
      const { col, row } = DATA_QUBITS[id]
      let to
      switch (e.key) {
        case 'ArrowRight': to = row * SIDE + Math.min(SIDE - 1, col + 1); break
        case 'ArrowLeft': to = row * SIDE + Math.max(0, col - 1); break
        case 'ArrowDown': to = Math.min(SIDE - 1, row + 1) * SIDE + col; break
        case 'ArrowUp': to = Math.max(0, row - 1) * SIDE + col; break
        case 'Home': to = 0; break
        case 'End': to = LAST; break
        case 'Enter':
        case ' ':
          e.preventDefault()
          activate(id)
          return
        default:
          return
      }
      e.preventDefault()
      if (to !== id) moveTo(to)
    },
  })
}
