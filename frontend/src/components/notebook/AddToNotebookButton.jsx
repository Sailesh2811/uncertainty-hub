// The button every workbench surface uses to send a result to the notebook.
// The dialog behind it is a lazy chunk, so a page that never uses it never
// downloads it. `getBlocks` is called on confirm and returns notebook blocks,
// or a promise of them (see lib/notebook/appendToNote.js for the builders);
// callers import the builders inside it so the notebook store stays out of
// their own chunk.
import { lazy, Suspense, useState } from 'react'
import { NotebookPen } from 'lucide-react'

const AddToNotebookDialog = lazy(() => import('./AddToNotebookDialog.jsx'))

export default function AddToNotebookButton({
  getBlocks, defaultTitle, what = 'this result', className = 'cs-btn', label = 'Add to notebook', disabled = false,
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => setOpen(true)}
        disabled={disabled}
        aria-haspopup="dialog"
        title={`Add ${what} to a Research Notebook note`}
      >
        <NotebookPen size={14} aria-hidden="true" /> {label}
      </button>
      {open && (
        <Suspense fallback={null}>
          <AddToNotebookDialog
            onClose={() => setOpen(false)}
            getBlocks={getBlocks}
            defaultTitle={defaultTitle}
            what={what}
          />
        </Suspense>
      )}
    </>
  )
}
