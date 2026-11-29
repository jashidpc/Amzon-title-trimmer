import type { Cell, Item, Sheet } from '../types'

function csvCell(v: string | number) {
  const s = String(v)
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
const toCsv = (rows: (string | number)[][]) =>
  '﻿' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n'

function save(name: string, data: Blob | string, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(typeof data === 'string' ? new Blob([data], { type }) : data)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

const base = (s: Sheet) => s.fileName.replace(/\.[^.]+$/, '')
const typeOf = (v: Cell) =>
  typeof v === 'number' ? Number : typeof v === 'boolean' ? Boolean : v instanceof Date ? Date : String

/** The input file with approved titles (and highlights, when it has that column) filled in. */
export async function saveCorrected(sheet: Sheet, items: Item[]) {
  const name = `${base(sheet)}-corrected`
  const edits: [number, number, string][] = []
  for (const it of items) {
    if (!it.approved) continue
    if (it.title !== it.original) edits.push([it.row, sheet.titleCol, it.title])
    if (sheet.highlightCol >= 0 && it.highlights) edits.push([it.row, sheet.highlightCol, it.highlights])
  }
  const patch = <T,>(source: T[][], empty: T) => {
    const rows = source.map((r) => [...r])
    for (const [r, c, value] of edits) {
      while (rows[r].length <= c) rows[r].push(empty)
      rows[r][c] = value as T
    }
    return rows
  }
  if (sheet.kind === 'xlsx' && sheet.book) {
    const { default: write } = await import('write-excel-file/browser')
    const sheets = sheet.book.map((s, i) => {
      const data = i === sheet.bookIndex ? patch<Cell>(s.data, null) : s.data
      return {
        sheet: s.name,
        data: data.map((r) =>
          r.map((v) =>
            v == null || v === ''
              ? null
              : { value: v, type: typeOf(v), ...(v instanceof Date ? { format: 'yyyy-mm-dd' } : {}) },
          ),
        ),
      }
    })
    save(`${name}.xlsx`, await write(sheets as Parameters<typeof write>[0] as never).toBlob())
  } else if (sheet.kind === 'csv') {
    save(`${name}.csv`, toCsv(patch(sheet.rows, '')))
  } else {
    const text = patch(sheet.rows, '').map((r) => r.join('\t')).join('\r\n') + '\r\n'
    save(`${name}.txt`, text, 'text/plain;charset=utf-8')
  }
}

export function saveHighlights(sheet: Sheet, items: Item[]) {
  save(
    `${base(sheet)}-highlights.csv`,
    toCsv([
      ['sku', 'title', 'item_highlights'],
      ...items.filter((i) => i.approved && i.highlights).map((i) => [i.sku, i.title, i.highlights]),
    ]),
  )
}

export function saveLog(sheet: Sheet, items: Item[]) {
  save(
    `${base(sheet)}-change-log.csv`,
    toCsv([
      ['sku', 'original_title', 'original_length', 'new_title', 'new_length', 'approved', 'changes'],
      ...items
        .filter((i) => i.title !== i.original)
        .map((i) => [
          i.sku, i.original, [...i.original].length, i.title, [...i.title].length,
          i.approved ? 'yes' : 'no',
          i.log.map((l) => `${l.rule}: ${l.detail}`).join(' | '),
        ]),
    ]),
  )
}
