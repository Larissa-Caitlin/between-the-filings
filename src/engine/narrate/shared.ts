// Lookups, sources and small wording helpers that every part of the story uses.
import { formatCount, formatDate, formatMoney } from '../../format'
import { addTo, label, ref, startYear, tidySpaces } from '../filings'
import { readUnit } from '../normalise'
import type {
  DecidedData,
  Figure,
  Filing,
  FilingRef,
  Finding,
  FindingOf,
  FindingType,
  LoadedFile,
  StoryText,
  Unit,
  YearEntry,
} from '../types'

export const UNIT_NAMES: Record<Unit, string> = { rupees: 'rupees', lakhs: 'lakh', crores: 'crore' }
/** A profit of zero is neither a profit nor a loss. */
export const BREAK_EVEN = 'Break-even'
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
export const MAX_LISTED = 6

/** Lookups used by several parts of the story. */
export interface Context {
  company: string
  data: DecidedData
  findings: readonly Finding[]
  filings: ReadonlyMap<number, Filing>
  /** The figures as now shown, by the position of their filing. */
  shown: ReadonlyMap<number, { revenue: Figure | null; profit: Figure | null }>
  accountsRefs: ReadonlyMap<string, FilingRef[]>
  /** For a year with no accounts, the accounts filed for the nearest years. */
  nearestAccounts: ReadonlyMap<string, FilingRef[]>
}

export function buildContext(file: LoadedFile, data: DecidedData): Context {
  const accountsRefs = new Map<string, FilingRef[]>()
  for (const filing of file.filings) {
    const start = startYear(filing)
    if (filing.kind === 'accounts' && start !== null) addTo(accountsRefs, label(start), ref(filing))
  }

  const nearestAccounts = new Map<string, FilingRef[]>()
  const note = (years: readonly YearEntry[]) => {
    let nearest: FilingRef[] = []
    for (const { year } of years) {
      const own = accountsRefs.get(year)
      if (own) nearest = own
      else nearestAccounts.set(year, [...(nearestAccounts.get(year) ?? []), ...nearest])
    }
  }
  note(data.years)
  note([...data.years].reverse())

  return {
    company: tidySpaces(file.company ?? '') || 'This company',
    data,
    findings: file.findings,
    filings: new Map(file.filings.map((filing) => [filing.position, filing])),
    shown: figuresByFiling(data),
    accountsRefs,
    nearestAccounts,
  }
}

/** The figures as now shown, by the position of the filing they come from. */
export function figuresByFiling(data: DecidedData): Map<number, { revenue: Figure | null; profit: Figure | null }> {
  const shown = new Map<number, { revenue: Figure | null; profit: Figure | null }>()
  for (const year of data.years) {
    const used = year.revenue ?? year.profit
    if (used) shown.set(used.position, { revenue: year.revenue, profit: year.profit })
    for (const version of year.unusedVersions) shown.set(version.position, version)
  }
  return shown
}

export function findingsOf<T extends FindingType>(context: Context, type: T): FindingOf<T>[] {
  return context.findings.filter((finding): finding is FindingOf<T> => finding.type === type)
}

/** The accounts records for a year, including any we had to leave out. */
export function refsForYear(year: string, { accountsRefs, findings }: Context): FilingRef[] {
  const skipped = findings.filter((f) => f.type === 'unreadable' && f.facts.skipped && f.financialYears.includes(year))
  return [...(accountsRefs.get(year) ?? []), ...skipped.flatMap((f) => f.filings)]
}

/** A missing filing can't be a source, so point to the accounts for that year, or the nearest ones. */
export function sourcesForGaps(years: readonly string[], { accountsRefs, nearestAccounts }: Context): FilingRef[] {
  return years.flatMap((year) => accountsRefs.get(year) ?? nearestAccounts.get(year) ?? [])
}

