// Lightweight module singleton that carries drag metadata between the palette
// (drag source) and the canvas (drop target). The HTML5 DnD API forbids reading
// dataTransfer *values* during dragover, so we stash what the canvas needs to
// preview the drop (gate size / grabbed wire) here instead.
export const dragBus = { active: null }

export function beginNewGateDrag(size) {
  dragBus.active = { kind: 'new', size }
}

export function beginMoveDrag(gate, grabRow) {
  dragBus.active = { kind: 'move', gate, grabRow }
}

export function endDrag() {
  dragBus.active = null
}
