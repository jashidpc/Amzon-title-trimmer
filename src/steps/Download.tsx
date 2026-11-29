import { useState } from 'react'
import { faArrowLeft, faClockRotateLeft, faDownload, faFileCircleCheck, faStar } from '@fortawesome/free-solid-svg-icons'
import { Icon } from '../components/ui'
import { saveCorrected, saveHighlights, saveLog } from '../lib/download'
import type { Item, Sheet } from '../types'

const KINDS = { txt: '.txt', csv: '.csv', xlsx: '.xlsx', paste: '.txt' }

export default function Download({ sheet, items, onBack }: { sheet: Sheet | null; items: Item[]; onBack: () => void }) {
  const [error, setError] = useState('')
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
      {error && <div className="message bad" role="alert">{error}</div>}
      <div className="actions">
        <button className="btn ghost back" onClick={onBack}><Icon of={faArrowLeft} />Back</button>
      </div>
    </>
  )
}
