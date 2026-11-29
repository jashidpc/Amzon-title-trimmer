import type { LogEntry, Settings } from '../types'

const PROMO = [
  'best seller', 'bestseller', 'best selling', 'hot item', 'hot sale', 'on sale', 'sale', 'free shipping',
  'free delivery', 'fast shipping', 'limited time offer', 'limited time', 'special offer', 'discount', 'clearance',
  'new arrival', 'new arrivals', '100% quality guaranteed', 'money back guarantee', 'satisfaction guaranteed',
  'guaranteed', 'top rated', 'top quality', 'high quality', 'best quality', 'must have', 'great gift', 'perfect gift',
  'best gift', 'cheap', 'buy now', 'deal of the day',
]
const FILLER = [
  'premium', 'amazing', 'perfect', 'ultimate', 'excellent', 'great', 'beautiful', 'stylish', 'very', 'really',
  'super', 'ideal', 'the', 'a', 'an', 'your', 'our', 'this', 'that',
]
const UNITS: [RegExp, string][] = [
  [/(\d)\s*(?:fluid ounces?|fl\.? ounces?)\b/gi, '$1 fl oz'],
  [/(\d)\s*ounces?\b/gi, '$1 oz'],
  [/(\d)\s*pounds?\b/gi, '$1 lb'],
  [/(\d)\s*inch(?:es)?\b/gi, '$1 in'],
  [/(\d)\s*(?:feet|foot)\b/gi, '$1 ft'],
  [/(\d)\s*kilograms?\b/gi, '$1 kg'],
  [/(\d)\s*millilit(?:er|re)s?\b/gi, '$1 ml'],
  [/(\d)\s*lit(?:er|re)s?\b/gi, '$1 L'],
  [/(\d)\s*centimet(?:er|re)s?\b/gi, '$1 cm'],
  [/(\d)\s*millimet(?:er|re)s?\b/gi, '$1 mm'],
  [/(\d)\s*grams?\b/gi, '$1 g'],
  [/(\d)\s*watts?\b/gi, '$1W'],
  [/(\d)\s*volts?\b/gi, '$1V'],
  [/(\d)\s*pieces?\b/gi, '$1 pc'],
  [/\b(?:pack|set) of (\d+)\b/gi, '$1 Pack'],
]
const SMALL = new Set([
  'and', 'or', 'for', 'with', 'of', 'in', 'on', 'to', 'by', 'at', 'from', 'the', 'a', 'an', '&', 'w/', 'plus',
])
const KEEP_CAPS = new Set([
  'HDMI', 'HEPA', 'RFID', 'WIFI', 'MERV', 'USB', 'LED', 'LCD', 'SPF', 'BPA', 'IPX', 'XXXL', 'XXL', 'OLED', 'ASUS', 'NVME',
])

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** Placeholders standing in for protected phrases. */
const HELD = /[-]/
const EDGE = '[\\p{L}\\p{N}\\uE000-\\uF8FF]'
/** Whole-phrase match that also works next to punctuation and in other alphabets. */
function phrase(words: string[]) {
  const list = [...words].sort((a, b) => b.length - a.length).map((w) => esc(w).replace(/\s+/g, '\\s+'))
  return new RegExp(`(?<!${EDGE})(?:${list.join('|')})(?!${EDGE})`, 'giu')
}

