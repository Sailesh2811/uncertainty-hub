import { useState, useRef, useEffect } from 'react'
import { FolderOpen, Save, Cloud, Download, Upload, Link2, Trash2, Check, ChevronDown, ClipboardPaste } from 'lucide-react'
import {
  listProjects, saveProject, loadProject, deleteProject,
  downloadCircuit, circuitFromJSON, shareURL,
} from '../../lib/quantum/persistence.js'
import { circuitFromQASM, looksLikeQASM } from '../../lib/quantum/qasmImport.js'
import { getUser } from '../../lib/auth.js'
import { listCircuits, saveCircuit, deleteCircuit } from '../../lib/savedCircuits.js'
import QasmImportDialog from './QasmImportDialog.jsx'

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
  // Import can succeed and still have lost something. A QASM file may use a
  // gate the sandbox has no way to draw, and loading a quietly shorter circuit
  // without saying so is the one outcome worth avoiding.
  const [notes, setNotes] = useState([])
  // Circuits that follow the account. The browser store stays the signed-out
  // path — it is the only thing a visitor without an account can have.
  const [cloud, setCloud] = useState([])
  const [busy, setBusy] = useState(false)
  const [pasteOpen, setPasteOpen] = useState(false)
  const signedIn = !!getUser()
  const ref = useRef(null)
  const fileRef = useRef(null)

  const refresh = () => {
    setProjects(listProjects())
    if (!signedIn) { setCloud([]); return }
    // savedCircuits.js swallows nothing, so a sync failure is shown rather
    // than leaving the list looking merely empty.
    listCircuits()
      .then(rows => { setCloud(rows); setError(null) })
      .catch(err => setError(err.message))
  }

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
    if (!name || !name.trim()) return
    saveProject(name.trim(), circuit)
    refresh()
  }

  function handleSaveToAccount() {
    const name = window.prompt('Save to your account as:')
    if (!name || !name.trim()) return
    setBusy(true)
    saveCircuit(name.trim(), circuit)
      .then(() => { setError(null); refresh() })
      .catch(err => setError(err.message))
      .finally(() => setBusy(false))
  }

  function handleDeleteCloud(id) {
    setBusy(true)
    deleteCircuit(id)
      .then(() => { setError(null); refresh() })
      .catch(err => setError(err.message))
      .finally(() => setBusy(false))
  }

  // One importer for both formats: which one it is, is a property of the file,
  // not something the user should have to declare in advance.
  function handleImport(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result)
      try {
        if (looksLikeQASM(text)) {
          const { circuit: parsed, warnings } = circuitFromQASM(text)
          if (!parsed.gates.length && warnings.length) {
            setError('Nothing in that file could be imported.')
            setNotes(warnings)
            return
          }
          onLoad(parsed, file.name)
          setNotes(warnings)
          setError(null)
          // Stay open when there is something to read; a warning the user never
          // sees is the same as no warning at all.
          if (!warnings.length) setOpen(false)
        } else {
          onLoad(circuitFromJSON(text), file.name)
          setError(null)
          setNotes([])
          setOpen(false)
        }
      } catch (err) {
        setError(err.message || 'Could not read file.')
        setNotes([])
      }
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
      <QasmImportDialog
        open={pasteOpen}
        onClose={() => setPasteOpen(false)}
        onLoad={(parsed, warnings) => {
          onLoad(parsed, 'pasted QASM')
          setNotes(warnings || [])
          setError(null)
          setPasteOpen(false)
          if ((warnings || []).length) setOpen(true)
        }}
      />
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
          {signedIn && (
            <Item icon={Cloud} label={busy ? 'Working…' : 'Save to my account'} onClick={handleSaveToAccount} />
          )}
          <Item icon={Download} label="Export as JSON" onClick={() => downloadCircuit(circuit, 'circuit')} />
          <Item icon={Upload} label="Import JSON or QASM file" onClick={() => fileRef.current?.click()} />
          <Item icon={ClipboardPaste} label="Paste QASM…" onClick={() => { setPasteOpen(true); setOpen(false) }} />
          <Item icon={copied ? Check : Link2} label={copied ? 'Link copied' : 'Copy share link'} onClick={handleShare} />
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json,.qasm,text/plain,.txt"
            className="hidden"
            onChange={handleImport}
          />

          {error && <p className="cs-menu-item-blurb" style={{ color: 'var(--danger)', padding: '2px 9px' }}>{error}</p>}

          {notes.length > 0 && (
            <>
              <hr className="cs-menu-sep" />
              <div className="cs-menu-label">Imported with changes</div>
              {notes.map((note, i) => (
                <p key={i} className="cs-menu-item-blurb" style={{ padding: '2px 9px' }}>{note}</p>
              ))}
              <button className="cs-linkbtn" style={{ padding: '4px 9px' }} onClick={() => { setNotes([]); setOpen(false) }}>
                Dismiss
              </button>
            </>
          )}

          {cloud.length > 0 && (
            <>
              <hr className="cs-menu-sep" />
              <div className="cs-menu-label">In your account</div>
              {cloud.map(row => (
                <div key={row.id} className="flex items-center gap-1">
                  <button
                    onClick={() => { onLoad(row.circuit, row.name); setOpen(false) }}
                    className="cs-menu-item truncate"
                  >
                    {row.name}
                  </button>
                  <button
                    onClick={() => handleDeleteCloud(row.id)}
                    title="Delete from your account"
                    className="cs-btn is-icon is-danger"
                    style={{ height: 26, width: 26 }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </>
          )}

          {projects.length > 0 && (
            <>
              <hr className="cs-menu-sep" />
              <div className="cs-menu-label">{signedIn ? 'On this browser' : 'Saved circuits'}</div>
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
