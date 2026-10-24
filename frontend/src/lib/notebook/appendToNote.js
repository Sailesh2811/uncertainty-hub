// "Add to notebook": put a result from the Sandbox, the Compiler or a real
// hardware run into a note, as ordinary blocks the editor already knows.
//
// Two halves. appendBlocks writes to the notebook store, so a note opened
// later (or on another device, after sync) has the blocks like any others,
// and it honours the note allowance: a new note at the limit is refused the
// same way the notebook refuses it. The *Blocks builders turn a result into
// blocks and are pure, so each surface's write-up is tested without a store.
//
// Plots from a Compiler run are stored as base64 here and lifted to the asset
// bucket by the notebook's background pass (lib/notebook/assetMigration.js),
// the same path any older note takes.

import { createNote, getNote, updateNote, textBlock, codeBlock, circuitBlock, plotBlock } from './notebookStore.js'
import { circuitToPortable } from '../quantum/persistence.js'
import { codeHash } from './runResult.js'
import { countsToPlotData, probsToPlotData } from './plotData.js'

export const DEFAULT_APPEND_FOLDER = 'Lab Work'

/**
 * Append `blocks` to note `noteId`, or to a new note when noteId is null.
 * Resolves to one of
 *   { note, created }   written
 *   { limit: true }     a new note is past the allowance (NoteLimitDialog is told)
 *   { missing: true }   the note is gone (deleted on another device)
 *   { failed: true }    the write did not happen (storage full)
 */
export function appendBlocks(noteId, blocks, { title = 'Workbench results', folder = DEFAULT_APPEND_FOLDER } = {}) {
  if (!noteId) {
    const note = createNote({ title, folder, tags: ['workbench'], content: [textBlock(`# ${title}`), ...blocks] })
    return note ? { note, created: true } : { limit: true }
  }
  const existing = getNote(noteId)
  if (!existing) return { missing: true }
  const note = updateNote(noteId, { content: [...(existing.content || []), ...blocks] })
  return note ? { note, created: false } : { failed: true }
}

const stamp = (at = new Date()) => at.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })

/**
 * A Sandbox circuit: a heading, the circuit block, and its outcome
 * distribution as a bar plot. `outcomes` is circuitOutcomes() from
 * lib/quantum/outcomes.js; `noise` is a plain label when a noise setting was
 * on, since the plot is the exact (noiseless) distribution either way.
 */
export function sandboxBlocks(circuit, { name = '', outcomes = null, noise = null, at } = {}) {
  const label = name || `${circuit.numQubits}-qubit circuit`
  const blocks = [
    textBlock(`## ${label}\n\nFrom the Circuit Sandbox, ${stamp(at)}. ${circuit.gates.length} gate${circuit.gates.length === 1 ? '' : 's'} on ${circuit.numQubits} qubit${circuit.numQubits === 1 ? '' : 's'}.`),
    circuitBlock({ data: circuitToPortable(circuit), source: 'sandbox', name: label }),
  ]
  if (outcomes) {
    const sampled = outcomes.kind === 'counts'
    blocks.push(plotBlock({
      kind: 'bar',
      title: sampled ? `${label}, ${outcomes.shots} shots` : `${label}, exact probabilities`,
      xLabel: 'outcome',
      yLabel: sampled ? 'count' : 'probability',
      data: sampled ? countsToPlotData([{ name: 'count', counts: outcomes.counts }]) : probsToPlotData(outcomes.probs),
    }))
    if (noise) {
      blocks.push(textBlock(`The plot is the noiseless distribution. The Sandbox was set to ${noise} noise when this was added.`))
    }
  }
  return blocks
}

/**
 * A Compiler program and its last run. `result` is what the page holds:
 * { ok, stdout, stderr, images, counts, durationMs }, or null before a run.
 */
export function compilerBlocks({ code, sdk = 'qiskit', title = '', result = null, at } = {}) {
  const block = codeBlock({ framework: sdk, code })
  if (result) {
    block.lastResult = {
      status: result.ok ? 'ok' : 'error',
      output: result.stdout || '',
      error: result.stderr || '',
      images: result.images || [],
      counts: result.counts || [],
      durationMs: result.durationMs ?? null,
      runAt: Date.now(),
      codeHash: codeHash(code),
    }
  }
  return [
    textBlock(`## ${title || 'Compiler program'}\n\nFrom the Compiler, ${stamp(at)}.`),
    block,
  ]
}

/**
 * A finished hardware job: what ran where, and predicted against measured as
 * a two-series bar plot. Probabilities on both sides, since the prediction
 * is stored as probabilities.
 */
export function hardwareBlocks(job, { at } = {}) {
  const shots = job.shots || Object.values(job.counts || {}).reduce((s, v) => s + v, 0)
  const measured = {}
  for (const [k, v] of Object.entries(job.counts || {})) measured[k] = shots ? v / shots : 0
  const predicted = job.predicted || {}
  const keys = [...new Set([...Object.keys(predicted), ...Object.keys(measured)])].sort()
  const data = ['outcome, predicted, measured', ...keys.map(k => `${k}, ${(predicted[k] || 0).toFixed(4)}, ${(measured[k] || 0).toFixed(4)}`)].join('\n')
  const when = job.created_at ? stamp(new Date(job.created_at)) : stamp(at)
  return [
    textBlock(`## Hardware run on ${job.device}\n\n${shots} shots, submitted ${when}. IBM job id: \`${job.ibm_job_id || job.id}\`. The prediction is the noisy simulation for ${job.device}'s calibration at submit time.`),
    plotBlock({ kind: 'bar', title: `${job.device}, predicted and measured`, xLabel: 'outcome', yLabel: 'probability', data }),
  ]
}
