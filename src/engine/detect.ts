// Finds problems in the data. It fixes nothing, chooses nothing and writes no sentences.
import { RUPEES_PER_UNIT, readFinancialYear, readUnit, toWholeRupees } from './normalise'
import { readFormKind } from './parse'
import type {
  DatedRef,
  Filing,
  FilingRef,
  Finding,
  FindingGroup,
  FormKind,
  MissingFigures,
  Money,
  NormaliseIssue,
  SkippedRecord,
  Unit,
  YearRevenue,
} from './types'

export interface DetectInput {
  filings: readonly Filing[]
  skipped: readonly SkippedRecord[]
  issues: readonly NormaliseIssue[]
}

type YearlyKind = 'accounts' | 'annual-return'

/** A record and any exact copies of it. */
interface Group {
  filing: Filing
  copies: Filing[]
}

const GROUP_ORDER: FindingGroup[] = ['fixed', 'our-reading', 'cant-fix', 'worth-knowing']

const UNITS: Unit[] = ['rupees', 'lakhs', 'crores']

/** How far revenue must be from both neighbours before we question its unit. */
const SUSPICIOUS_TIMES = 20

/** Month and day by which each form is usually filed, in the year the financial year ends. */
const USUAL_DATE: Record<YearlyKind, string> = { accounts: '10-30', 'annual-return': '11-29' }

/** Legal fact: for 2019-20, companies got three more months to hold their AGM. */
const AGM_EXTENSION = { startYear: 2019, months: 3 }

export function detectFindings({ filings, skipped, issues }: DetectInput): Finding[] {
  const inFileOrder = [...filings].sort((a, b) => a.position - b.position)
  const groups = groupCopies(inFileOrder)
  const distinct = groups.map((group) => group.filing)
  const accounts = byYear(distinct, 'accounts')
  const returns = byYear(distinct, 'annual-return')
  const accountsYears = new Set([...accounts.keys(), ...skippedYears(skipped, 'accounts')])
  const returnYears = new Set([...returns.keys(), ...skippedYears(skipped, 'annual-return')])
  const range = yearRange(accountsYears)

  const findings = [
    ...findMixedUnits(inFileOrder),
    ...findDateFormats(inFileOrder),
    ...findDuplicates(groups),
    ...findRevisedAccounts(accounts),
    ...findSuspiciousUnits(accounts),
    ...findLoanOrder(distinct, inFileOrder),
    ...findMissingAccounts(range, accountsYears, distinct, skipped),
    ...findMissingReturns(range, returnYears, distinct, skipped),
    ...findUnreadable(groups, skipped, issues),
    ...findConflictingIds(groups),
    ...findOutOfOrder(inFileOrder),
    ...findLate('accounts', accounts, range, skipped),
    ...findLate('annual-return', returns, range, skipped),
    ...findShortFirstYear(distinct, range),
    ...findUnknownForms(inFileOrder),
  ]
  return findings.sort((a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group))
}

// Fixed

function findMixedUnits(filings: readonly Filing[]): Finding[] {
  const accounts = filings.filter((f) => f.kind === 'accounts' && (f.revenue ?? f.profit) !== null)
  const units = UNITS.map((unit) => ({ unit, filings: accounts.filter((f) => unitOf(f) === unit) })).filter(
    (used) => used.filings.length > 0,
  )
  if (units.length < 2) return []
  const involved = accounts.filter((f) => unitOf(f) !== null)
  return [
    {
      id: 'mixed-units',
      type: 'mixed-units',
      group: 'fixed',
      filings: involved.map(ref),
      financialYears: yearsOf(involved),
      facts: { units: units.map((used) => ({ unit: used.unit, filings: used.filings.map(ref) })) },
    },
  ]
}

function findDateFormats(filings: readonly Filing[]): Finding[] {
  const involved: Filing[] = []
  const dates: { position: number; id: string; filedText: string; iso: string }[] = []
  for (const filing of filings) {
    const { filedText, iso } = filing.filed
    // A date we can't read is a different problem. See findUnreadable.
    if (filedText === null || iso === null || filedText.trim() === iso) continue
    involved.push(filing)
    dates.push({ position: filing.position, id: filing.id, filedText, iso })
  }
  if (involved.length === 0) return []
  return [
    {
      id: 'date-format',
      type: 'date-format',
      group: 'fixed',
      filings: involved.map(ref),
      financialYears: yearsOf(involved),
      facts: { dates },
    },
  ]
}

