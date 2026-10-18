/**
 * A project is two halves: the brief, served by the API from
 * backend/content/projects/<slug>.json, and its validators, which stay in the
 * bundle. These hold the halves together and keep the brief out of the bundle.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi, beforeEach } from 'vitest'

vi.mock('axios', () => ({ default: { get: vi.fn() } }))
vi.mock('./auth.js', () => ({ authHeaders: async () => ({ Authorization: 'Bearer t' }) }))

const axios = (await import('axios')).default
const { PROJECT_WORKSPACE_SLUGS, loadProjectWorkspace, mergeChecks } = await import('./projectWorkspaces.js')

const here = dirname(fileURLToPath(import.meta.url))
const modulesDir = join(here, 'projectWorkspaces')
const briefsDir = join(here, '..', '..', '..', 'backend', 'content', 'projects')
const brief = (slug) => JSON.parse(readFileSync(join(briefsDir, `${slug}.json`), 'utf8'))

describe('project briefs and validators', () => {
  it('has one brief and one validators module per launchable slug', () => {
    const briefs = readdirSync(briefsDir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort()
    const modules = readdirSync(modulesDir).filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3)).sort()
    expect(briefs).toEqual([...PROJECT_WORKSPACE_SLUGS].sort())
    expect(modules).toEqual(briefs)
  })

  it.each(PROJECT_WORKSPACE_SLUGS)('%s: one check per code step, and no brief text in the bundle', async (slug) => {
    const checks = (await import(`./projectWorkspaces/${slug}.js`)).default
    const data = brief(slug)
    expect(data.slug).toBe(slug)
    expect(Array.isArray(checks)).toBe(true)
    expect(checks).toHaveLength(data.codeTrack.length)
    for (const check of checks) expect(typeof check).toBe('function')

    const src = readFileSync(join(modulesDir, `${slug}.js`), 'utf8')
    expect(src).not.toMatch(/\b(summary|objectives|steps|codeTrack|solution|expectedOutput)\s*:/)
    // No step's prose or solution made its way into the module.
    for (const step of data.codeTrack) {
      expect(src.includes(step.goal)).toBe(false)
      if (step.solution && step.solution.length > 80) expect(src.includes(step.solution)).toBe(false)
    }
  })
})

describe('mergeChecks', () => {
  it('puts each check on its step by index', () => {
    const a = () => ({ pass: true, message: 'a' })
    const merged = mergeChecks({ slug: 'x', codeTrack: [{ title: 'one' }] }, [a])
    expect(merged.codeTrack[0]).toEqual({ title: 'one', validate: a })
  })

  it('fails a step closed when its check is missing', () => {
    const merged = mergeChecks({ codeTrack: [{ title: 'one' }] }, [])
    expect(merged.codeTrack[0].validate({ stdout: '' }).pass).toBe(false)
  })
})

describe('loadProjectWorkspace', () => {
  // A fresh spy per test: after mockReset(), Vitest 3 reports a rejection the
  // loader caught as the test's own failure.
  beforeEach(() => { axios.get = vi.fn() })

  it('is null for a slug with no workspace, without asking the server', async () => {
    expect(await loadProjectWorkspace('not-a-project')).toBeNull()
    expect(axios.get).not.toHaveBeenCalled()
  })

  it('merges the served brief with the bundled checks, sending the token', async () => {
    const slug = 'bell-state-entanglement-chsh'
    axios.get.mockResolvedValue({ data: brief(slug) })
    const project = await loadProjectWorkspace(slug)
    expect(axios.get).toHaveBeenCalledWith(`/api/projects/${slug}/brief`, { headers: { Authorization: 'Bearer t' } })
    expect(project.title).toBe(brief(slug).title)
    expect(project.codeTrack.every((s) => typeof s.validate === 'function')).toBe(true)
  })

  it('treats a 404 as the not-found brief', async () => {
    axios.get.mockImplementation(async () => { throw { response: { status: 404 } } })
    expect(await loadProjectWorkspace('bell-state-entanglement-chsh')).toBeNull()
  })

  it('rejects with the 402 so the page can draw the unlock card', async () => {
    const err = { response: { status: 402, data: { detail: { code: 'locked', kind: 'project', item: 'shor-factoring-rsa' } } } }
    axios.get.mockImplementation(async () => { throw err })
    await expect(loadProjectWorkspace('shor-factoring-rsa')).rejects.toBe(err)
  })
})
