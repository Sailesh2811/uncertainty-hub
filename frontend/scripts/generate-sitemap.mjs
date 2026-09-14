// Writes public/sitemap.xml from the route table in src/lib/seo.js.
//
// Runs as the first step of `npm run build`, so a lesson or project added to
// that table is in the sitemap of the very deploy that ships it. No <lastmod>:
// the build cannot know when a page's content last changed, and search engines
// learn to ignore a lastmod that is simply the build time.
//
// Run: node scripts/generate-sitemap.mjs

import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { SITE_URL, sitemapPaths } from '../src/lib/seo.js'

const here = dirname(fileURLToPath(import.meta.url))
const out = join(here, '..', 'public', 'sitemap.xml')

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const paths = sitemapPaths()
const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...paths.map((p) => `  <url><loc>${escape(SITE_URL + p)}</loc></url>`),
  '</urlset>',
  '',
].join('\n')

writeFileSync(out, xml)
console.log(`sitemap.xml: ${paths.length} URLs`)
