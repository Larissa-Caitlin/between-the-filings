// Converts dates, financial years and money, and keeps every filed value next to the converted one.
import type {
  FiledDate,
  Filing,
  FinancialYear,
  IssueCode,
  Money,
  MoneyField,
  NormaliseIssue,
  NormaliseResult,
  RawFiling,
  Unit,
} from './types'

export const RUPEES_PER_UNIT: Record<Unit, number> = {
  rupees: 1,
  lakhs: 1_00_000,
  crores: 1_00_00_000,
}

const UNIT_SPELLINGS = new Map<string, Unit>([
  ['rupee', 'rupees'],
  ['rupees', 'rupees'],
  ['lakh', 'lakhs'],
  ['lakhs', 'lakhs'],
  ['lac', 'lakhs'],
  ['lacs', 'lakhs'],
  ['crore', 'crores'],
  ['crores', 'crores'],
])

export function normaliseFilings(records: readonly RawFiling[]): NormaliseResult {
  const filings: Filing[] = []
  const issues: NormaliseIssue[] = []

  for (const record of records) {
    const report = (code: IssueCode, message: string) => {
      issues.push({ position: record.position, id: record.id, code, message })
    }
    filings.push({
      position: record.position,
      id: record.id,
      form: record.form,
      kind: record.kind,
      filed: convertDate(record.filed, report),
      financialYear: convertYear(record.financialYear, report),
      ...convertAccounts(record, report),
      capital: convertInr('capital_inr', record.capitalInr, report),
      raised: convertInr('raised_inr', record.raisedInr, report),
      amount: convertInr('amount_inr', record.amountInr, report),
      shares: record.shares,
      shareholders: record.shareholders,
      lender: blankToNull(record.lender),
      name: blankToNull(record.name),
      directors: record.directors && record.directors.filter((name) => name.trim() !== ''),
      note: record.note,
    })
  }

  filings.sort(byFiledDate)
  return { filings, issues }
}

/** Reads YYYY-MM-DD or DD/MM/YYYY. Returns YYYY-MM-DD, or null if it isn't a real date. */
export function readDate(text: string): string | null {
  const trimmed = text.trim()
  const yearFirst = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed)
  const dayFirst = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed)
  const [year, month, day] = yearFirst
    ? [yearFirst[1], yearFirst[2], yearFirst[3]]
    : dayFirst
      ? [dayFirst[3], dayFirst[2], dayFirst[1]]
      : []
  if (!year || !month || !day) return null
  if (Number(day) < 1 || Number(day) > daysInMonth(Number(year), Number(month))) return null
  return `${year}-${month}-${day}`
}

/** Returns null for a unit we don't know. */
export function readUnit(text: string): Unit | null {
  return UNIT_SPELLINGS.get(text.trim().toLowerCase()) ?? null
}

/** Returns 2018 for 2018-19, or null if the text isn't a real financial year. */
export function readFinancialYear(text: string): number | null {
  const match = /^(\d{4})-(\d{2})$/.exec(text.trim())
  if (!match) return null
  const start = Number(match[1])
  return (start + 1) % 100 === Number(match[2]) ? start : null
}

/** A name made only of spaces is no name. */
function blankToNull(text: string | null): string | null {
  return text === null || text.trim() === '' ? null : text
}

type Report = (code: IssueCode, message: string) => void

/** A date we can't read stays unknown. The record is kept, so its figures aren't lost. */
function convertDate(text: string | null, report: Report): FiledDate {
  if (text === null || text.trim() === '') {
    report('missing-date', 'The filed date is missing.')
    return { filedText: text, iso: null }
  }
  const iso = readDate(text)
  if (iso === null) {
    report('invalid-date', `The filed date ${quote(text)} isn't a real date we can read.`)
  }
  return { filedText: text, iso }
}

function convertYear(text: string | null, report: Report): FinancialYear | null {
  if (text === null) return null
  const startYear = readFinancialYear(text)
  if (startYear === null) {
    report('invalid-financial-year', `${quote(text)} isn't a real financial year.`)
  }
  return { filedText: text, startYear }
}

function convertAccounts(record: RawFiling, report: Report): { revenue: Money | null; profit: Money | null } {
  const { revenue, profit, unit } = record
  let perUnit: number | null = null
  if (revenue !== null || profit !== null) {
    if (unit === null || unit.trim() === '') {
      report('missing-unit', "No unit was given, so we can't tell what the figures are worth.")
    } else {
      const known = readUnit(unit)
      if (known !== null) {
        perUnit = RUPEES_PER_UNIT[known]
      } else {
        report('unknown-unit', `We don't know the unit ${quote(unit)}, so we can't tell what the figures are worth.`)
      }
    }
  }
  return {
    revenue: convertMoney('revenue', revenue, unit, perUnit, report),
    profit: convertMoney('profit', profit, unit, perUnit, report),
  }
}

function convertInr(field: MoneyField, value: number | null, report: Report): Money | null {
  return convertMoney(field, value, null, 1, report)
}

function convertMoney(
  field: MoneyField,
  filedValue: number | null,
  filedUnit: string | null,
  rupeesPerUnit: number | null,
  report: Report,
): Money | null {
  if (filedValue === null) return null
  let rupees = rupeesPerUnit === null ? null : toWholeRupees(filedValue, rupeesPerUnit)
  if (rupees !== null && !Number.isSafeInteger(rupees)) {
    report('amount-too-large', `The ${field} figure is too large to convert exactly.`)
    rupees = null
  }
  return { field, filedValue, filedUnit, rupees }
}

export function toWholeRupees(value: number, rupeesPerUnit: number): number {
  // Computers store decimals slightly off. 15 digits drops that error first,
  // so a true half rupee rounds away from zero, the same for profit and loss.
  const size = Number((Math.abs(value) * rupeesPerUnit).toPrecision(15))
  const rounded = Math.round(size)
  return value < 0 && rounded > 0 ? -rounded : rounded
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
    return leap ? 29 : 28
  }
  if (month < 1 || month > 12) return 0
  return [4, 6, 9, 11].includes(month) ? 30 : 31
}

/** Sorts by filed date, unknown dates last, then by place in the file. */
export function byFiledDate(a: Filing, b: Filing): number {
  if (a.filed.iso === b.filed.iso) return a.position - b.position
  if (a.filed.iso === null) return 1
  if (b.filed.iso === null) return -1
  return a.filed.iso < b.filed.iso ? -1 : 1
}

/** Quotes text from the file, cut short so a huge value can't fill the page. */
export function quote(text: string): string {
  const characters = Array.from(text.slice(0, 100))
  return characters.length > 40 ? `"${characters.slice(0, 40).join('')}…"` : `"${text}"`
}