function findDuplicates(groups: readonly Group[]): Finding[] {
  return groups
    .filter((group) => group.copies.length > 1)
    .map(({ filing, copies }) => ({
      id: `duplicate:${filing.position}`,
      type: 'duplicate',
      group: 'fixed',
      filings: copies.map(ref),
      financialYears: yearsOf(copies),
      facts: { copies: copies.length, dates: copies.map((f) => ({ position: f.position, ...f.filed })) },
    }))
}

// Our reading

function findRevisedAccounts(accounts: ReadonlyMap<number, Filing[]>): Finding[] {
  return inYearOrder(accounts)
    .filter(([, versions]) => versions.length > 1)
    .map(([year, versions]) => ({
      id: `revised-accounts:${label(year)}`,
      type: 'revised-accounts',
      group: 'our-reading',
      filings: versions.map(ref),
      financialYears: [label(year)],
      facts: {
        versions: versions.map((f) => ({ ...datedRef(f), revenue: f.revenue, profit: f.profit, note: f.note })),
      },
    }))
}

function findSuspiciousUnits(accounts: ReadonlyMap<number, Filing[]>): Finding[] {
  const years: { revenue: Money; point: YearRevenue }[] = []
  for (const [year, versions] of inYearOrder(accounts)) {
    const latest = latestVersion(versions)
    const revenue = latest?.revenue
    // Zero may be true and no unit explains it, so it is neither flagged nor compared with.
    if (!latest || !revenue || revenue.rupees === null || revenue.rupees === 0) continue
    years.push({ revenue, point: { ...ref(latest), year: label(year), rupees: revenue.rupees } })
  }

  const findings: Finding[] = []
  // Every year we can compare with, in the unit we read it in.
  const trusted: YearRevenue[] = []
  // The nearest earlier year we can trust, in the unit we read it in.
  let before: YearRevenue | undefined
  const trust = (year: YearRevenue) => {
    before = year
    trusted.push(year)
  }
  years.forEach(({ revenue, point }, index) => {
    const after = years[index + 1]?.point
    if (!before || !after) {
      trust(point)
      return
    }
    const smaller = Math.min(before.rupees, after.rupees)
    const larger = Math.max(before.rupees, after.rupees)
    const tooLow = point.rupees * SUSPICIOUS_TIMES < smaller
    const tooHigh = point.rupees > larger * SUSPICIOUS_TIMES
    if (!tooLow && !tooHigh) {
      trust(point)
      return
    }

    const filedUnit = revenue.filedUnit === null ? null : readUnit(revenue.filedUnit)
    const fitting = UNITS.filter((unit) => unit !== filedUnit)
      .map((unit) => ({ unit, rupees: toWholeRupees(revenue.filedValue, RUPEES_PER_UNIT[unit]) }))
      .filter(({ rupees }) => rupees >= smaller / 2 && rupees <= larger * 2)
    const suggestion = fitting.length === 1 ? fitting[0] : undefined
    findings.push({
      id: `suspicious-unit:${point.year}`,
      type: 'suspicious-unit',
      group: suggestion ? 'our-reading' : 'cant-fix',
      filings: [{ position: point.position, id: point.id }],
      financialYears: [point.year],
      facts: {
        filedValue: revenue.filedValue,
        filedUnit: revenue.filedUnit,
        rupees: point.rupees,
        before,
        after,
        suggestedUnit: suggestion?.unit ?? null,
        suggestedRupees: suggestion?.rupees ?? null,
      },
    })
    // A year that looks wrong and has no correction is never compared with.
    if (suggestion) trust({ ...point, rupees: suggestion.rupees })
  })
  return [...findings, ...findUncheckedUnits(trusted)]
}

