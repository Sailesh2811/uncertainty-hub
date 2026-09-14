import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { LESSON_TITLES } from './lessons.js'
import { chapterPagesFor } from '../components/chapters/chapterPages.js'
import {
  LESSON_SEO,
  PROJECT_SEO,
  SITE_URL,
  STATIC_SEO,
  metaForPath,
  sitemapPaths,
} from './seo.js'

const here = dirname(fileURLToPath(import.meta.url))

// The same extraction check-schema.mjs uses: Projects.jsx is the project roster
// and imports JSX, so its slugs are read off the source.
const projectSlugs = [
  ...readFileSync(join(here, '..', 'pages', 'Projects.jsx'), 'utf-8').matchAll(/slug:\s*'([a-z0-9-]+)'/g),
].map((m) => m[1])

const allCopy = [
  ...Object.values(LESSON_SEO),
  ...Object.values(PROJECT_SEO),
  ...Object.values(STATIC_SEO),
]

describe('seo table covers the rosters', () => {
  it('has copy for exactly the lessons in the roster', () => {
    expect(Object.keys(LESSON_SEO).sort()).toEqual(Object.keys(LESSON_TITLES).sort())
  })

  it('has copy for exactly the projects in Projects.jsx', () => {
    expect(projectSlugs.length).toBeGreaterThan(0)
    expect(Object.keys(PROJECT_SEO).sort()).toEqual([...projectSlugs].sort())
  })
})

describe('seo copy', () => {
  it('keeps titles short enough to show whole in results', () => {
    for (const { title } of allCopy) expect(title.length, title).toBeLessThanOrEqual(62)
  })

  it('keeps descriptions within what a results page displays', () => {
    for (const { description } of allCopy) {
      expect(description.length, description).toBeGreaterThanOrEqual(70)
      expect(description.length, description).toBeLessThanOrEqual(240)
    }
  })

  it('uses no em dash (reader-facing copy)', () => {
    for (const { title, description } of allCopy) {
      expect(title).not.toContain('—')
      expect(description).not.toContain('—')
    }
  })

  it('gives every indexable page a distinct title', () => {
    const titles = sitemapPaths().map((p) => metaForPath(p).title)
    expect(new Set(titles).size).toBe(titles.length)
  })
})

describe('metaForPath', () => {
  it('brands the title and makes the canonical absolute', () => {
    const meta = metaForPath('/lesson/grovers_algorithm')
    expect(meta.title).toMatch(/Grover/)
    expect(meta.title).toMatch(/\| Qaulium AI$/)
    expect(meta.canonical).toBe(`${SITE_URL}/lesson/grovers_algorithm`)
    expect(meta.index).toBe(true)
  })

  it('drops the query string and trailing slash from the canonical', () => {
    expect(metaForPath('/learn/?level=2').canonical).toBe(`${SITE_URL}/learn`)
  })

  it('points page one of a chapter, and an unknown part, at the lesson', () => {
    const [first, second] = chapterPagesFor('qubits_states')
    expect(metaForPath(`/lesson/qubits_states/${first.slug}`).canonical).toBe(`${SITE_URL}/lesson/qubits_states`)
    expect(metaForPath('/lesson/qubits_states/nope').canonical).toBe(`${SITE_URL}/lesson/qubits_states`)
    const later = metaForPath(`/lesson/qubits_states/${second.slug}`)
    expect(later.canonical).toBe(`${SITE_URL}/lesson/qubits_states/${second.slug}`)
    expect(later.title).toContain(second.title)
  })

  it.each([
    '/login', '/dashboard', '/settings', '/admin', '/admin/users/abc',
    '/notebook/123', '/notebook/shared/xyz', '/assessment/contest/spring',
    '/lesson/not_a_lesson', '/projects/not-a-project', '/nowhere',
  ])('keeps %s out of search', (path) => {
    expect(metaForPath(path).index).toBe(false)
  })

  it('lists only indexable pages in the sitemap', () => {
    const paths = sitemapPaths()
    expect(paths).toContain('/')
    expect(paths).toContain('/sandbox')
    expect(paths).not.toContain('/login')
    for (const p of paths) expect(metaForPath(p).index, p).toBe(true)
  })
})
