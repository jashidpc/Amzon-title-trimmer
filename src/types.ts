export type FileKind = 'txt' | 'csv' | 'xlsx' | 'paste'
export type Cell = string | number | boolean | Date | null

/** A loaded sheet: every row and cell is kept so the corrected file matches the input. */
export interface Sheet {
  kind: FileKind
  fileName: string
  rows: string[][]
  /** Index of the header row, or -1 when there isn't one. */
  headerRow: number
  titleCol: number
  skuCol: number
  highlightCol: number
  /** Excel only: every worksheet with its original values, and which one holds the titles. */
  book?: { name: string; data: Cell[][] }[]
  bookIndex?: number
}

export interface Settings {
  limit: number
  onlyOver: boolean
  promo: boolean
  symbols: boolean
  repeats: boolean
  units: boolean
  filler: boolean
  ampersand: boolean
  fixCaps: boolean
  toHighlights: boolean
  protectedWords: string[]
}

export interface LogEntry {
  rule: string
  detail: string
}

export interface Item {
  id: number
  row: number
  sku: string
  original: string
  title: string
  auto: string
  log: LogEntry[]
  highlights: string
  autoHighlights: string
  approved: boolean
}