const tidy = (s: string) =>
  s
    .replace(/\s+/g, ' ')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/\(\s*\)|\[\s*\]/g, ' ')
    .replace(/\s+([,;:])/g, '$1')
    .replace(/([,;|])(?:\s*[,;|])+/g, '$1')
    .replace(/(?:\s[-–—|]){2,}\s/g, ' - ')
    .replace(/,\s*[-–—|]\s/g, ', ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,;:|–—-]+|[\s,;:|–—-]+$/g, '')
    .trim()

/** Tidies, and drops a joining word left dangling at the end. */
function trimTail(s: string) {
  let t = tidy(s)
  for (;;) {
    const m = t.match(/^(.*\S)\s+(\S+)$/)
    if (!m || !SMALL.has(m[2].toLowerCase())) return t
    t = tidy(m[1])
  }
}

/** Title length the way people count it (an emoji is one character). */
export const len = (s: string) => [...s].length

export interface Rewrite {
  title: string
  log: LogEntry[]
  removed: string[]
}

export function rewrite(original: string, s: Settings): Rewrite {
  const log: LogEntry[] = []
  const removed: string[] = []
  if (s.onlyOver && len(original) <= s.limit) return { title: original, log, removed }

  // Protected phrases travel as one placeholder character each, so no rule can touch them.
  const held: string[] = []
  let t = original
  const words = s.protectedWords.map((w) => w.trim()).filter(Boolean)
  if (words.length) {
    t = t.replace(phrase(words), (m) => {
      held.push(m)
      return String.fromCharCode(0xe000 + held.length - 1)
    })
  }
  const restore = (x: string) => x.replace(/[-]/g, (c) => held[c.charCodeAt(0) - 0xe000] ?? '')
  const size = (x: string) => len(restore(x))
  const apply = (rule: string, next: string, detail: string) => {
    if (next === t || !next) return
    log.push({ rule, detail: restore(detail) })
    t = next
  }
  const cutWords = (rule: string, list: string[]) => {
    const gone: string[] = []
    const next = t.replace(phrase(list), (m) => {
      gone.push(m)
      return ' '
    })
    if (gone.length) apply(rule, trimTail(next), `Removed “${gone.join('”, “')}”`)
  }

  apply('Spacing', tidy(t), 'Tidied spaces and punctuation')
  if (s.symbols) {
    const gone = new Set<string>()
    const next = t.replace(/[!$?_{}^¬¦~#<>*®™©★☆✔✓✅•"]|\p{Extended_Pictographic}️?/gu, (m, at: number, all: string) => {
      if (m === '"' && /\d/.test(all[at - 1] ?? '')) return m // an inch mark
      gone.add(m)
      return ' '
    })
    apply('Special characters', tidy(next), `Removed ${[...gone].join(' ')}`)
  }
  if (s.promo) cutWords('Promotional phrases', PROMO)
  if (s.fixCaps) {
    const next = t.replace(/(?<![\p{L}\p{N}])\p{Lu}{4,}(?![\p{L}\p{N}])/gu, (w) =>
      KEEP_CAPS.has(w) ? w : w[0] + w.slice(1).toLowerCase(),
    )
    apply('Capital letters', next, 'Changed all-capital words to normal case')
  }
  if (s.repeats) {
    const seen = new Set<string>()
    const gone: string[] = []
    const next = t
      .split(' ')
      .map((w) => {
        const key = w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
        if (HELD.test(w) || key.length < 3 || SMALL.has(key) || /\d/.test(key) || /[()]/.test(w)) return w
        if (seen.has(key)) {
          gone.push(w.replace(/[^\p{L}\p{N}'-]/gu, ''))
          return w.match(/[,;|]+$/)?.[0] ?? ''
        }
        seen.add(key)
        return w
      })
      .join(' ')
    if (gone.length) apply('Repeated words', tidy(next), `Removed repeat of “${gone.join('”, “')}”`)
  }
  if (s.units) apply('Units', UNITS.reduce((x, [re, to]) => x.replace(re, to), t), 'Shortened measurements')

  // The gentler trims below only run while the title is still too long.
  if (s.ampersand && size(t) > s.limit) apply('Short joining words', t.replace(/ and /gi, ' & '), 'Changed “and” to “&”')
  if (s.filler && size(t) > s.limit) {
    // "Long & Perfect Hose" → "Long Hose": a joining word goes with the filler it led to.
    const lead = new RegExp(`\\s(?:&|and|or)(?=\\s+(?:${FILLER.join('|')})\\s)`, 'gi')
    const before = t
    t = t.replace(lead, '')
    cutWords('Filler words', FILLER)
    if (t === before.replace(lead, '')) t = before
  }

  if (size(t) > s.limit) {
    const gone: string[] = []
    // Drop whole trailing phrases first…
    const parts = t.split(/(\s*(?:,(?!\d)|[;|])\s*|\s+[-–—]\s+|\s*(?=\())/)
    for (let i = parts.length - 1; i >= 2 && size(tidy(parts.join(''))) > s.limit; i -= 2) {
      if (HELD.test(parts[i]) || !parts[i].trim()) continue
      const rest = parts.filter((_, n) => n !== i && n !== i - 1).join('')
      // …unless that would throw away most of the title.
      if (size(tidy(rest)) < s.limit * 0.55) continue
      gone.unshift(parts[i])
      parts.splice(i - 1, 2)
    }
    // …then single words from the end.
    const ws = tidy(parts.join('')).split(' ')
    const lost: string[] = []
    for (let i = ws.length - 1; i >= 1 && size(trimTail(ws.join(' '))) > s.limit; i--) {
      if (HELD.test(ws[i])) continue
      lost.unshift(ws[i])
      ws.splice(i, 1)
      // Don't leave "… for" hanging in front of a protected word.
      if (ws[i] && HELD.test(ws[i]) && i > 1 && SMALL.has(ws[i - 1].toLowerCase())) ws.splice(--i, 1)
    }
    t = trimTail(ws.join(' '))
    if (lost.length) gone.unshift(...lost.join(' ').split(/[,;|](?!\d)/))
    const list = gone
      .map((g) => trimTail(g.replace(/[()[\]]/g, ' ')))
      .filter((g) => g && !SMALL.has(g.toLowerCase()))
    removed.push(...list)
    log.push({
      rule: `Trimmed to ${s.limit}`,
      detail: list.length ? `Moved out “${list.map(restore).join('”, “')}”` : 'Trimmed the end of the title',
    })
  }
  // A bracket left open by a cut.
  const count = (c: string) => t.split(c).length
  if (count('(') !== count(')')) t = tidy(t.replace(/[()]/g, ' '))
  // A cut at the front can leave a lower-case start.
  if (t !== original && /^\p{Ll}/u.test(t) && !/^\p{Ll}/u.test(original)) t = t[0].toUpperCase() + t.slice(1)
  return { title: restore(t), log, removed: removed.map(restore) }
}

/** Turns what was cut from a title into a short highlights line: the reasons it stands out, never the title's own words. */
export function buildHighlights(removed: string[], limit: number, title = '') {
  const inTitle = new Set(title.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean))
  const out: string[] = []
  const seen = new Set<string>()
  for (const raw of removed) {
    const words = raw.replace(/\s+/g, ' ').trim().split(' ').filter((w) => !inTitle.has(w.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')))
    let p = words.join(' ').replace(/^[\s,;:|–—-]+|[\s,;:|–—-]+$/g, '').trim()
    if (!p || seen.has(p.toLowerCase())) continue
    p = p[0].toUpperCase() + p.slice(1)
    if (len([...out, p].join('; ')) > limit) continue
    seen.add(p.toLowerCase())
    out.push(p)
  }
  return out.join('; ')
}
