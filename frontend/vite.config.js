import process from 'node:process'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Vendor chunking. Route-level code splitting already lives in App.jsx; this
// layer splits the *libraries* apart so a single fat dependency does not ride
// along with unrelated app code.
//
// The rule for adding a group: it earns a line here only if it is large AND
// its update cadence differs from the app's, so a cache entry survives a
// deploy. Anything smaller than ~40 kB is better left in the shared chunk than
// paid for as an extra request.
//
// PRIORITY IS LOAD-BEARING, NOT DECORATION. A group with a higher priority
// claims a module first and removes it from every other group. Without it,
// ties are broken by array order, and array order is not the same thing as
// "which group has the better claim": a package the whole app needs can be
// swallowed by a group that only one lazy route reaches, and then the entry
// has to static-import that group's whole chunk to get it.
//
// That is exactly what happened. React's own CJS entry — plus scheduler,
// jsx-runtime and use-sync-external-store — landed in `vendor-three` (pulled
// there as @react-three/fiber's dependency subtree), so index.html preloaded
// 918 kB of WebGL to paint the login page. `vendor-react` therefore outranks
// everything, and no library group may ever be allowed to claim a runtime the
// eager graph depends on.
const VENDOR_GROUPS = [
  // React and the router: the one group that is genuinely required to paint
  // anything, and the one that changes least often. Highest priority so it can
  // never be absorbed by a library that happens to depend on it.
  {
    name: 'vendor-react',
    priority: 100,
    test: /node_modules[\\/](react|react-dom|react-is|react-router|react-router-dom|scheduler|use-sync-external-store)[\\/]/,
  },
  // Ahead of tiptap on purpose: TipTap's mathematics extension depends on
  // KaTeX, and the higher priority is what keeps KaTeX out of the notebook
  // chunk. Ranked below it, every other page would re-download KaTeX.
  { name: 'vendor-katex', priority: 90, test: /node_modules[\\/]katex[\\/]/ },
  // Only ever pulled in by the two figures on the overview and the hero on
  // /learn — all three lazily. By far the heaviest dependency in the tree.
  { name: 'vendor-three', priority: 50, test: /node_modules[\\/](three|@react-three)[\\/]/ },
  // ProseMirror + the TipTap wrappers, reached only from the notebook editor.
  {
    name: 'vendor-tiptap',
    priority: 50,
    test: /node_modules[\\/](@tiptap|prosemirror-[^\\/]+|y-prosemirror)[\\/]/,
  },
  // The runtime MDX compiler behind LessonContentRenderer: micromark, mdast,
  // unified and their plugin galaxy. Lesson routes only.
  {
    name: 'vendor-mdx',
    priority: 50,
    test: /node_modules[\\/](@mdx-js|micromark[^\\/]*|mdast[^\\/]*|remark-[^\\/]+|rehype-[^\\/]+|unified|unist-[^\\/]+|hast-[^\\/]+|vfile[^\\/]*|estree-[^\\/]+|character-entities[^\\/]*|decode-named-character-reference|property-information|space-separated-tokens|comma-separated-tokens|zwitch|longest-streak|ccount|markdown-table|trim-lines|bail|is-plain-obj|trough|devlop|parse-entities|stringify-entities)[\\/]/,
  },
  // Auth + persistence. Eager (the layout reads the session), but it changes
  // on its own schedule, so it should not invalidate the React chunk.
  { name: 'vendor-supabase', priority: 50, test: /node_modules[\\/]@supabase[\\/]/ },
  { name: 'vendor-motion', priority: 50, test: /node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/ },
  // The 3D hardware labs' tweening. Only the lab pages reach it.
  { name: 'vendor-gsap', priority: 50, test: /node_modules[\\/]gsap[\\/]/ },
]

