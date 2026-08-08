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
    <button onClick={onClick} className="cs-menu-item">
      <Icon size={14} className="shrink-0" /> {label}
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
      try { onLoad(circuitFromJSON(String(reader.result)), file.name); setError(null); setOpen(false) }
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
    <div className="relative shrink-0" ref={ref}>
      <button
        className={`cs-btn${open ? ' is-active' : ''}`}
        onClick={toggleMenu}
        aria-expanded={open}
      >
        <FolderOpen size={13} /> Project <ChevronDown size={12} />
      </button>

      {open && (
        <div className="cs-menu" style={{ width: '17rem' }}>
          <Item icon={Save} label="Save to browser" onClick={handleSave} />
          <Item icon={Download} label="Export as JSON" onClick={() => downloadCircuit(circuit, 'circuit')} />
          <Item icon={Upload} label="Import JSON file" onClick={() => fileRef.current?.click()} />
          <Item icon={copied ? Check : Link2} label={copied ? 'Link copied' : 'Copy share link'} onClick={handleShare} />
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={handleImport} />

          {error && <p className="cs-menu-item-blurb" style={{ color: 'var(--danger)', padding: '2px 9px' }}>{error}</p>}

          {projects.length > 0 && (
            <>
              <hr className="cs-menu-sep" />
              <div className="cs-menu-label">Saved circuits</div>
              {projects.map(name => (
                <div key={name} className="flex items-center gap-1">
                  <button
                    onClick={() => { const c = loadProject(name); if (c) { onLoad(c, name); setOpen(false) } }}
                    className="cs-menu-item truncate"
                  >
                    {name}
                  </button>
                  <button
                    onClick={() => { deleteProject(name); refresh() }}
                    title="Delete"
                    className="cs-btn is-icon is-danger"
                    style={{ height: 26, width: 26 }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  )
}
