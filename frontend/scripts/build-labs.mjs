// Builds the three 3D hardware labs for the API to serve (see the LAB_BUILD
// note in vite.config.js and backend/app/routes/labs.py).
//
// One Vite build per lab, so each lab's directory holds everything it loads
// and a pass for one lab opens nothing of another's. Vite keeps an HTML
// input's path relative to the root, so the page lands at
// <out>/labs/<dir>/index.html; it is moved to <out>/index.html, which is
// what GET /api/labs/<dir>/ serves. Asset URLs are absolute (the base), so
// moving the page breaks nothing.
//
// Run before building the API image: the deploy workflow does, and so must
// anyone serving the labs from a local API (`npm run build:labs`).
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, renameSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const frontend = join(dirname(fileURLToPath(import.meta.url)), '..')
const config = readFileSync(join(frontend, 'vite.config.js'), 'utf-8')
const dirs = [...config.match(/const LABS = \{([\s\S]*?)\}/)[1].matchAll(/'([a-z-]+)'/g)].map((m) => m[1])
const vite = join(frontend, 'node_modules', 'vite', 'bin', 'vite.js')

for (const dir of dirs) {
  console.log(`\nBuilding the ${dir} lab`)
  const run = spawnSync(process.execPath, [vite, 'build'], {
    cwd: frontend,
    stdio: 'inherit',
    env: { ...process.env, LAB_BUILD: dir },
  })
  if (run.status !== 0) process.exit(run.status ?? 1)

  const out = join(frontend, '..', 'backend', 'lab_dist', dir)
  const page = join(out, 'labs', dir, 'index.html')
  if (!existsSync(page)) {
    console.error(`No page at ${page}; the lab build did not produce one.`)
    process.exit(1)
  }
  renameSync(page, join(out, 'index.html'))
  rmSync(join(out, 'labs'), { recursive: true, force: true })
}
