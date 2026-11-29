/** Amazon's generic keyword (search terms) field holds at most 249 bytes. */
export const SEARCH_TERMS_BYTES = 249

const bytes = (s: string) => new TextEncoder().encode(s).length

/**
 * Builds a search-terms line from a keyword list:
 * words already in the titles or highlights are left out (Amazon indexes them already),
 * repeats are removed, the order you typed is kept, and the result fits the byte limit.
 */
export function buildSearchTerms(keywords: string, covered: string[]) {
  const have = new Set(covered.join(' ').toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean))
  const seen = new Set<string>()
  const words: string[] = []
  for (const raw of keywords.split(/[\s,;|]+/u)) {
    const w = raw.replace(/[^\p{L}\p{M}\p{N}'-]/gu, '').toLowerCase()
    if (!w || have.has(w) || seen.has(w)) continue
    seen.add(w)
    words.push(w)
  }
  const kept: string[] = []
  const dropped: string[] = []
  let size = 0
  for (const w of words) {
    const next = size + (kept.length ? 1 : 0) + bytes(w)
    if (next > SEARCH_TERMS_BYTES) { dropped.push(w); continue }
    kept.push(w)
    size = next
  }
  return { terms: kept.join(' '), bytes: size, dropped }
}
