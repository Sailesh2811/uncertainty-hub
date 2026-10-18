import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'

/**
 * index.html carries no inline script any more — the one it had resolved the
 * theme before first paint, and there is only one theme now — so the CSP no
 * longer needs a script hash. This test is what keeps that true: add an inline
 * script back without adding its sha256 to script-src and the browser refuses
 * to run it. The hash is taken over LF line endings because that is what CI
 * builds and serves; a Windows checkout has CRLF on disk and would hash
 * differently.
 */
const read = (path) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8')

const config = JSON.parse(read('../../public/staticwebapp.config.json'))
const html = read('../../index.html').replace(/\r\n/g, '\n')

function cspDirective(policy, name) {
  const directive = policy.split(';').map((d) => d.trim()).find((d) => d.startsWith(`${name} `))
  return directive ? directive.split(/\s+/).slice(1) : []
}

describe('security headers', () => {
  const headers = config.globalHeaders
  const policy = headers['Content-Security-Policy'] ?? headers['Content-Security-Policy-Report-Only']

  it('sends a content security policy', () => {
    expect(policy).toBeTruthy()
  })

  it('enforces the policy rather than only reporting it', () => {
    // Report-only was the trial period. A report-only policy blocks nothing,
    // and no report endpoint is configured, so it also told nobody anything.
    expect(headers['Content-Security-Policy']).toBeTruthy()
    expect(headers['Content-Security-Policy-Report-Only']).toBeUndefined()
  })

  it('allows every inline script in index.html by hash', () => {
    const inline = [...html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)]
      // JSON-LD is data, not script, and CSP does not govern it.
      .filter(([, attrs = '']) => !/\bsrc=|application\/ld\+json/.test(attrs))
      .map(([, , body]) => `'sha256-${createHash('sha256').update(body).digest('base64')}'`)

    const allowed = cspDirective(policy, 'script-src')
    for (const hash of inline) expect(allowed).toContain(hash)
  })

  it('keeps no hash for a script that is gone', () => {
    // A leftover hash is not a hole, but it is a claim about a file that no
    // longer says that, and the next person to add an inline script trusts it.
    const hashes = cspDirective(policy, 'script-src').filter((s) => s.startsWith("'sha256-"))
    const inlineCount = [...html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)]
      .filter(([, attrs = '']) => !/\bsrc=|application\/ld\+json/.test(attrs)).length
    expect(hashes.length).toBe(inlineCount)
  })

  it('refuses to be framed', () => {
    // Both, for browsers that predate frame-ancestors; the enforced CSP's
    // directive is the one modern browsers honour.
    expect(headers['X-Frame-Options']).toBe('DENY')
    expect(cspDirective(policy, 'frame-ancestors')).toEqual(["'none'"])
  })
})
