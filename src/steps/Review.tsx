import { useState } from 'react'
import { faArrowLeft, faArrowRight, faCheckDouble, faClockRotateLeft, faListCheck, faPen } from '@fortawesome/free-solid-svg-icons'
import { Icon, Modal } from '../components/ui'
import { len } from '../lib/rewrite'
import type { Item } from '../types'

const PAGE = 50

interface Props {
  items: Item[]
  limit: number
  update: (id: number, change: Partial<Item>) => void
  approve: (ids: Set<number>, on: boolean) => void
  onBack: () => void
  onNext: () => void
}

export default function Review({ items, limit, update, approve, onBack, onNext }: Props) {
  const [search, setSearch] = useState('')
  const [show, setShow] = useState('all')
  const [shown, setShown] = useState(PAGE)
  const [editing, setEditing] = useState<Item | null>(null)
  const [draft, setDraft] = useState('')
  const [logFor, setLogFor] = useState<Item | null>(null)

  const changed = items.filter((i) => i.title !== i.original)
  const tooLong = items.filter((i) => len(i.title) > limit)
  const approved = items.filter((i) => i.approved)
  const q = search.trim().toLowerCase()
  const list = items.filter(
    (i) =>
      (show === 'all' || (show === 'changed' && i.title !== i.original) || (show === 'long' && len(i.title) > limit) || (show === 'waiting' && !i.approved)) &&
      (!q || `${i.sku} ${i.original} ${i.title}`.toLowerCase().includes(q)),
  )
  // Titles that are still too long need a look first, so “Approve all” leaves them alone.
  const fits = list.filter((i) => len(i.title) <= limit)
  const allOn = fits.length > 0 && fits.every((i) => i.approved)
  const draftLength = len(draft.trim())

  function saveDraft() {
    if (!editing) return
    const title = draft.trim()
    if (!title || len(title) > limit) return
    if (title !== editing.title) {
      update(editing.id, { title, approved: true, log: [...editing.log, { rule: 'Edited by you', detail: `Was “${editing.title}”` }] })
    }
    setEditing(null)
  }

  return (
    <>
      <h2><Icon of={faListCheck} />Step 3 — Review &amp; Approve</h2>
      <p className="lead">Tick the titles you’re happy with. Only approved titles go into your corrected file.</p>
      <div className="stats">
        <div className="stat"><b>{items.length}</b>titles</div>
        <div className="stat"><b>{changed.length}</b>rewritten</div>
        <div className="stat"><b>{tooLong.length}</b>still too long</div>
        <div className="stat"><b>{approved.length}</b>approved</div>
      </div>
      <div className="tools">
        <input className="field" type="search" placeholder="Search titles" aria-label="Search titles" value={search} onChange={(e) => { setSearch(e.target.value); setShown(PAGE) }} />
        <select className="field" aria-label="Show" value={show} onChange={(e) => { setShow(e.target.value); setShown(PAGE) }}>
          <option value="all">All titles</option>
          <option value="changed">Rewritten</option>
          <option value="long">Still too long</option>
          <option value="waiting">Not approved</option>
        </select>
        <button className="btn ghost small" disabled={!fits.length} onClick={() => approve(new Set((allOn ? list : fits).map((i) => i.id)), !allOn)}>
          <Icon of={faCheckDouble} />{allOn ? 'Unapprove all' : 'Approve all'}
        </button>
      </div>
      <div className="rows">
        {list.slice(0, shown).map((i) => {
          const n = len(i.title)
          const same = i.title === i.original
          return (
            <div className={i.approved ? 'item on' : 'item'} key={i.id}>
              <input className="check" type="checkbox" aria-label={`Approve ${i.title}`} checked={i.approved} onChange={(e) => update(i.id, { approved: e.target.checked })} />
              <div>
                {!same && <div className="was"><s>{i.original}</s> ({len(i.original)})</div>}
                <div className="new">{i.title}</div>
                <div className="meta">
                  <span className={n > limit ? 'badge bad' : 'badge ok'}>{n} / {limit}</span>
                  <span className={same ? 'badge' : 'badge warn'}>{same ? 'Unchanged' : 'Rewritten'}</span>
                  {i.sku && <span>{i.sku}</span>}
                </div>
              </div>
              <div className="tail">
                <button className="icon" title="Edit title" aria-label="Edit title" onClick={() => { setEditing(i); setDraft(i.title) }}><Icon of={faPen} /></button>
                <button className="icon" title="Change log" aria-label="Change log" onClick={() => setLogFor(i)}><Icon of={faClockRotateLeft} /></button>
              </div>
            </div>
          )
        })}
        {!list.length && <div className="none">No titles match.</div>}
        {list.length > shown && <button className="btn ghost" onClick={() => setShown(shown + PAGE)}>Show more ({list.length - shown} left)</button>}
      </div>
      <div className="actions">
        <button className="btn ghost back" onClick={onBack}><Icon of={faArrowLeft} />Back</button>
        <button className="btn" disabled={!approved.length} onClick={onNext}>Continue to Highlights<Icon of={faArrowRight} /></button>
      </div>

      <Modal title="Edit Title" open={!!editing} onClose={() => setEditing(null)}>
        <p className="from">Original: {editing?.original}</p>
        <textarea className="field" aria-label="New title" autoFocus value={draft} onChange={(e) => setDraft(e.target.value.replace(/[\t\r\n]+/g, ' '))} />
        <div className={draftLength > limit ? 'counter bad' : 'counter'}>{draftLength} / {limit} characters</div>
        <div className="actions">
          <button className="btn ghost back" onClick={() => setDraft(editing?.auto ?? '')}>Use suggestion</button>
          <button className="btn ghost" onClick={() => setEditing(null)}>Cancel</button>
          <button className="btn" disabled={!draftLength || draftLength > limit} onClick={saveDraft}>Save</button>
        </div>
      </Modal>
      <Modal title="Change Log" open={!!logFor} onClose={() => setLogFor(null)}>
        <p className="from">{logFor?.original}</p>
        <ul className="log">
          {logFor?.log.map((l, n) => <li key={n}><b>{l.rule}</b>{l.detail}</li>)}
          {!logFor?.log.length && <li>No changes were needed.</li>}
        </ul>
        <div className="actions"><button className="btn" onClick={() => setLogFor(null)}>Close</button></div>
      </Modal>
    </>
  )
}
