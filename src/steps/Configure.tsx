import { useState } from 'react'
import { faArrowLeft, faArrowRight, faPlus, faSliders, faXmark } from '@fortawesome/free-solid-svg-icons'
import { Icon } from '../components/ui'
import type { Settings } from '../types'

type Flag = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings]
const RULES: [Flag, string, string][] = [
  ['onlyOver', 'Only change titles that are too long', 'Titles already inside the limit stay exactly as they are.'],
  ['promo', 'Remove promotional phrases', 'Cuts wording like “best seller” or “free shipping”.'],
  ['symbols', 'Remove special characters', 'Cuts symbols such as ! $ ? ™ and emoji.'],
  ['repeats', 'Remove repeated words', 'Keeps the first use of each word.'],
  ['units', 'Shorten measurements', 'Turns “12 ounces” into “12 oz” and “pack of 2” into “2 Pack”.'],
  ['fixCaps', 'Fix all-capital words', 'Turns “STAINLESS” into “Stainless”.'],
  ['ampersand', 'Use “&” instead of “and”', 'Only when the title is still too long.'],
  ['filler', 'Remove filler words', 'Cuts words like “premium” or “perfect”, only when still too long.'],
  ['toHighlights', 'Move trimmed details to Item Highlights', 'Details cut from a title become its highlights line.'],
]

interface Props {
  settings: Settings
  setSettings: (s: Settings) => void
  onBack: () => void
  onNext: () => void
}

export default function Configure({ settings, setSettings, onBack, onNext }: Props) {
  const [word, setWord] = useState('')
  const [limit, setLimit] = useState(String(settings.limit))
  function add() {
    const list = [...settings.protectedWords]
    for (const w of word.split(/[,\n]/).map((x) => x.trim()).filter(Boolean)) {
      if (!list.some((x) => x.toLowerCase() === w.toLowerCase())) list.push(w)
    }
    setSettings({ ...settings, protectedWords: list })
    setWord('')
  }
  function commitLimit() {
    const n = Math.min(200, Math.max(20, Math.round(Number(limit)) || 75))
    setLimit(String(n))
    setSettings({ ...settings, limit: n })
  }
  return (
    <>
      <h2><Icon of={faSliders} />Step 2 — Configure Rewrite Rules</h2>
      <p className="lead">Choose how titles are shortened. Nothing is final until you approve it in the next step.</p>
      <label className="limit">
        Longest title allowed
        <input className="field" type="number" min={20} max={200} value={limit} onChange={(e) => setLimit(e.target.value)} onBlur={commitLimit} />
        <span>characters, counting spaces</span>
      </label>
      <div className="rules" style={{ marginTop: 16 }}>
        {RULES.map(([key, name, about]) => (
          <label className="rule" key={key}>
            <input type="checkbox" checked={settings[key]} onChange={(e) => setSettings({ ...settings, [key]: e.target.checked })} />
            <span><b>{name}</b>{about}</span>
          </label>
        ))}
      </div>
      <h3 className="sub">Protected Keywords</h3>
      <p className="lead" style={{ marginBottom: 0 }}>Words and phrases that must stay in every title, such as your brand.</p>
      <form className="addrow" onSubmit={(e) => { e.preventDefault(); add() }}>
        <input className="field" value={word} onChange={(e) => setWord(e.target.value)} placeholder="Type a word or phrase" aria-label="Protected keyword" />
        <button className="btn ghost" disabled={!word.trim()}><Icon of={faPlus} />Add</button>
      </form>
      {settings.protectedWords.length > 0 && (
        <div className="tags">
          {settings.protectedWords.map((w) => (
            <span className="tag" key={w}>
              {w}
              <button aria-label={`Remove ${w}`} onClick={() => setSettings({ ...settings, protectedWords: settings.protectedWords.filter((x) => x !== w) })}>
                <Icon of={faXmark} />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="actions">
        <button className="btn ghost back" onClick={onBack}><Icon of={faArrowLeft} />Back</button>
        <button className="btn" onClick={onNext}>Rewrite Titles<Icon of={faArrowRight} /></button>
      </div>
    </>
  )
}