/** The first and last years have one neighbour each. Far from it, nothing shows which of the two is right. */
function findUncheckedUnits(years: readonly YearRevenue[]): Finding[] {
  const [first, second] = years
  const last = years.at(-1)
  const beforeLast = years.at(-2)
  if (!first || !second || !last || !beforeLast) return []
  const isFar = (a: YearRevenue, b: YearRevenue) => {
    const [smaller, larger] = [Math.abs(a.rupees), Math.abs(b.rupees)].sort((x, y) => x - y) as [number, number]
    return smaller * SUSPICIOUS_TIMES < larger
  }
  const finding = (unchecked: YearRevenue[], neighbour: YearRevenue | null): Finding => ({
    id: `unchecked-unit:${unchecked[0]?.year}`,
    type: 'unchecked-unit',
    group: 'cant-fix',
    filings: unchecked.map(ref),
    financialYears: unchecked.map(({ year }) => year),
    facts: { years: unchecked, neighbour },
  })
  if (years.length === 2) return isFar(first, last) ? [finding([first, last], null)] : []
  return [
    ...(isFar(first, second) ? [finding([first], second)] : []),
    ...(isFar(last, beforeLast) ? [finding([last], beforeLast)] : []),
  ]
}

function findLoanOrder(distinct: readonly Filing[], inFileOrder: readonly Filing[]): Finding[] {
  const indexInFile = new Map(inFileOrder.map((f, index) => [f.position, index]))
  const registrations = loansByKey(distinct, 'loan-registered')
  const findings: Finding[] = []
  for (const [key, repayments] of loansByKey(distinct, 'loan-repaid')) {
    // Pair each repayment with the earliest loan not yet paired, so two equal loans don't mix.
    const registered = registrations.get(key) ?? []
    repayments.forEach((repaid, index) => {
      const loan = registered[index]
      if (!loan || compareText(repaid.date, loan.date) >= 0) return
      const place = indexInFile.get(repaid.filing.position) ?? -1
      const previous = inFileOrder[place - 1]
      const next = inFileOrder[place + 1]
      findings.push({
        id: `loan-order:${repaid.filing.position}-${loan.filing.position}`,
        type: 'loan-order',
        group: 'our-reading',
        filings: [ref(repaid.filing), ref(loan.filing)],
        financialYears: yearsOf([repaid.filing, loan.filing]),
        facts: {
          lender: repaid.lender,
          rupees: repaid.rupees,
          repaid: datedRef(repaid.filing),
          registered: datedRef(loan.filing),
          listedBefore: previous ? datedRef(previous) : null,
          listedAfter: next ? datedRef(next) : null,
        },
      })
    })
  }
  return findings
}

// Can't fix

function findMissingAccounts(
  range: YearRange | null,
  found: ReadonlySet<number>,
  distinct: readonly Filing[],
  skipped: readonly SkippedRecord[],
): Finding[] {
  const missing = yearsWithout(range, found)
  if (!range || missing.length === 0) return []
  return [
    {
      id: 'missing-accounts',
      type: 'missing-accounts',
      group: 'cant-fix',
      filings: [],
      financialYears: missing.map(label),
      facts: missingFacts(range, 'accounts', distinct, skipped),
    },
  ]
}

function findMissingReturns(
  range: YearRange | null,
  found: ReadonlySet<number>,
  distinct: readonly Filing[],
  skipped: readonly SkippedRecord[],
): Finding[] {
  if (!range) return []
  const latest = distinct.reduce<Filing | null>((best, filing) => {
    if (filing.filed.iso === null) return best
    return best?.filed.iso && best.filed.iso >= filing.filed.iso ? best : filing
  }, null)
  const latestFiled = latest?.filed.iso ?? null
  const absent = yearsWithout(range, found)
  const notDue = absent.filter((year) => latestFiled !== null && usualDate('annual-return', year) > latestFiled)
  const missing = absent.filter((year) => !notDue.includes(year))

  const findings: Finding[] = []
  if (missing.length > 0) {
    findings.push({
      id: 'missing-returns',
      type: 'missing-returns',
      group: 'cant-fix',
      filings: [],
      financialYears: missing.map(label),
      facts: missingFacts(range, 'annual-return', distinct, skipped),
    })
  }
  if (latest && latestFiled !== null && notDue.length > 0) {
    findings.push({
      id: 'return-not-due',
      type: 'return-not-due',
      group: 'worth-knowing',
      filings: [ref(latest)],
      financialYears: notDue.map(label),
      facts: {
        years: notDue.map((year) => ({ year: label(year), dueDate: usualDate('annual-return', year) })),
        latestFiled,
      },
    })
  }
  return findings
}

