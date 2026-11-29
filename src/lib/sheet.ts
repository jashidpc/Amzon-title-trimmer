import type { Cell, FileKind, Sheet } from '../types'

const TITLE = ['item_name', 'title', 'product_title', 'product_name', 'item_title', 'name']
const SKU = ['item_sku', 'seller_sku', 'contribution_sku', 'sku']
const HIGHLIGHT = ['item_highlights', 'item_highlight', 'highlights']

const norm = (s: string) =>
  s.toLowerCase().replace(/[[#(].*$/, '').trim().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')

function findCol(row: string[], names: string[]) {
  const cells = row.map(norm)
  for (const n of names) {
    const i = cells.indexOf(n)
    if (i >= 0) return i
  }
  return -1
}

/** Comma-separated parsing with quoted cells. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"'
        i++
      } else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"' && cell === '') quoted = true
    else if (c === ',') {
      row.push(cell)
      cell = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += c
  }
  if (cell !== '' || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows
}

/** Seller Central text reports aren't quoted, so inch marks must survive: split on tabs only. */
const parseTabs = (text: string) =>
  text.replace(/\r?\n$/, '').split(/\r?\n/).map((l) => l.split('\t'))

async function readText(file: File) {
  const buf = new Uint8Array(await file.arrayBuffer())
  if (buf[0] === 0xff && buf[1] === 0xfe) return new TextDecoder('utf-16le').decode(buf)
  if (buf[0] === 0xfe && buf[1] === 0xff) return new TextDecoder('utf-16be').decode(buf)
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf)
  } catch {
    return new TextDecoder('windows-1252').decode(buf)
  }
}

function findTitle(rows: string[][]) {
  // Category reports stack several header rows; the machine name (item_name) wins.
  for (const names of [['item_name'], TITLE]) {
    for (let i = 0; i < Math.min(10, rows.length); i++) {
      // Check every matching column: a "Item Name" label can share a row with the item_name column.
      const cells = rows[i].map(norm)
      for (const n of names) {
        for (let col = cells.indexOf(n); col >= 0; col = cells.indexOf(n, col + 1)) {
          // "Item Name" labels can sit above the machine names, so prefer the exact spelling.
          if (names.length > 1 || /item_name/i.test(rows[i][col])) return { row: i, col }
        }
      }
    }
  }
  return null
}

export function makeSheet(kind: FileKind, fileName: string, rows: string[][]): Sheet {
  const hit = findTitle(rows)
  let headerRow = hit?.row ?? -1
  let titleCol = hit?.col ?? 0
  if (!hit) {
    // No known heading: take the column with the longest text.
    const width = Math.max(0, ...rows.map((r) => r.length))
    let best = -1
    for (let c = 0; c < width; c++) {
      const avg = rows.reduce((s, r) => s + (r[c]?.trim().length ?? 0), 0) / (rows.length || 1)
      if (avg > best) {
        best = avg
        titleCol = c
      }
    }
    // With several columns the first row is almost always headings.
    if (width > 1 && rows.length > 1) headerRow = 0
  }
  const head = headerRow >= 0 ? rows[headerRow] : []
  return {
    kind, fileName, rows, headerRow, titleCol,
    skuCol: findCol(head, SKU),
    highlightCol: findCol(head, HIGHLIGHT),
  }
}

const cellText = (c: Cell | undefined) =>
  c == null ? '' : c instanceof Date ? c.toISOString().slice(0, 10) : String(c)

export async function readFile(file: File): Promise<Sheet> {
  const ext = file.name.split('.').pop()?.toLowerCase()
  let sheet: Sheet
  if (ext === 'xlsx') {
    const { default: readXlsx } = await import('read-excel-file/browser')
    const book = (await readXlsx(file)).map((s) => ({ name: s.sheet, data: s.data as Cell[][] }))
    const text = book.map((s) => s.data.map((r) => r.map(cellText)))
    let index = text.findIndex((rows) => findTitle(rows))
    if (index < 0) index = Math.max(0, text.findIndex((rows) => rows.length))
    sheet = { ...makeSheet('xlsx', file.name, text[index] ?? []), book, bookIndex: index }
  } else if (ext === 'csv') {
    sheet = makeSheet('csv', file.name, parseCsv(await readText(file)))
  } else if (ext === 'txt') {
    sheet = makeSheet('txt', file.name, parseTabs(await readText(file)))
  } else {
    throw new Error('Please choose a .txt, .csv or .xlsx file.')
  }
  if (!titleRows(sheet).length) throw new Error('No titles were found in that file.')
  return sheet
}

export function pasteSheet(text: string): Sheet {
  const rows = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => [l])
  return { kind: 'paste', fileName: 'pasted-titles', rows, headerRow: -1, titleCol: 0, skuCol: -1, highlightCol: -1 }
}

export const titleRows = (s: Sheet) =>
  s.rows
    .map((r, row) => ({
      row,
      title: (r[s.titleCol] ?? '').trim(),
      sku: s.skuCol >= 0 ? (r[s.skuCol] ?? '').trim() : '',
    }))
    .filter((r) => r.row > s.headerRow && r.title)

export const columnName = (s: Sheet, c: number) =>
  (s.headerRow >= 0 && s.rows[s.headerRow][c]?.trim()) || `Column ${c + 1}`
