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
const VENDOR_GROUPS = [
  // Only ever pulled in by the two figures on the overview and the hero on
  // /learn — all three lazily. By far the heaviest dependency in the tree.
  { name: 'vendor-three', test: /node_modules[\\/](three|@react-three)[\\/]/ },
  // Ahead of tiptap on purpose: TipTap's mathematics extension depends on
  // KaTeX, and whichever group matches first wins — listed after, KaTeX gets
  // swallowed into the notebook chunk and every other page re-downloads it.
  { name: 'vendor-katex', test: /node_modules[\\/]katex[\\/]/ },
  // ProseMirror + the TipTap wrappers, reached only from the notebook editor.
  { name: 'vendor-tiptap', test: /node_modules[\\/](@tiptap|prosemirror-[^\\/]+|y-prosemirror)[\\/]/ },
  // The runtime MDX compiler behind LessonContentRenderer: micromark, mdast,
  // unified and their plugin galaxy. Lesson routes only.
  {
    name: 'vendor-mdx',
    test: /node_modules[\\/](@mdx-js|micromark[^\\/]*|mdast[^\\/]*|remark-[^\\/]+|rehype-[^\\/]+|unified|unist-[^\\/]+|hast-[^\\/]+|vfile[^\\/]*|estree-[^\\/]+|character-entities[^\\/]*|decode-named-character-reference|property-information|space-separated-tokens|comma-separated-tokens|zwitch|longest-streak|ccount|markdown-table|trim-lines|bail|is-plain-obj|trough|devlop|parse-entities|stringify-entities)[\\/]/,
  },
  // Auth + persistence. Eager (the layout reads the session), but it changes
  // on its own schedule, so it should not invalidate the React chunk.
  { name: 'vendor-supabase', test: /node_modules[\\/]@supabase[\\/]/ },
  { name: 'vendor-motion', test: /node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/ },
  // React and the router: the one group that is genuinely required to paint
  // anything, and the one that changes least often.
  {
    name: 'vendor-react',
    test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
  },
]

export default defineConfig({
  plugins: [react(), tailwindcss()],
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
    include: ['src/**/*.test.{js,jsx}'],
    restoreMocks: true,
  },
  build: {
    rollupOptions: {
      output: {
        advancedChunks: { groups: VENDOR_GROUPS },
      },
    },
  },
  server: {
    proxy: {
      '/api': {
        //target: 'https://s-rank-hunter-dojo.hf.space',
        //target: 'http://127.0.0.1:8000',
        //using railway
        target: 'quantum-codebook-production.up.railway.app',
        changeOrigin: true,
      }
    }
  }
})
