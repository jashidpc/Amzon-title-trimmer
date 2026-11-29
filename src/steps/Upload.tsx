import { useState, type DragEvent } from 'react'
import { faArrowRight, faCircleCheck, faCircleInfo, faCloudArrowUp, faFileArrowUp, faFileImport, faPaste } from '@fortawesome/free-solid-svg-icons'
import { Icon } from '../components/ui'
import { columnName, readFile, titleRows } from '../lib/sheet'
import type { Sheet } from '../types'

interface Props {
  tab: 'file' | 'paste'
  setTab: (t: 'file' | 'paste') => void
  sheet: Sheet | null
  setSheet: (s: Sheet | null) => void
  pasted: string
  setPasted: (t: string) => void
  ready: boolean
  onNext: () => void
}

export default function Upload({ tab, setTab, sheet, setSheet, pasted, setPasted, ready, onNext }: Props) {
  const [over, setOver] = useState(false)
  const [error, setError] = useState('')

  async function load(file: File | undefined) {
    if (!file) return
    setError('')
    try {
      setSheet(await readFile(file))
    } catch (e) {
      setSheet(null)
      setError(e instanceof Error && e.message ? e.message : 'That file could not be read.')
    }
  }
  function onDrop(e: DragEvent) {
    e.preventDefault()
    setOver(false)
    void load(e.dataTransfer.files[0])
  }

  const pastedCount = pasted.split(/\r?\n/).filter((l) => l.trim()).length
  const columns = sheet ? Math.max(...sheet.rows.map((r) => r.length)) : 0

  return (
    <>
      <h2><Icon of={faCloudArrowUp} />Step 1 — Add Your Titles</h2>
      <p className="lead">Choose the Category Listing Report you saved from Seller Central, or type your titles in below.</p>
      <div className="tabs" role="tablist" aria-label="How to add titles">
        <button role="tab" id="tab-file" aria-controls="panel-file" aria-selected={tab === 'file'} onClick={() => setTab('file')}>
          <Icon of={faFileArrowUp} />Upload File
        </button>
        <button role="tab" id="tab-paste" aria-controls="panel-paste" aria-selected={tab === 'paste'} onClick={() => setTab('paste')}>
          <Icon of={faPaste} />Paste Titles
        </button>
      </div>

      <div className="panel" role="tabpanel" id="panel-file" aria-labelledby="tab-file" hidden={tab !== 'file'}>
        <label
          className={over ? 'drop over' : 'drop'}
          onDragOver={(e) => { e.preventDefault(); setOver(true) }}
          onDragLeave={() => setOver(false)}
          onDrop={onDrop}
        >
          <input
            className="sr" type="file" accept=".txt,.csv,.xlsx" aria-label="Choose a report file"
            onChange={(e) => { void load(e.target.files?.[0]); e.target.value = '' }}
          />
          <Icon of={faFileImport} />
          <h3>Drag &amp; drop your report here</h3>
          <p>or click to browse</p>
          <div className="exts"><span>.txt</span><span>.csv</span><span>.xlsx</span></div>
        </label>
        {error && <div className="message bad" role="alert">{error}</div>}
        {sheet && (
          <div className="loaded" role="status">
            <Icon of={faCircleCheck} />
            <span><b>{sheet.fileName}</b> · {titleRows(sheet).length} titles found</span>
            {columns > 1 && (
              <label>
                Title column
                <select className="field" value={sheet.titleCol} onChange={(e) => setSheet({ ...sheet, titleCol: Number(e.target.value) })}>
                  {Array.from({ length: columns }, (_, c) => <option key={c} value={c}>{columnName(sheet, c)}</option>)}
                </select>
              </label>
            )}
          </div>
        )}
        <div className="info">
          <Icon of={faCircleInfo} />
          <div>
            <b>Where you can find the Category Listing Report:</b>
            <ol>
              <li>Open Seller Central and choose <b>Inventory</b> → <b>Inventory Reports</b></li>
              <li>Pick <b>Category Listings Report</b> in the report menu</li>
              <li>Press <b>Request Report</b>, give it a moment, then <b>Download</b></li>
              <li>Add that <b>.txt</b> (tab-separated) file above — titles are read from its <code>item_name</code> column</li>
            </ol>
          </div>
        </div>
      </div>

      <div className="panel" role="tabpanel" id="panel-paste" aria-labelledby="tab-paste" hidden={tab !== 'paste'}>
        <textarea
          className="field" aria-label="Titles, one per line" value={pasted} onChange={(e) => setPasted(e.target.value)}
          placeholder="Paste one title per line"
        />
        <p className="hint">{pastedCount === 1 ? '1 title' : `${pastedCount} titles`} · one per line</p>
      </div>

      <div className="actions">
        <button className="btn" id="toStep2" disabled={!ready} onClick={onNext}>Continue to Configure<Icon of={faArrowRight} /></button>
      </div>
    </>
  )
}
