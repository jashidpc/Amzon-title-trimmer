import { useState } from 'react'
import { faArrowLeft, faArrowRight, faPen, faStar } from '@fortawesome/free-solid-svg-icons'
import { Icon, Modal } from '../components/ui'
import { HIGHLIGHT_LIMIT } from '../brand'
import { len } from '../lib/rewrite'
import type { Item } from '../types'

const PAGE = 50

interface Props {
  items: Item[]
  update: (id: number, change: Partial<Item>) => void
  onBack: () => void
  onNext: () => void
}

export default function Highlights({ items, update, onBack, onNext }: Props) {
  const [editing, setEditing] = useState<Item | null>(null)
  const [draft, setDraft] = useState('')
  const [shown, setShown] = useState(PAGE)
  const list = items.filter((i) => i.approved)
  const n = len(draft.trim())
  return (
    <>
      <h2><Icon of={faStar} />Step 4 — Item Highlights</h2>
      <p className="lead">Details trimmed from each title are kept here, so shoppers can still find them.</p>
      <div className="rows">
        {list.slice(0, shown).map((i) => (
          <div className="item" key={i.id} style={{ gridTemplateColumns: 'minmax(0, 1fr) auto' }}>
            <div>
              <div className="was">{i.title}</div>
              <div className={i.highlights ? 'new' : 'new empty'}>{i.highlights || 'No highlights yet'}</div>
              <div className="meta">
                <span className={i.highlights ? 'badge ok' : 'badge'}>{len(i.highlights)} / {HIGHLIGHT_LIMIT}</span>
                {i.sku && <span>{i.sku}</span>}
              </div>
            </div>
            <div className="tail" style={{ gridColumn: 'auto' }}>
              <button className="icon" title="Edit highlights" aria-label="Edit highlights" onClick={() => { setEditing(i); setDraft(i.highlights) }}><Icon of={faPen} /></button>
            </div>
          </div>
        ))}
        {list.length > shown && <button className="btn ghost" onClick={() => setShown(shown + PAGE)}>Show more ({list.length - shown} left)</button>}
      </div>
      <div className="actions">
        <button className="btn ghost back" onClick={onBack}><Icon of={faArrowLeft} />Back</button>
        <button className="btn" onClick={onNext}>Continue to Download<Icon of={faArrowRight} /></button>
      </div>
      <Modal title="Edit Item Highlights" open={!!editing} onClose={() => setEditing(null)}>
        <p className="from">{editing?.title}</p>
        <textarea className="field" aria-label="Item highlights" autoFocus value={draft} onChange={(e) => setDraft(e.target.value.replace(/[\t\r\n]+/g, ' '))} />
        <div className={n > HIGHLIGHT_LIMIT ? 'counter bad' : 'counter'}>{n} / {HIGHLIGHT_LIMIT} characters</div>
        <div className="actions">
          <button className="btn ghost back" onClick={() => setDraft(editing?.autoHighlights ?? '')}>Use suggestion</button>
          <button className="btn ghost" onClick={() => setEditing(null)}>Cancel</button>
          <button className="btn" disabled={n > HIGHLIGHT_LIMIT} onClick={() => { if (editing) update(editing.id, { highlights: draft.trim() }); setEditing(null) }}>Save</button>
        </div>
      </Modal>
    </>
  )
}
