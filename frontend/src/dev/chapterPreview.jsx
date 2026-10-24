// Dev-only harness: renders one chapter page outside the app shell, so a
// headless browser can screenshot it without signing in. Not part of the build.
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import '../index.css'
import '../components/circuit/circuit.css'
import '../components/projects/labs.css'
import '../pages/lesson.css'
import ChapterOutlet from '../components/chapters/ChapterOutlet.jsx'
import ChapterPageNav from '../components/chapters/ChapterPageNav.jsx'
import { chapterPagesFor } from '../components/chapters/chapterPages.js'
import { trackStyle } from '../lib/theme.js'
import { findLessonContext } from '../lib/lessons.js'

const q = new URLSearchParams(location.search)
const id = q.get('id') || 'superposition'
const page = Number(q.get('page') || 0)
const ctx = findLessonContext(id)

createRoot(document.getElementById('root')).render(
  <MemoryRouter>
    <main style={{ padding: '0 16px' }}>
      <div className="lesson-container" style={trackStyle(ctx?.track.key || 'beginner')}>
        <div className="lesson-layout">
          <ChapterPageNav lessonId={id} pages={chapterPagesFor(id)} index={page} />
          <ChapterOutlet lessonId={id} page={page} />
        </div>
      </div>
    </main>
  </MemoryRouter>,
)
