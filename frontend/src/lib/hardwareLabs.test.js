// The hardware labs are separate page entries, so three things describe each
// one and nothing but this suite makes them agree: the roster, the page's
// static head (labs/<key>/index.html) and the LABS list in vite.config.js,
// which build-labs.mjs builds for the API to serve. The suite also holds the
// labs out of the static host's build, which is what keeps them paid.
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { HARDWARE_LABS } from './hardwareLabs.js'
import { SITE_URL, metaForPath, sitemapPaths } from './seo.js'

const frontend = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&amp;/g, '&')

describe('hardware labs', () => {
  it('has a page entry and a source tree for every lab', () => {
    for (const lab of HARDWARE_LABS) {
      expect(lab.path, lab.key).toBe(`/labs/${lab.key}/`)
      expect(existsSync(join(frontend, 'labs', lab.key, 'index.html')), lab.key).toBe(true)
      expect(existsSync(join(frontend, 'src', 'labs', lab.key, 'main.tsx')), lab.key).toBe(true)
    }
  })

  it('builds every lab, and only the labs in the roster', () => {
    const config = readFileSync(join(frontend, 'vite.config.js'), 'utf-8')
    const block = config.match(/const LABS = \{([\s\S]*?)\}/)[1]
    const dirs = [...block.matchAll(/'([a-z-]+)'/g)].map((m) => m[1])
    expect(dirs.sort()).toEqual(HARDWARE_LABS.map((lab) => lab.key).sort())
  })

  it('keeps the labs out of the static site build, and serves them from the API', () => {
    const config = readFileSync(join(frontend, 'vite.config.js'), 'utf-8')
    expect(config).toContain("input: { main: fromHere('./index.html') },")
    expect(config).toContain('base: `/api/labs/${LAB_BUILD}/`')
    expect(config).toContain('outDir: fromHere(`../backend/lab_dist/${LAB_BUILD}`)')
    const pkg = JSON.parse(readFileSync(join(frontend, 'package.json'), 'utf-8'))
    expect(pkg.scripts['build:labs']).toBe('node scripts/build-labs.mjs')
    const py = readFileSync(join(frontend, '..', 'backend', 'app', 'services', 'entitlements.py'), 'utf-8')
    const served = [...py.match(/^LABS = \(([^)]*)\)/m)[1].matchAll(/"([a-z-]+)"/g)].map((m) => m[1])
    expect(served.sort()).toEqual(HARDWARE_LABS.map((lab) => lab.key).sort())
  })

  it('boots each lab without a page-side check, since the API is the gate', () => {
    for (const lab of HARDWARE_LABS) {
      const main = readFileSync(join(frontend, 'src', 'labs', lab.key, 'main.tsx'), 'utf-8')
      expect(main, lab.key).not.toMatch(/labGate|gateLab/)
    }
    expect(existsSync(join(frontend, 'src', 'labs', 'shared', 'labGate.ts'))).toBe(false)
  })

  it("keeps each page's static head equal to the roster", () => {
    for (const lab of HARDWARE_LABS) {
      const html = readFileSync(join(frontend, 'labs', lab.key, 'index.html'), 'utf-8')
      const meta = metaForPath(lab.path)
      expect(decode(html.match(/<title>([^<]*)<\/title>/)[1])).toBe(meta.title)
      expect(decode(html.match(/<meta name="description" content="([^"]*)"/)[1])).toBe(meta.description)
      expect(html).toContain(`<link rel="canonical" href="${SITE_URL}${lab.path}" />`)
      expect(html).toContain(`src="/src/labs/${lab.key}/main.tsx"`)
    }
  })

  it('lists every lab in the sitemap, with search copy in the house limits', () => {
    const paths = sitemapPaths()
    for (const lab of HARDWARE_LABS) {
      expect(paths).toContain(lab.path)
      expect(lab.seoTitle.length, lab.seoTitle).toBeLessThanOrEqual(62)
      expect(lab.seoDescription.length, lab.seoDescription).toBeGreaterThanOrEqual(70)
      expect(lab.seoDescription.length, lab.seoDescription).toBeLessThanOrEqual(240)
    }
  })
})
