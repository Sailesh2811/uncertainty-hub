import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'

/**
 * The CSP in staticwebapp.config.json allows the theme script in index.html by
 * its sha256, so any edit to that script (a comment, a space) makes the
 * browser refuse it and every dark-mode reader gets the white flash back. The
 * hash is taken over LF line endings because that is what CI builds and
 * serves; a Windows checkout has CRLF on disk and would hash differently.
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

  it('allows every inline script in index.html by hash', () => {
    const inline = [...html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)]
      // JSON-LD is data, not script, and CSP does not govern it.
      .filter(([, attrs = '']) => !/\bsrc=|application\/ld\+json/.test(attrs))
      .map(([, , body]) => `'sha256-${createHash('sha256').update(body).digest('base64')}'`)

    expect(inline.length).toBeGreaterThan(0)
    const allowed = cspDirective(policy, 'script-src')
    for (const hash of inline) expect(allowed).toContain(hash)
  })

  it('refuses to be framed', () => {
    // frame-ancestors is ignored in a report-only policy, so X-Frame-Options
    // is what actually stops clickjacking until the CSP is enforced.
    expect(headers['X-Frame-Options']).toBe('DENY')
    expect(cspDirective(policy, 'frame-ancestors')).toEqual(["'none'"])
  })
})