// The 3D hardware labs (src/labs/<modality>) are separate page entries, not
// routes in the SPA: each was written as a full-viewport app that styles
// html, body and :root, so mounting one inside the SPA would repaint the
// whole site after the first visit. Each keeps its own import alias, because
// all three were written against the same `~/` root.
const LABS = {
  sc: 'superconducting',
  na: 'neutral-atom',
  ti: 'trapped-ion',
}
const fromHere = (path) => fileURLToPath(new URL(path, import.meta.url))
const labAliases = {
  ...Object.fromEntries(Object.entries(LABS).map(([key, dir]) => [`@lab-${key}`, fromHere(`./src/labs/${dir}`)])),
  // The site's own source, for the few plain modules a lab shares with it
  // rather than copying: the chapter physics (transmonMath, scMath, cryoMath)
  // and the platform comparison table. Only plain .js with no JSX belongs on
  // this path, since a lab bundle must not pull in the SPA.
  '@site': fromHere('./src'),
}

// The labs are not part of the site build. They are paid content (0017), so
// their code is not on the static host: `npm run build:labs` builds each one
// on its own (LAB_BUILD=<dir>) into backend/lab_dist/<dir> with base
// /api/labs/<dir>/, and the API serves those files only to a browser holding
// that lab's pass (backend/app/routes/labs.py). Under `vite` dev the pages
// are served from source at /labs/<dir>/, ungated.
const LAB_BUILD = process.env.LAB_BUILD
if (LAB_BUILD && !Object.values(LABS).includes(LAB_BUILD)) {
  throw new Error(`LAB_BUILD=${LAB_BUILD} is not a lab in vite.config.js`)
}
const labBuild = LAB_BUILD && {
  base: `/api/labs/${LAB_BUILD}/`,
  // The favicons stay on the static host; nothing in public/ is copied.
  publicDir: false,
  build: {
    outDir: fromHere(`../backend/lab_dist/${LAB_BUILD}`),
    emptyOutDir: true,
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      input: { [`lab-${LAB_BUILD}`]: fromHere(`./labs/${LAB_BUILD}/index.html`) },
      output: { codeSplitting: { groups: VENDOR_GROUPS } },
    },
  },
}

export default defineConfig({
  ...labBuild,
  plugins: [react(), tailwindcss()],
  resolve: { alias: labAliases },
  // Vitest runs its own nested Vite, which the react() plugin above does not
  // reach — so JSX in a component under test fell through to esbuild's default
  // *classic* runtime and threw "React is not defined" on files that (correctly)
  // import only the hooks they use. A no-op for the production build, where
  // plugin-react has already transformed the JSX before esbuild sees it.
  esbuild: { jsx: 'automatic' },
  test: {
    // Node by default: almost everything under test is pure logic, and jsdom
    // costs ~an order of magnitude more per file to spin up. The handful of
    // suites that touch localStorage or the DOM opt in with a
    // `@vitest-environment jsdom` docblock at the top of the file.
    environment: 'node',
    // The labs' physics suites are TypeScript, ported from node:test.
    include: ['src/**/*.test.{js,jsx}', 'src/labs/**/*.test.ts'],
    restoreMocks: true,
  },
  build: labBuild ? labBuild.build : {
    // The per-chunk size warning measures the wrong thing here. Every chunk
    // over this line (three, tiptap, mdx) is behind a lazy route by
    // construction, so its size is a download the reader only pays for on the
    // page that needs it. What actually matters is the *eager* payload — what
    // index.html preloads before anything can paint — and that has a real
    // budget enforced by `npm run check:bundle`, which reads index.html
    // rather than guessing. Raised, not silenced, so a new multi-megabyte
    // dependency still says so.
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      input: { main: fromHere('./index.html') },
      output: {
        // `advancedChunks` is the deprecated spelling of this; rolldown warns
        // on it and ignores it once `codeSplitting` is present.
        codeSplitting: { groups: VENDOR_GROUPS },
      },
    },
  },
  server: {
    proxy: {
      '/api': {
        //target: 'https://s-rank-hunter-dojo.hf.space',
        // API_TARGET lets a dev point at a backend on another port without
        // editing this file, e.g. when 8000 is held by a stale process.
        target: process.env.API_TARGET || 'http://127.0.0.1:8000',
        //using railway
        //target: 'quantum-codebook-production.up.railway.app',
        changeOrigin: true,
      }
    }
  }
})
