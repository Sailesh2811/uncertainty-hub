// Screenshot a project page with headless Chrome, for when the Chrome
// extension is not connected. Copy this file into the scratchpad next to an
// `npm i playwright-core` install, then run:
//
//   SLUG=<slug> node shot.mjs <name> <width> <height> ["<js to run first>"]
//
// Writes <name>.png. Optional: CLIP='{"x":0,"y":0,"width":400,"height":300}'
// for a close-up, PORT to use a dev server other than 5199. The JS argument is
// evaluated in the page before the shot (return a Promise to wait on it); a
// returned value is printed as JSON, which is handy for measuring layout.
import { chromium } from 'playwright-core'

const [, , name, w, h, script] = process.argv
const port = process.env.PORT || 5199
const slug = process.env.SLUG || 'quantum-random-number-generator'

const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  timeout: 30000,
  args: ['--disable-gpu'],
})
const page = await browser.newPage({ viewport: { width: +w, height: +h } })
page.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text()))
page.on('pageerror', (e) => console.log('PAGEERR', e.message))

await page.goto(`http://localhost:${port}/projects/${slug}`)
// .pw-title rather than the workbench: on a phone the workbench is hidden
// until the Guide/Workbench switch is flipped.
await page.waitForSelector('.pw-title', { timeout: 15000 })
await page.waitForTimeout(800)
if (script) {
  const result = await page.evaluate(script)
  if (result !== undefined) console.log(JSON.stringify(result, null, 1))
}
await page.waitForTimeout(1500)
await page.screenshot({
  path: `${name}.png`,
  ...(process.env.CLIP ? { clip: JSON.parse(process.env.CLIP) } : {}),
})
await browser.close()
