// Sorts, groups and names filings, for the other engine files to share.
import { byFiledDate, readFinancialYear } from './normalise'
import { readFormKind } from './parse'
import type { DatedRef, Filing, FilingRef, FormKind, Money, SkippedRecord } from './types'

export type YearlyKind = 'accounts' | 'annual-return'

/** A record and any exact copies of it. */
export interface Group {
  filing: Filing
  copies: Filing[]
}

export function fourDigits(year: number): string {
  return String(year).padStart(4, '0')
}

/** 2018 becomes 2018-19. */
export function label(year: number): string {
  return `${fourDigits(year)}-${String((year + 1) % 100).padStart(2, '0')}`
}

export function startYear(filing: Filing): number | null {
  return filing.financialYear?.startYear ?? null
}

/** Puts records with the same ID and the same content together, in file order. */
export function groupCopies(inFileOrder: readonly Filing[]): Group[] {
  const groups = new Map<string, Group>()
  for (const filing of inFileOrder) {
    const key = contentKey(filing)
    const group = groups.get(key)
    if (group) group.copies.push(filing)
    else groups.set(key, { filing, copies: [filing] })
  }
  return [...groups.values()]
}

/** Everything that makes a record what it is, after conversion. Leaves out position and how dates were written. */
export function contentKey(f: Filing): string {
  const money = (m: Money | null) => m && (m.rupees ?? [m.filedValue, m.filedUnit])
  return JSON.stringify([
    f.id.trim(),
    f.kind === 'unknown' ? f.form.trim().toLowerCase() : f.kind,
    f.filed.iso ?? [f.filed.filedText],
    f.financialYear && (f.financialYear.startYear ?? f.financialYear.filedText),
    [f.revenue, f.profit, f.capital, f.raised, f.amount].map(money),
    f.shares,
    f.shareholders,
    f.lender,
    f.name,
    f.directors,
    f.note,
  ])
}

/** Filings of one kind for each year, earliest first and undated last. On the same date, a lone "Revised" one comes last. */
export function byYear(filings: readonly Filing[], kind: YearlyKind): Map<number, Filing[]> {
  const years = new Map<number, Filing[]>()
  for (const filing of filings) {
    const year = startYear(filing)
    if (filing.kind === kind && year !== null) addTo(years, year, filing)
  }
  for (const versions of years.values()) {
    const revisedOn = new Map<string | null, number>()
    for (const { filed } of versions.filter(isMarkedRevised)) revisedOn.set(filed.iso, (revisedOn.get(filed.iso) ?? 0) + 1)
    const goesLast = (filing: Filing) => Number(isMarkedRevised(filing) && revisedOn.get(filing.filed.iso) === 1)
    versions.sort((a, b) => (a.filed.iso === b.filed.iso ? goesLast(a) - goesLast(b) : 0) || byFiledDate(a, b))
  }
  return years
}

/** The last dated version, or the last one listed if none has a date. */
export function latestVersion(versions: readonly Filing[]): Filing | undefined {
  return versions.filter((f) => f.filed.iso !== null).at(-1) ?? versions.at(-1)
}

/**
 * How we know which version is newest. Takes versions in the order byYear gives.
 * by-date: its date is the latest. by-note: several share that date, and only one is marked "Revised".
 * latest-unclear: several share the newest date. all-unclear: the first one listed shares it too.
 */
export function versionOrder(
  versions: readonly { date: string | null; note: string | null }[],
): 'by-date' | 'by-note' | 'latest-unclear' | 'all-unclear' {
  const latest = versions.filter(({ date }) => date !== null).at(-1)?.date ?? null
  const tied = versions.filter(({ date }) => date === latest)
  if (tied.length < 2) return 'by-date'
  if (tied.filter(isMarkedRevised).length === 1) return 'by-note'
  return versions[0]?.date === latest ? 'all-unclear' : 'latest-unclear'
}

export function isMarkedRevised({ note }: { note: string | null }): boolean {
  return note?.trim().toLowerCase() === 'revised'
}

/** What we could still read of a record that was left out. */
type Skipped = Pick<SkippedRecord, 'form' | 'financialYear'>

export function skippedKind({ form }: Skipped): FormKind | null {
  return form === null ? null : readFormKind(form)
}

export function skippedYear({ financialYear }: Skipped): number | null {
  return financialYear === null ? null : readFinancialYear(financialYear)
}

export function skippedYears(skipped: readonly Skipped[], kind: YearlyKind): number[] {
  return skipped
    .filter((record) => skippedKind(record) === kind)
    .map(skippedYear)
    .filter((year) => year !== null)
}

/** The financial year a date falls in. Financial years start on 1 April. */
export function financialYearOf(iso: string): number {
  const [year = 0, month = 1] = iso.split('-').map(Number)
  return month >= 4 ? year : year - 1
}

export function addTo<K, V>(map: Map<K, V[]>, key: K, value: V): void {
  const list = map.get(key)
  if (list) list.push(value)
  else map.set(key, [value])
}

export function ref(record: FilingRef): FilingRef {
  return { position: record.position, id: record.id }
}

export function datedRef(filing: Filing): DatedRef {
  return { ...ref(filing), date: filing.filed.iso }
}

export function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

/** Takes out extra spaces, so a name reads and matches the same however it was typed. */
export function tidySpaces(text: string): string {
  return text.trim().replace(/\s+/g, ' ')
}
