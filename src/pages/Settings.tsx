import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { exportAll, importAll, importMerge, type Backup, type MergeFile } from '../db'

export default function Settings() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState('')

  const doExport = async () => {
    const data = await exportAll()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `training-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setStatus(`Exported ${data.workouts.length} workouts.`)
  }

  const doImport = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as Backup | MergeFile
      if ('merge' in parsed && parsed.merge) {
        if (!confirm(`Add ${parsed.workouts.length} entries${parsed.description ? ` (${parsed.description})` : ''} to your data? Nothing existing is changed.`)) return
        const { added, skipped } = await importMerge(parsed)
        setStatus(`Added ${added} entries${skipped ? `, skipped ${skipped} already present` : ''}.`)
        return
      }
      const data = parsed as Backup
      if (!confirm(`Replace all data on this phone with the backup from ${data.exportedAt?.slice(0, 10) ?? 'unknown date'}?`)) return
      await importAll(data)
      setStatus(`Imported ${data.workouts.length} workouts.`)
    } catch (err) {
      setStatus(`Import failed: ${(err as Error).message}`)
    }
  }

  return (
    <div className="page">
      <h1>More</h1>
      <ul className="list">
        <li><Link className="row" to="/templates"><span className="row-title">Templates</span><span className="row-sub">Push, Pull, Legs, …</span></Link></li>
      </ul>
      <h2>Backup</h2>
      <p className="muted">All data is stored only on this phone. Export a backup from time to time, e.g. before switching phones.</p>
      <button className="secondary big" onClick={doExport}>Export backup (JSON)</button>
      <button className="secondary big" onClick={() => fileRef.current?.click()}>Import file</button>
      <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && doImport(e.target.files[0])} />
      {status && <p className="note">{status}</p>}
      <p className="muted small">Body diagram adapted from react-body-highlighter (MIT).</p>
    </div>
  )
}
