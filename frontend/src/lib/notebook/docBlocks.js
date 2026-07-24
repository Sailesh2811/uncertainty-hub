// Bridge between the note's stored block-array schema and the single ProseMirror
// document the editor works on.
//
//   stored:  content = [ {type:'text', markdown}, {type:'code', …}, {type:'circuit', …}, … ]
//   editor:  one doc = [ …prose nodes…, runnableCode, …prose…, circuitNode, … ]
//
// Keeping the block-array as the persisted form means search, export, templates,
// PrintDocument, backlinks and duplicate all keep working unchanged — only the
// editing surface became continuous. Both directions go through the
// @tiptap/markdown MarkdownManager (editor.storage.markdown.manager) so text runs
// round-trip exactly as the standalone text blocks used to.

import { newId, textBlock } from './notebookStore.js'

// Build a single ProseMirror doc (JSON) from the stored block array.
export function blocksToDoc(manager, content) {
  const nodes = []

  for (const block of content || []) {
    if (block.type === 'code') {
      nodes.push({
        type: 'runnableCode',
        attrs: {
          framework: block.framework || 'qiskit',
          code: block.code || '',
          lastResult: block.lastResult || null,
        },
      })
    } else if (block.type === 'circuit') {
      nodes.push({
        type: 'circuitNode',
        attrs: {
          format: block.format || 'qcircuit.json@1',
          data: block.data || null,
          source: block.source || 'manual',
          name: block.name || '',
        },
      })
    } else {
      // Text: parse markdown into prose nodes and splice them in at top level.
      let parsed
      try {
        parsed = manager.parse(block.markdown || '')
      } catch {
        parsed = null
      }
      const children = parsed?.content || []
      for (const child of children) nodes.push(child)
    }
  }

  if (nodes.length === 0) nodes.push({ type: 'paragraph' })
  return { type: 'doc', content: nodes }
}

// Serialize the editor's doc JSON back into the stored block array. Consecutive
// prose nodes collapse into one text block; each custom node becomes its own
// code/circuit block. Fresh ids every call is fine — nothing keys on block-id
// stability across edits.
export function docToBlocks(manager, docJSON) {
  const blocks = []
  let buffer = []

  const flush = () => {
    if (buffer.length === 0) return
    let markdown = ''
    try {
      markdown = manager.serialize({ type: 'doc', content: buffer }).trim()
    } catch {
      markdown = ''
    }
    // Drop runs that serialize to nothing (e.g. a single empty trailing paragraph)
    // so a note doesn't accumulate blank text blocks around every embed.
    if (markdown) blocks.push({ id: newId('b'), type: 'text', markdown })
    buffer = []
  }

  for (const node of docJSON?.content || []) {
    if (node.type === 'runnableCode') {
      flush()
      blocks.push({
        id: newId('b'),
        type: 'code',
        framework: node.attrs?.framework || 'qiskit',
        code: node.attrs?.code || '',
        lastResult: node.attrs?.lastResult || null,
      })
    } else if (node.type === 'circuitNode') {
      flush()
      blocks.push({
        id: newId('b'),
        type: 'circuit',
        format: node.attrs?.format || 'qcircuit.json@1',
        data: node.attrs?.data || null,
        source: node.attrs?.source || 'manual',
        name: node.attrs?.name || '',
      })
    } else {
      buffer.push(node)
    }
  }
  flush()

  if (blocks.length === 0) blocks.push(textBlock(''))
  return blocks
}
