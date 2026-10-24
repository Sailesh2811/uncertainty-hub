// Share a Compiler program by link, with no server in the loop.
//
// The program rides in the URL *fragment* (`/compiler#code=…`), deflated and
// base64url-encoded. A fragment is never sent in an HTTP request, so a shared
// program reaches neither our API nor its logs, and there is no table to
// store, moderate or expire. The cost is length: past MAX_SHARE_CHARS the link
// stops being something a chat app will carry, so the page offers a download
// instead of a link that silently breaks.

export const MAX_SHARE_CHARS = 8000

const SDKS = new Set(['qiskit', 'cirq', 'pennylane'])

function toBase64Url(bytes) {
  let bin = ''
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(text) {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

async function pipe(bytes, stream) {
  const res = new Response(new Blob([bytes]).stream().pipeThrough(stream))
  return new Uint8Array(await res.arrayBuffer())
}

export function canShareByLink() {
  return typeof CompressionStream === 'function' && typeof DecompressionStream === 'function'
}

/**
 * The fragment for a program, or `{ error }` when it cannot be shared.
 * Resolves `{ fragment }` without the leading '#'.
 */
export async function encodeProgram(code, sdk = 'qiskit') {
  if (!canShareByLink()) return { error: 'This browser cannot build share links. Download the program instead.' }
  const packed = await pipe(new TextEncoder().encode(code), new CompressionStream('deflate-raw'))
  const payload = toBase64Url(packed)
  const fragment = `code=${payload}&sdk=${SDKS.has(sdk) ? sdk : 'qiskit'}`
  if (fragment.length > MAX_SHARE_CHARS) {
    return { error: 'This program is too long to share by link. Download it and send the file instead.' }
  }
  return { fragment }
}

/** Read a program back out of a fragment. Null when there is none or it is damaged. */
export async function decodeProgram(hash) {
  const raw = String(hash || '').replace(/^#/, '')
  if (!raw || !canShareByLink()) return null
  const params = new URLSearchParams(raw)
  const payload = params.get('code')
  if (!payload) return null
  try {
    const bytes = await pipe(fromBase64Url(payload), new DecompressionStream('deflate-raw'))
    const code = new TextDecoder().decode(bytes)
    const sdk = params.get('sdk')
    return { code, sdk: SDKS.has(sdk) ? sdk : 'qiskit' }
  } catch {
    return null
  }
}

export function shareUrlFor(fragment, origin = globalThis.location?.origin || '') {
  return `${origin}/compiler#${fragment}`
}