function missingFacts(
  range: YearRange,
  kind: YearlyKind,
  distinct: readonly Filing[],
  skipped: readonly SkippedRecord[],
) {
  const kept = distinct.filter((f) => f.kind === kind && startYear(f) === null)
  const dropped = skipped.filter((s) => skippedKind(s) === kind && skippedYear(s) === null)
  const yearUnknown = [...kept, ...dropped].map(ref).sort((a, b) => a.position - b.position)
  return { firstYear: label(range.first), lastYear: label(range.last), yearUnknown }
}

function findUnreadable(
  groups: readonly Group[],
  skipped: readonly SkippedRecord[],
  issues: readonly NormaliseIssue[],
): Finding[] {
  const issuesAt = new Map<number, NormaliseIssue[]>()
  for (const issue of issues) addTo(issuesAt, issue.position, issue)

  const findings: Finding[] = skipped.map((record) => {
    const year = skippedYear(record)
    return {
      id: `unreadable:${record.position}`,
      type: 'unreadable',
      group: 'cant-fix',
      filings: [ref(record)],
      financialYears: year === null ? [] : [label(year)],
      facts: {
        skipped: true,
        form: record.form,
        filedText: null,
        problems: [{ code: 'skipped', message: record.reason }],
      },
    }
  })

  for (const { filing, copies } of groups) {
    const reported = issuesAt.get(filing.position) ?? []
    const missing = missingFigures(filing)
    if (reported.length === 0 && missing === null) continue
    findings.push({
      id: `unreadable:${filing.position}`,
      type: 'unreadable',
      group: 'cant-fix',
      filings: copies.map(ref),
      financialYears: yearsOf([filing]),
      facts: {
        skipped: false,
        form: filing.form,
        filedText: filing.filed.filedText,
        problems: [
          ...reported.map(({ code, message }) => ({ code, message })),
          ...(missing === null ? [] : [{ code: missing, message: null }]),
        ],
      },
    })
  }
  return findings.sort((a, b) => (a.filings[0]?.position ?? 0) - (b.filings[0]?.position ?? 0))
}

function findConflictingIds(groups: readonly Group[]): Finding[] {
  const byId = new Map<string, Group[]>()
  for (const group of groups) addTo(byId, group.filing.id.trim(), group)
  return [...byId.values()]
    .filter((sharing) => sharing.length > 1)
    .map((sharing) => {
      const all = sharing.flatMap((group) => group.copies).sort((a, b) => a.position - b.position)
      return {
        id: `conflicting-id:${all[0]?.position}`,
        type: 'conflicting-id',
        group: 'cant-fix',
        filings: all.map(ref),
        financialYears: yearsOf(all),
        facts: { versions: sharing.map(({ filing }) => ({ ...datedRef(filing), form: filing.form })) },
      }
    })
}

// Worth knowing

function findOutOfOrder(inFileOrder: readonly Filing[]): Finding[] {
  const dated = inFileOrder.filter((filing) => filing.filed.iso !== null)
  const inOrder = longestInOrder(dated.map((filing) => filing.filed.iso ?? ''))
  const involved = dated.filter((_, index) => !inOrder.has(index))
  if (involved.length === 0) return []
  return [
    {
      id: 'out-of-order',
      type: 'out-of-order',
      group: 'worth-knowing',
      filings: involved.map(ref),
      financialYears: yearsOf(involved),
      facts: { records: involved.map(datedRef) },
    },
  ]
}

/** The places of the most dates that are already in order. The rest are the fewest that explain a wrong order. */
function longestInOrder(dates: readonly string[]): Set<number> {
  // ends[n] is the place of the earliest date that can end a run of n + 1 dates.
  const ends: number[] = []
  const previous: (number | undefined)[] = []
  dates.forEach((date, index) => {
    let [low, high] = [0, ends.length]
    while (low < high) {
      const middle = (low + high) >> 1
      if ((dates[ends[middle] ?? 0] ?? '') <= date) low = middle + 1
      else high = middle
    }
    previous[index] = ends[low - 1]
    ends[low] = index
  })
  const places = new Set<number>()
  for (let index = ends.at(-1); index !== undefined; index = previous[index]) places.add(index)
  return places
}

