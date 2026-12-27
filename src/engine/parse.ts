// Checks an untrusted file and reads it into typed records. Never throws.
import type { FormKind, ParseErrorCode, ParseResult, RawFiling, SkippedRecord } from './types'

export const MAX_FILE_BYTES = 2 * 1024 * 1024

const ERROR_MESSAGES: Record<ParseErrorCode, string> = {
  'too-large': 'This file is over 2 MB. Please choose a smaller file.',
  'empty-file': 'This file is empty.',
  'invalid-json': "This file isn't valid JSON, so we can't read it.",
  'no-filings-list': 'This file has no list called "filings".',
  'empty-list': 'The "filings" list is empty. There is nothing to show.',
  'no-usable-records': "We couldn't read any of the records in this file.",
}

const FORM_KINDS = new Map<string, FormKind>([
  ['incorporation', 'incorporation'],
  ['accounts', 'accounts'],
  ['annual return', 'annual-return'],
  ['share allotment', 'share-allotment'],
  ['loan registered', 'loan-registered'],
  ['loan repaid', 'loan-repaid'],
  ['director joined', 'director-joined'],
  ['director left', 'director-left'],
])

export function readFormKind(form: string): FormKind {
  return FORM_KINDS.get(form.trim().toLowerCase()) ?? 'unknown'
}

export function parseFilings(text: string): ParseResult {
  if (typeof text !== 'string') return fail('invalid-json')
  if (isTooLarge(text)) return fail('too-large')

  // trim() also removes the invisible marker some Windows programs put first.
  const trimmed = text.trim()
  if (trimmed === '') return fail('empty-file')

  let data: unknown
  try {
    data = JSON.parse(trimmed)
  } catch {
    return fail('invalid-json')
  }

  if (!isObject(data) || !Array.isArray(data.filings)) return fail('no-filings-list')
  if (data.filings.length === 0) return fail('empty-list')

  const filings: RawFiling[] = []
  const skipped: SkippedRecord[] = []
  data.filings.forEach((record: unknown, index) => {
    const position = index + 1
    const result = readRecord(record, position)
    if (typeof result === 'string') {
      skipped.push({
        position,
        id: readId(record),
        form: readText(record, 'form'),
        financialYear: readText(record, 'financial_year'),
        reason: result,
      })
    } else {
      filings.push(result)
    }
  })

  if (filings.length === 0) return fail('no-usable-records', skipped)
  return {
    ok: true,
    company: isText(data.company) ? data.company : null,
    note: isText(data.note) ? data.note : null,
    filings,
    skipped,
  }
}

function fail(code: ParseErrorCode, skipped: SkippedRecord[] = []): ParseResult {
  return { ok: false, code, message: ERROR_MESSAGES[code], skipped }
}

function isTooLarge(text: string): boolean {
  // Every character is at least one byte, so a long text needs no exact count.
  return text.length > MAX_FILE_BYTES || new TextEncoder().encode(text).length > MAX_FILE_BYTES
}

/** Returns the record, or the reason it can't be used. */
function readRecord(record: unknown, position: number): RawFiling | string {
  if (!isObject(record)) return "This record isn't a set of named fields."
  const { id, form, filed } = record

  if (isBlank(id)) return 'The filing ID is missing.'
  if (!isText(id)) return "The filing ID isn't text."
  if (isBlank(form)) return 'The form type is missing.'
  if (!isText(form)) return "The form type isn't text."

  // A missing or null field is fine. A field of the wrong type is not.
  const problems: string[] = []
  const text = (key: string, label: string): string | null => {
    const value = record[key]
    if (value === undefined || value === null) return null
    if (typeof value === 'string') return value
    problems.push(`The ${label} isn't text.`)
    return null
  }
  const number = (key: string, label: string): number | null => {
    const value = record[key]
    if (value === undefined || value === null) return null
    if (typeof value === 'number' && Number.isFinite(value)) return value
    problems.push(`The ${label} isn't a usable number.`)
    return null
  }
  const textList = (key: string, label: string): string[] | null => {
    const value = record[key]
    if (value === undefined || value === null) return null
    if (Array.isArray(value) && value.every((item) => typeof item === 'string')) return value
    problems.push(`The ${label} isn't a list of names.`)
    return null
  }

  const filing: RawFiling = {
    position,
    id,
    form,
    kind: readFormKind(form),
    // A bad date never drops a record. normalise.ts reports it.
    filed: dateText(filed),
    financialYear: text('financial_year', 'financial year'),
    unit: text('unit', 'unit'),
    revenue: number('revenue', 'revenue'),
    profit: number('profit', 'profit'),
    capitalInr: number('capital_inr', 'capital'),
    raisedInr: number('raised_inr', 'amount raised'),
    amountInr: number('amount_inr', 'loan amount'),
    shares: number('shares', 'number of shares'),
    shareholders: number('shareholders', 'number of shareholders'),
    lender: text('lender', 'lender'),
    name: text('name', 'name'),
    directors: textList('directors', 'directors field'),
    note: text('note', 'note'),
  }
  return problems.length > 0 ? problems.join(' ') : filing
}

/** The filed date as text. A value that isn't text is kept as its JSON, which is never a valid date. */
function dateText(value: unknown): string | null {
  if (value === undefined || value === null) return null
  if (typeof value === 'string') return value
  try {
    return JSON.stringify(value)
  } catch {
    // Very deep nesting can't be turned back into text.
    return '(not text)'
  }
}

function readText(record: unknown, key: string): string | null {
  if (!isObject(record)) return null
  const value = record[key]
  return isText(value) ? value : null
}

/** The ID to show for a skipped record, if it has one. */
function readId(record: unknown): string | null {
  if (!isObject(record)) return null
  if (isText(record.id)) return record.id
  return typeof record.id === 'number' ? String(record.id) : null
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== ''
}

function isBlank(value: unknown): boolean {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '')
}
