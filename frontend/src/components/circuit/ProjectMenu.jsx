import { useState, useRef, useEffect } from 'react'
import { FolderOpen, Save, Download, Upload, Link2, Trash2, Check, ChevronDown } from 'lucide-react'
import {
  listProjects, saveProject, loadProject, deleteProject,
  downloadCircuit, circuitFromJSON, shareURL,
} from '../../lib/quantum/persistence.js'

// A single menu row. Hoisted to module scope so it isn't recreated on every
// render of ProjectMenu.
function Item({ icon: Icon, label, onClick }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium text-text-secondary hover:bg-surface-muted/60 hover:text-text-primary transition-colors">
      <Icon size={15} className="shrink-0" /> {label}
    </button>
  )
}

// Save / load / export / import / share menu for circuits.
export default function ProjectMenu({ circuit, onLoad }) {
  const [open, setOpen] = useState(false)
  const [projects, setProjects] = useState([])
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState(null)
  const ref = useRef(null)
  const fileRef = useRef(null)

  const refresh = () => setProjects(listProjects())

  // Refresh the saved-project list when the menu opens (in the handler, not an
  // effect, to avoid a synchronous setState-in-effect render cascade).
  function toggleMenu() {
    const next = !open
    setOpen(next)
    if (next) refresh()
  }

  // While open, close on an outside click.
  useEffect(() => {
    if (!open) return
    const onClick = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    window.addEventListener('mousedown', onClick)
    return () => window.removeEventListener('mousedown', onClick)
  }, [open])

  function handleSave() {
    const name = window.prompt('Save circuit as:')
    if (!name) return
    saveProject(name.trim(), circuit)
    refresh()
  }

  function handleImport(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try { onLoad(circuitFromJSON(String(reader.result))); setError(null); setOpen(false) }
      catch (err) { setError(err.message || 'Could not read file.') }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  async function handleShare() {
    const url = shareURL(circuit)
    try { await navigator.clipboard.writeText(url) } catch { /* ignore */ }
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="relative min-w-[130px] shrink-0" ref={ref}>
      <button
        onClick={toggleMenu}
        className="flex h-10 w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap px-5 text-sm font-semibold rounded-xl border border-border bg-surface-soft text-text-secondary hover:bg-surface-muted transition-all"
      >
        <FolderOpen size={14} /> Project <ChevronDown size={13} className={open ? 'rotate-180 transition-transform' : 'transition-transform'} />
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-2 w-72 rounded-2xl border border-border bg-[#0C0C0F] shadow-2xl p-2">
          <Item icon={Save} label="Save to browser" onClick={handleSave} />
          <Item icon={Download} label="Export as JSON" onClick={() => downloadCircuit(circuit, 'circuit')} />
          <Item icon={Upload} label="Import JSON file" onClick={() => fileRef.current?.click()} />
          <Item icon={copied ? Check : Link2} label={copied ? 'Link copied!' : 'Copy share link'} onClick={handleShare} />
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={handleImport} />

          {error && <p className="text-[11px] text-danger px-2.5 py-1">{error}</p>}

          {projects.length > 0 && (
            <div className="mt-2 pt-2 border-t border-border">
              <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-text-muted">Saved circuits</div>
              {projects.map(name => (
                <div key={name} className="flex items-center gap-1 group">
                  <button
                    onClick={() => { const c = loadProject(name); if (c) { onLoad(c); setOpen(false) } }}
                    className="flex-1 text-left px-2.5 py-1.5 rounded-lg text-sm text-text-secondary hover:bg-surface-muted/60 hover:text-text-primary transition-colors truncate"
                  >
                    {name}
                  </button>
                  <button
                    onClick={() => { deleteProject(name); refresh() }}
                    title="Delete"
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-text-muted hover:bg-danger/10 hover:text-danger transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