function findLate(
  form: YearlyKind,
  filingsByYear: ReadonlyMap<number, Filing[]>,
  range: YearRange | null,
  skipped: readonly SkippedRecord[],
): Finding[] {
  const unsure = new Set(skippedYears(skipped, form))
  const findings: Finding[] = []
  for (const [year, versions] of inYearOrder(filingsByYear)) {
    if (year === range?.first) continue
    // Only the first filing for a year can be late. If its date is unknown, we can't tell.
    const first = versions[0]
    if (!first || unsure.has(year) || versions.some((f) => f.filed.iso === null) || isMarkedRevised(first)) continue
    const filed = first.filed.iso
    const usual = usualDate(form, year)
    if (filed === null || filed <= usual) continue
    const extended = form === 'accounts' && year === AGM_EXTENSION.startYear
    findings.push({
      id: `late:${first.position}`,
      type: 'late',
      group: 'worth-knowing',
      filings: [ref(first)],
      financialYears: [label(year)],
      facts: {
        form,
        filed,
        usualDate: usual,
        days: daysBetween(usual, filed),
        agmExtendedByMonths: extended ? AGM_EXTENSION.months : null,
      },
    })
  }
  return findings
}

function findShortFirstYear(distinct: readonly Filing[], range: YearRange | null): Finding[] {
  if (!range) return []
  const yearStart = `${fourDigits(range.first)}-04-01`
  const yearEnd = `${fourDigits(range.first + 1)}-03-31`
  const incorporation = distinct
    .filter((f) => f.kind === 'incorporation' && f.filed.iso !== null)
    .sort((a, b) => compareText(a.filed.iso ?? '', b.filed.iso ?? ''))[0]
  const incorporated = incorporation?.filed.iso
  if (!incorporation || !incorporated || incorporated <= yearStart || incorporated > yearEnd) return []
  return [
    {
      id: 'short-first-year',
      type: 'short-first-year',
      group: 'worth-knowing',
      filings: [ref(incorporation)],
      financialYears: [label(range.first)],
      facts: { incorporated, yearStart, yearEnd, days: daysBetween(incorporated, yearEnd) + 1 },
    },
  ]
}

function findUnknownForms(inFileOrder: readonly Filing[]): Finding[] {
  const involved = inFileOrder.filter((f) => f.kind === 'unknown')
  if (involved.length === 0) return []
  const byName = new Map<string, Filing[]>()
  for (const filing of involved) addTo(byName, filing.form.trim().toLowerCase(), filing)
  return [
    {
      id: 'unknown-form',
      type: 'unknown-form',
      group: 'worth-knowing',
      filings: involved.map(ref),
      financialYears: yearsOf(involved),
      facts: {
        forms: [...byName.values()].map((same) => ({ form: same[0]?.form.trim() ?? '', filings: same.map(ref) })),
      },
    },
  ]
}

// Grouping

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
function contentKey(f: Filing): string {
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
    const isLast = (filing: Filing) => isOnlyRevised(filing, versions.filter((f) => f.filed.iso === filing.filed.iso))
    const last = new Set(versions.filter(isLast))
    versions.sort(
      (a, b) =>
        compareText(a.filed.iso ?? '~', b.filed.iso ?? '~') || Number(last.has(a)) - Number(last.has(b)) || a.position - b.position,
    )
  }
  return years
}

/** The last dated version, or the last one listed if none has a date. */
export function latestVersion(versions: readonly Filing[]): Filing | undefined {
  return versions.filter((f) => f.filed.iso !== null).at(-1) ?? versions.at(-1)
}

/** True for one marked "Revised" when no other filing with the same date is. */
function isOnlyRevised(filing: { note: string | null }, sameDate: readonly { note: string | null }[]): boolean {
  return isMarkedRevised(filing) && sameDate.length > 1 && sameDate.filter(isMarkedRevised).length === 1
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
  if (tied.some((version) => isOnlyRevised(version, tied))) return 'by-note'
  return versions[0]?.date === latest ? 'all-unclear' : 'latest-unclear'
}

