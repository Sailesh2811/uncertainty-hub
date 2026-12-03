// Records the voice for the guided sequences in the three 3D hardware labs.
//
//   npm run narration             speak every step that has no clip, or whose
//                                 caption changed since its clip was made
//   npm run narration -- --check  only report what is missing or stale
//   npm run narration -- --all    speak everything again
//
// One clip per step, from the step's own title and body (the sequences in
// src/labs/<lab>/data/sequences), turned into its spoken form by
// src/labs/shared/narrationText.ts. Clips are written to
// src/labs/<lab>/narration/<sequence>-<step>.mp3 with a manifest.json that
// records each clip's length and a fingerprint of the words it was spoken
// from. The lab plays a clip only when that fingerprint matches the caption
// on screen, so a stale clip is silent rather than wrong.
//
// The voice is Kokoro, run on this machine: no service, no key. Speaking
// needs two things this repo does not carry, named by environment variables:
//
//   NARRATION_PYTHON   a Python with `kokoro` and `torch` installed
//   NARRATION_FFMPEG   an ffmpeg with libmp3lame (default: `ffmpeg` on PATH)
//
// --check needs neither, so it can run anywhere.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const here = dirname(fileURLToPath(import.meta.url))
const frontend = join(here, '..', '..')
const LABS = ['superconducting', 'trapped-ion', 'neutral-atom']
const args = new Set(process.argv.slice(2))
const checkOnly = args.has('--check')
const everything = args.has('--all')

// The sequences are TypeScript; Vite loads them the way the lab build does.
const server = await createServer({ root: frontend, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { spokenForm, clipKey, clipHash, VOICE, SPEED } = await server.ssrLoadModule('/src/labs/shared/narrationText.ts')
const plans = []
for (const lab of LABS) {
  const { SEQUENCES } = await server.ssrLoadModule(`/src/labs/${lab}/data/sequences/index.ts`)
  const dir = join(frontend, 'src', 'labs', lab, 'narration')
  const manifestPath = join(dir, 'manifest.json')
  const old = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf-8')).clips : {}
  const wanted = {}
  for (const seq of Object.values(SEQUENCES)) {
    for (const step of seq.steps) {
      const key = clipKey(seq.id, step.id)
      if (wanted[key]) throw new Error(`${lab}: two steps share the clip name ${key}`)
      const text = spokenForm(step.title, step.body)
      wanted[key] = { text, hash: clipHash(text) }
    }
  }
  const todo = Object.keys(wanted).filter(
    (key) => everything || old[key]?.hash !== wanted[key].hash || !existsSync(join(dir, `${key}.mp3`)),
  )
  const orphans = existsSync(dir)
    ? readdirSync(dir).filter((f) => f.endsWith('.mp3') && !wanted[f.slice(0, -4)])
    : []
  plans.push({ lab, dir, manifestPath, old, wanted, todo, orphans })
}
await server.close()

const pending = plans.reduce((n, p) => n + p.todo.length, 0)
for (const p of plans) {
  console.log(`${p.lab}: ${Object.keys(p.wanted).length} steps, ${p.todo.length} to speak, ${p.orphans.length} clips with no step`)
  if (checkOnly) for (const key of p.todo) console.log(`  needs a clip: ${key}`)
}
if (checkOnly) process.exit(pending || plans.some((p) => p.orphans.length) ? 1 : 0)

if (pending) {
  const python = process.env.NARRATION_PYTHON
  const ffmpeg = process.env.NARRATION_FFMPEG || 'ffmpeg'
  if (!python) {
    console.error('Set NARRATION_PYTHON to a Python that has kokoro and torch installed.')
    process.exit(1)
  }
  const work = mkdtempSync(join(tmpdir(), 'lab-narration-'))
  try {
    const items = plans.flatMap((p) =>
      p.todo.map((key) => ({ key: `${p.lab}/${key}`, text: p.wanted[key].text, wav: join(work, `${p.lab}--${key}.wav`) })),
    )
    const jobPath = join(work, 'job.json')
    const resultPath = join(work, 'result.json')
    writeFileSync(jobPath, JSON.stringify({ voice: VOICE, speed: SPEED, result: resultPath, items }))
    const spoken = spawnSync(python, [join(here, 'speak.py'), jobPath], {
      stdio: 'inherit',
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
    })
    if (spoken.status !== 0) process.exit(spoken.status ?? 1)
    const result = JSON.parse(readFileSync(resultPath, 'utf-8'))

    for (const p of plans) {
      mkdirSync(p.dir, { recursive: true })
      p.said = {}
      for (const key of p.todo) {
        const item = items.find((i) => i.key === `${p.lab}/${key}`)
        // Speech survives a low bit rate: 48 kbit/s mono is about 6 kB a second.
        const encoded = spawnSync(
          ffmpeg,
          ['-y', '-loglevel', 'error', '-i', item.wav, '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '48k', join(p.dir, `${key}.mp3`)],
          { stdio: 'inherit' },
        )
        if (encoded.status !== 0) {
          console.error(`ffmpeg could not write ${key}.mp3 (is NARRATION_FFMPEG set?)`)
          process.exit(1)
        }
        p.said[key] = result[item.key]
      }
    }
    // What the voice actually said, for a read-through after a big run.
    const report = join(frontend, 'scripts', 'narration', 'last-run.txt')
    writeFileSync(
      report,
      plans
        .flatMap((p) => p.todo.map((key) => `${p.lab}/${key}\n  ${p.wanted[key].text}\n  ${p.said[key].phonemes}\n`))
        .join('\n'),
      'utf-8',
    )
    console.log(`wrote ${report}`)
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}

for (const p of plans) {
  for (const file of p.orphans) rmSync(join(p.dir, file))
  if (!pending && !p.orphans.length && existsSync(p.manifestPath)) continue
  const clips = {}
  for (const key of Object.keys(p.wanted).sort()) {
    const ms = p.said?.[key]?.ms ?? p.old[key]?.ms
    clips[key] = { hash: p.wanted[key].hash, ms }
  }
  mkdirSync(p.dir, { recursive: true })
  writeFileSync(p.manifestPath, `${JSON.stringify({ voice: VOICE, speed: SPEED, clips }, null, 2)}\n`, 'utf-8')
}
console.log(pending ? `spoke ${pending} clips` : 'every step already has its clip')
