import { useState } from 'react'
import { faChevronRight, faRotateRight, faScissors, faTriangleExclamation } from '@fortawesome/free-solid-svg-icons'
import { Icon } from './components/ui'
import { About, Footer, Mark, ThemeToggle, Wordmark } from './components/brand'
import { brand, DEFAULT_LIMIT, HIGHLIGHT_LIMIT } from './brand'
import { buildHighlights, len, rewrite } from './lib/rewrite'
import { pasteSheet, titleRows } from './lib/sheet'
import type { Item, Settings, Sheet } from './types'
import Upload from './steps/Upload'
import Configure from './steps/Configure'
import Review from './steps/Review'
import Highlights from './steps/Highlights'
import Download from './steps/Download'

/** Phrases whose words must not be split apart by trimming (e.g. "BPA Free"). */
const PROTECTED_DEFAULTS = ['BPA Free', 'BPA-Free', 'Sugar Free', 'Gluten Free', 'Food Grade', 'Non Stick', 'Dishwasher Safe', 'Leakproof']

const STEPS = ['Upload', 'Configure', 'Review', 'Highlights', 'Download']
const DEFAULTS: Settings = {
  limit: DEFAULT_LIMIT, onlyOver: true, promo: true, symbols: true, repeats: true, units: true, filler: true,
  ampersand: true, fixCaps: true, toHighlights: true, protectedWords: [...PROTECTED_DEFAULTS],
}

export default function App() {
  const [step, setStep] = useState(1)
  const [reached, setReached] = useState(1)
  const [session, setSession] = useState(0)
  const [tab, setTab] = useState<'file' | 'paste'>('file')
  const [file, setFile] = useState<Sheet | null>(null)
  const [pasted, setPasted] = useState('')
  const [settings, setSettings] = useState(DEFAULTS)
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [items, setItems] = useState<Item[]>([])

  const ready = tab === 'file' ? !!file && titleRows(file).length > 0 : !!pasted.trim()

  function go(n: number) {
    setStep(n)
    setReached((r) => Math.max(r, n))
    window.scrollTo({ top: 0 })
  }
  /** New titles or rules make later steps out of date. */
  function stale(limitTo: number) {
    setReached(limitTo)
    setItems([])
  }
  function run() {
    const source = tab === 'file' ? file : pasteSheet(pasted)
    if (!source) return
    setSheet(source)
    setItems(
      titleRows(source).map(({ row, title, sku }, id) => {
        const r = rewrite(title, settings)
        // Highlights need a title within the limit first, and must not repeat title words.
        const highlights = settings.toHighlights && len(r.title) <= settings.limit ? buildHighlights(r.removed, HIGHLIGHT_LIMIT, r.title) : ''
        return {
          id, row, sku, original: title, title: r.title, auto: r.title, log: r.log, highlights, autoHighlights: highlights,
          approved: len(r.title) <= settings.limit && r.title === title,
        }
      }),
    )
    go(3)
  }
  function reset() {
    if ((file || pasted.trim()) && !window.confirm('Start again? Your current titles and edits will be cleared.')) return
    setFile(null)
    setPasted('')
    setTab('file')
    setSettings(DEFAULTS)
    setSheet(null)
    stale(1)
    setStep(1)
    setSession((s) => s + 1)
  }
  const update = (id: number, change: Partial<Item>) => setItems((l) => l.map((i) => (i.id === id ? { ...i, ...change } : i)))
  const approve = (ids: Set<number>, on: boolean) => setItems((l) => l.map((i) => (ids.has(i.id) ? { ...i, approved: on } : i)))

  return (
    <>
      <div className="topbar">
        <div className="wrap">
          <a className="mark" href={brand.site} target="_blank" rel="noopener noreferrer" aria-label={`${brand.person} website`}>
            <Mark />
            <div>
              <div className="mark-name"><Wordmark /></div>
              <div className="mark-tag">{brand.tagline}</div>
            </div>
          </a>
          <div className="bar-tools">
            <ThemeToggle />
          <button className="reset" id="resetTop" onClick={reset} aria-label="New Optimisation"><Icon of={faRotateRight} /><span>New Optimisation</span></button>
          </div>
        </div>
      </div>

      <div className="wrap">
        <header className="hero">
          <div className="hero-badge"><i />{brand.badge}</div>
          <div className="hero-title" role="heading" aria-level={1}><Icon of={faScissors} />{brand.product}</div>
          <p>75-Character Title Checker · <b>Made by {brand.person}</b> · Shorten your titles first, before Amazon does</p>
          <div className="notice"><Icon of={faTriangleExclamation} />Since July 27, 2026 — Amazon may rewrite titles longer than 75 characters</div>
        </header>

        <ol className="steps" aria-label="Steps">
          {STEPS.map((name, i) => {
            const n = i + 1
            const cls = `pill${n === step ? ' now' : n < step ? ' done' : ''}`
            const inner = <><i>{n}</i><span>{name}</span></>
            return (
              <li key={name} aria-current={n === step ? 'step' : undefined}>
                {n !== step && n <= reached
                  ? <button className={cls} aria-label={`Go to ${name}`} onClick={() => setStep(n)}>{inner}</button>
                  : <div className={cls}>{inner}</div>}
                {n < STEPS.length && <Icon of={faChevronRight} />}
              </li>
            )
          })}
        </ol>

        <main className="card" key={session}>
          <section hidden={step !== 1}>
            <Upload
              tab={tab} setTab={(t) => { setTab(t); stale(1) }}
              sheet={file} setSheet={(s) => { setFile(s); stale(1) }}
              pasted={pasted} setPasted={(t) => { setPasted(t); stale(1) }}
              ready={ready} onNext={() => go(2)}
            />
          </section>
          <section hidden={step !== 2}>
            <Configure settings={settings} setSettings={(s) => { setSettings(s); stale(2) }} onBack={() => go(1)} onNext={run} />
          </section>
          <section hidden={step !== 3}>
            <Review items={items} limit={settings.limit} update={update} approve={approve} onBack={() => go(2)} onNext={() => go(4)} />
          </section>
          <section hidden={step !== 4}>
            <Highlights items={items} update={update} onBack={() => go(3)} onNext={() => go(5)} />
          </section>
          <section hidden={step !== 5}>
            <Download sheet={sheet} items={items} onBack={() => go(4)} />
          </section>
        </main>

        <About />
        <Footer />
      </div>
    </>
  )
}