interface Loan {
  filing: Filing
  date: string
  lender: string
  rupees: number
}

/** Dated loan records, earliest first, for each lender and amount. */
function loansByKey(filings: readonly Filing[], kind: FormKind): Map<string, Loan[]> {
  const loans = new Map<string, Loan[]>()
  for (const filing of filings) {
    const { lender } = filing
    const date = filing.filed.iso
    const rupees = filing.amount?.rupees ?? null
    if (filing.kind !== kind || lender === null || date === null || rupees === null) continue
    addTo(loans, JSON.stringify([lender.trim().toLowerCase(), rupees]), { filing, date, lender, rupees })
  }
  for (const list of loans.values()) list.sort((a, b) => compareText(a.date, b.date))
  return loans
}

function addTo<K, V>(map: Map<K, V[]>, key: K, value: V): void {
  const list = map.get(key)
  if (list) list.push(value)
  else map.set(key, [value])
}

// Years and dates

interface YearRange {
  first: number
  last: number
}

function yearRange(years: ReadonlySet<number>): YearRange | null {
  const sorted = [...years].sort((a, b) => a - b)
  const first = sorted[0]
  const last = sorted.at(-1)
  return first === undefined || last === undefined ? null : { first, last }
}

function yearsWithout(range: YearRange | null, found: ReadonlySet<number>): number[] {
  const missing: number[] = []
  if (range) for (let year = range.first; year <= range.last; year++) if (!found.has(year)) missing.push(year)
  return missing
}

function skippedKind(record: SkippedRecord): FormKind | null {
  return record.form === null ? null : readFormKind(record.form)
}

function skippedYear(record: SkippedRecord): number | null {
  return record.financialYear === null ? null : readFinancialYear(record.financialYear)
}

function skippedYears(skipped: readonly SkippedRecord[], kind: YearlyKind): number[] {
  return skipped
    .filter((record) => skippedKind(record) === kind)
    .map(skippedYear)
    .filter((year) => year !== null)
}

function startYear(filing: Filing): number | null {
  return filing.financialYear?.startYear ?? null
}

/** The financial years of these records, each once, in order. */
function yearsOf(filings: readonly Filing[]): string[] {
  const years = new Set(filings.map(startYear).filter((year) => year !== null))
  return [...years].sort((a, b) => a - b).map(label)
}

function inYearOrder<T>(years: ReadonlyMap<number, T>): [number, T][] {
  return [...years].sort(([a], [b]) => a - b)
}

/** 2018 becomes 2018-19. */
export function label(year: number): string {
  return `${fourDigits(year)}-${String((year + 1) % 100).padStart(2, '0')}`
}

function fourDigits(year: number): string {
  return String(year).padStart(4, '0')
}

function usualDate(form: YearlyKind, year: number): string {
  return `${fourDigits(year + 1)}-${USUAL_DATE[form]}`
}

function daysBetween(from: string, to: string): number {
  return dayNumber(to) - dayNumber(from)
}

/** Counts days from a fixed point, in UTC so clock changes don't matter. */
function dayNumber(iso: string): number {
  const [year = 0, month = 1, day = 1] = iso.split('-').map(Number)
  return new Date(0).setUTCFullYear(year, month - 1, day) / 86_400_000
}

// Small helpers

function unitOf(filing: Filing): Unit | null {
  const text = (filing.revenue ?? filing.profit)?.filedUnit ?? null
  return text === null ? null : readUnit(text)
}

function missingFigures(filing: Filing): MissingFigures | null {
  if (filing.kind !== 'accounts') return null
  if (filing.revenue === null) return filing.profit === null ? 'no-figures' : 'missing-revenue'
  return filing.profit === null ? 'missing-profit' : null
}

function isMarkedRevised({ note }: { note: string | null }): boolean {
  return note?.trim().toLowerCase() === 'revised'
}

function ref(record: FilingRef): FilingRef {
  return { position: record.position, id: record.id }
}

function datedRef(filing: Filing): DatedRef {
  return { ...ref(filing), date: filing.filed.iso }
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}
