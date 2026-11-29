import { useState } from 'react'
import { faArrowLeft, faClockRotateLeft, faDownload, faFileCircleCheck, faStar } from '@fortawesome/free-solid-svg-icons'
import { Icon } from '../components/ui'
import { saveCorrected, saveHighlights, saveLog } from '../lib/download'
import { buildSearchTerms, SEARCH_TERMS_BYTES } from '../lib/keywords'
import type { Item, Sheet } from '../types'

const KINDS = { txt: '.txt', csv: '.csv', xlsx: '.xlsx', paste: '.txt' }

function download(text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'search-terms.txt'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

export default function Download({ sheet, items, onBack }: { sheet: Sheet | null; items: Item[]; onBack: () => void }) {
  const [error, setError] = useState('')
  const [keywords, setKeywords] = useState('')
  const covered = items.filter((i) => i.approved).flatMap((i) => [i.title, i.highlights])
  const terms = buildSearchTerms(keywords, covered)
  const termsFull = terms.bytes > SEARCH_TERMS_BYTES - 40
  const approved = items.filter((i) => i.approved)
  const changed = items.filter((i) => i.title !== i.original)
  const lines = approved.filter((i) => i.highlights)
  async function corrected() {
    if (!sheet) return
    setError('')
    try {
      await saveCorrected(sheet, items)
    } catch {
      setError('The corrected file could not be made. Try saving your report as .csv and uploading it again.')
    }
  }
  return (
    <>
      <h2><Icon of={faDownload} />Step 5 — Download Corrected Files</h2>
      <p className="lead">Everything was prepared on this device. Titles you didn’t approve keep their original wording.</p>
      <div className="files">
        <div className="file">
          <Icon of={faFileCircleCheck} />
          <b>Corrected titles</b>
          <span>Your {sheet ? KINDS[sheet.kind] : ''} file with {approved.length} approved {approved.length === 1 ? 'title' : 'titles'}.{sheet?.kind === 'xlsx' && ' Values are kept; cell colours and formulas are not.'}</span>
          <button className="btn small" onClick={() => void corrected()}><Icon of={faDownload} />Download</button>
        </div>
        <div className="file">
          <Icon of={faStar} />
          <b>Item highlights</b>
          <span>{lines.length} highlights {lines.length === 1 ? 'line' : 'lines'} as a .csv file.</span>
          <button className="btn small" disabled={!lines.length} onClick={() => sheet && saveHighlights(sheet, items)}><Icon of={faDownload} />Download</button>
        </div>
        <div className="file">
          <Icon of={faClockRotateLeft} />
          <b>Change log</b>
          <span>Before and after for {changed.length} rewritten {changed.length === 1 ? 'title' : 'titles'}.</span>
          <button className="btn small" disabled={!changed.length} onClick={() => sheet && saveLog(sheet, items)}><Icon of={faDownload} />Download</button>
        </div>
      </div>
      <h3 className="sub">Search terms (generic keywords)</h3>
      <p className="lead">Paste or upload your keyword list. Words already in your approved titles and highlights are left out, repeats are removed, and the result fits Amazon's {SEARCH_TERMS_BYTES}-byte field.</p>
      <div className="terms">
        <textarea className="field" aria-label="Keywords" value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="Type or paste keywords, separated by spaces, commas or new lines" />
        <div className="terms-row">
          <label className="btn ghost small">
            Upload .txt or .csv
            <input className="sr" type="file" accept=".txt,.csv" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setKeywords(await f.text()); e.target.value = '' }} />
          </label>
          <span className={terms.bytes > SEARCH_TERMS_BYTES ? 'counter bad' : termsFull ? 'counter warn' : 'counter'}>{terms.bytes} / {SEARCH_TERMS_BYTES} bytes</span>
          {terms.dropped.length > 0 && <span className="hint">{terms.dropped.length} keyword{terms.dropped.length === 1 ? '' : 's'} did not fit</span>}
          <button className="btn small" disabled={!terms.terms} onClick={() => download(terms.terms)}><Icon of={faDownload} />Download search terms</button>
        </div>
        {terms.terms && <p className="hint terms-preview">{terms.terms}</p>}
      </div>
      {error && <div className="message bad" role="alert">{error}</div>}
      <div className="actions">
        <button className="btn ghost back" onClick={onBack}><Icon of={faArrowLeft} />Back</button>
      </div>
    </>
  )
}
