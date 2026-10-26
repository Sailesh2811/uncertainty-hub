// Offline screenshot harness for lessons and projects behind RequireAuth.
//
//   PAGE=/lesson/<id> node shot.mjs <name> <width> <height> [light|dark] ["<js>"]
//
// A fake, unexpired Supabase session is seeded into localStorage, every
// request to *.supabase.co is aborted, and /api/** is answered from the local
// content files. Nothing reaches the live project or the API.
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'

const [, , name, w, h, theme = 'light', script] = process.argv
const port = process.env.PORT || 5199
const target = '/' + (process.env.PAGE || 'learn').replace(/^.*?(lesson|projects|learn)/, '$1')
const ROOT = 'C:/Users/janak/quantum codebook'
const CONTENT = path.join(ROOT, 'backend/content')
const LEVELS = ['beginner', 'intermediate', 'hardware', 'advance', 'research']

const env = fs.readFileSync(path.join(ROOT, 'frontend/.env'), 'utf8')
const url = /VITE_SUPABASE_URL=(\S+)/.exec(env)[1]
const ref = new URL(url).hostname.split('.')[0]

const now = Math.floor(Date.now() / 1000)
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
const user = {
  id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated',
  email: 'shots@example.test', app_metadata: { provider: 'email' },
  user_metadata: { full_name: 'Screenshot Reader' }, created_at: new Date().toISOString(),
}
const token = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: user.id, exp: now + 86400, role: 'authenticated' })}.sig`
const session = {
  access_token: token, refresh_token: 'offline', token_type: 'bearer',
  expires_in: 86400, expires_at: now + 86400, user,
}

function lessonJson(id) {
  for (const level of LEVELS) {
    const f = path.join(CONTENT, level, `${id}.json`)
    if (fs.existsSync(f)) {
      const lesson = JSON.parse(fs.readFileSync(f, 'utf8'))
      if (lesson.quiz) lesson.quiz = lesson.quiz.map((q) => ({ question: q.question, options: q.options }))
      return lesson
    }
  }
  return null
}

const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  timeout: 30000,
  args: ['--disable-gpu'],
})
const context = await browser.newContext({
  viewport: { width: +w, height: +h },
  colorScheme: theme === 'dark' ? 'dark' : 'light',
})
await context.addInitScript(([key, s, t]) => {
  localStorage.setItem(key, JSON.stringify(s))
  localStorage.setItem('qcb-theme', t)
}, [`sb-${ref}-auth-token`, session, theme])
await context.route('**/*.supabase.co/**', (r) => r.abort())
await context.route('**/api/**', (r) => {
  const p = new URL(r.request().url()).pathname
  const json = (body, status = 200) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
  let m
  if ((m = /^\/api\/lessons\/([a-z0-9_]+)$/.exec(p))) {
    const l = lessonJson(m[1])
    return l ? json(l) : json({ detail: 'not found' }, 404)
  }
  if ((m = /^\/api\/projects\/([a-z0-9-]+)\/brief$/.exec(p))) {
    const f = path.join(CONTENT, 'projects', `${m[1]}.json`)
    return fs.existsSync(f) ? r.fulfill({ status: 200, contentType: 'application/json', body: fs.readFileSync(f, 'utf8') }) : json({}, 404)
  }
  if (p === '/api/entitlements') {
    return json({ paywall: false, pro: true, all_access: true, balance: 0, prices: {}, access_days: null,
      free: { lessons: [], projects: [] }, unlocks: {}, expires: null, notes: { allowance: 10, used: 0, slots: 0 } })
  }
  if (p === '/api/tutor/status' || p === '/api/hardware/status') return json({ configured: false, enabled: false })
  if (/progress|activity|achievements|bookmarks|review/.test(p)) return json(p.endsWith('today') ? { items: [] } : [])
  return json({})
})

const page = await context.newPage()
page.on('console', (m) => m.type() === 'error' && !/supabase|ERR_FAILED/.test(m.text()) && console.log('CONSOLE', m.text()))
page.on('pageerror', (e) => console.log('PAGEERR', e.message))

await page.goto(`http://localhost:${port}${target}`)
await page.waitForSelector(process.env.WAIT || 'main', { timeout: 20000 })
await page.waitForTimeout(1500)
if (script) {
  const result = await page.evaluate(script)
  if (result !== undefined) console.log(JSON.stringify(result))
}
await page.waitForTimeout(800)
console.log('OVERFLOW', await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]))
await page.screenshot({
  path: `${name}.png`,
  fullPage: !!process.env.FULL,
  ...(process.env.CLIP ? { clip: JSON.parse(process.env.CLIP) } : {}),
})
await browser.close()