/** True when everything in the record can be read except its filed date. */
export function isDateOnly({ skipped, problems }: FindingOf<'unreadable'>['facts']): boolean {
  return !skipped && problems.every(({ code }) => code === 'missing-date' || code === 'invalid-date')
}

/** Builds a text with its sources, each named once. */
export function say(text: string, from: readonly (FilingRef | Figure | null | undefined)[] = []): StoryText {
  const sources = new Map<number, FilingRef>()
  for (const source of from) {
    if (source && !sources.has(source.position)) sources.set(source.position, ref(source))
  }
  return { text, sources: [...sources.values()] }
}

export function join(parts: readonly StoryText[]): StoryText {
  return say(parts.map((part) => part.text).join(' '), parts.flatMap((part) => part.sources))
}

export function money(figure: Figure): string {
  return formatMoney(figure.rupees)
}

/** For places where the sentence itself doesn't say the figure is corrected or doubtful. */
export function moneyWithMark(figure: Figure): string {
  if (figure.marks.includes('our-reading')) return `${money(figure)} (unit corrected)`
  if (figure.marks.includes('unchecked')) return `${money(figure)} (can't be checked)`
  return figure.marks.includes('looks-wrong') ? `${money(figure)} (looks wrong)` : money(figure)
}

/** "lakh" for a filed "lakhs". A unit we don't know stays as filed. */
export function unitName(filedUnit: string): string {
  const unit = readUnit(filedUnit)
  return unit === null ? filedUnit : UNIT_NAMES[unit]
}

export function filedUnitName(figure: Figure): string {
  const unit = figure.filedUnit === null ? null : readUnit(figure.filedUnit)
  return unit === null ? 'the filed unit' : UNIT_NAMES[unit]
}

export function profitPhrase(profit: Figure, withMark = false): string {
  if (profit.rupees === 0) return 'no profit or loss'
  const size = { ...profit, rupees: Math.abs(profit.rupees) }
  return `a ${profit.rupees < 0 ? 'loss' : 'profit'} of ${withMark ? moneyWithMark(size) : money(size)}`
}

export function dateOf(iso: string | null): string {
  return iso === null ? 'an unknown date' : formatDate(iso)
}

export function inWords(count: number): string {
  return NUMBER_WORDS[count] ?? formatCount(count)
}

/** 1 share, 15,000 shares. */
export function counted(count: number, noun: string): string {
  return `${formatCount(count)} ${noun}${count === 1 ? '' : 's'}`
}

/** one record, two records. */
export function countedWord(count: number, noun: string): string {
  return `${inWords(count)} ${noun}${count === 1 ? '' : 's'}`
}

/** a, b and c. */
export function listOf(items: readonly string[]): string {
  return items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`
}

/** Joins whole clauses, so there is a comma before "and". */
export function clauses(parts: readonly string[]): string {
  return parts.length < 2 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')}, and ${parts.at(-1)}`
}

export function shorten(items: readonly string[]): string {
  if (items.length <= MAX_LISTED) return listOf(items)
  return listOf([...items.slice(0, MAX_LISTED - 1), `${formatCount(items.length - MAX_LISTED + 1)} more`])
}

/** Joins three or more years in a row: 2018-19 to 2021-22, and 2023-24. */
export function listYears(years: readonly string[]): string {
  const start = (year: string | undefined) => Number(year?.slice(0, 4))
  const runs: string[][] = []
  for (const year of years) {
    const run = runs.at(-1)
    if (run && start(year) === start(run.at(-1)) + 1) run.push(year)
    else runs.push([year])
  }
  const items = runs.flatMap((run) => (run.length < 3 ? run : [`${run[0]} to ${run.at(-1)}`]))
  return runs.some((run) => run.length > 2) && items.length <= MAX_LISTED ? clauses(items) : shorten(items)
}

export function listIds(refs: readonly FilingRef[]): string {
  return shorten(refs.map((r) => r.id ?? `record ${r.position}`))
}

export function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
