// Applies judgement calls that readers can undo, and returns the data the page shows.
// Pure: the same input always gives the same result, and the input is never changed.
import { byYear, groupCopies, label, latestVersion, versionOrder } from './detect'
import { RUPEES_PER_UNIT, readFinancialYear, readUnit, toWholeRupees } from './normalise'
import { readFormKind } from './parse'
import type {
  AccountsVersion,
  DecidedData,
  Directors,
  Figure,
  Filing,
  FilingRef,
  Finding,
  Mark,
  Money,
  NoChangeReason,
  RevenueChange,
  StoryEvent,
  Switch,
  SwitchChoices,
  SwitchType,
  UnplacedEvent,
  Unit,
  YearEntry,
} from './types'

const MAX_SWITCHES = 3

type FindingOf<T extends Finding['type']> = Extract<Finding, { type: T }>
type Judgement = FindingOf<SwitchType>

/** What to do with the unit of one filing, by position. */
type UnitReadings = ReadonlyMap<number, { unit: Unit } | 'looks-wrong' | 'unchecked'>

export function decide(
  filings: readonly Filing[],
  findings: readonly Finding[],
  choices: SwitchChoices = {},
): DecidedData {
  const distinct = groupCopies([...filings].sort((a, b) => a.position - b.position)).map((group) => group.filing)
  const accounts = byYear(distinct, 'accounts')

  const { switches, noSwitch } = chooseSwitches(findings, accounts, choices)
  const off = new Set(switches.filter((s) => !s.on).map((s) => s.id))

  const years = buildYears(distinct, findings, accounts, off)
  const { events, unplacedEvents } = placeEvents(distinct, findings, years, off)
  const latest = years.filter((year) => year.status === 'filed').at(-1)

  return {
    switches,
    noSwitch,
    years,
    events,
    unplacedEvents,
    totals: {
      latest: latest ? { year: latest.year, revenue: latest.revenue, profit: latest.profit } : null,
      lossYears: years.filter((year) => year.isLoss).map((year) => year.year),
      directors: listDirectors(distinct),
    },
  }
}

// Switches

function chooseSwitches(
  findings: readonly Finding[],
  accounts: ReadonlyMap<number, Filing[]>,
  choices: SwitchChoices,
): { switches: Switch[]; noSwitch: string[] } {
  // Sizes are measured with everything else on, so flipping one switch never changes which are offered.
  const readings = unitReadings(findings, new Set())
  const ranked = findings
    .filter(isJudgement)
    .map((finding) => ({ finding, largestChange: largestChange(finding, accounts, readings) }))
    .sort((a, b) => b.largestChange - a.largestChange)
  return {
    switches: ranked.slice(0, MAX_SWITCHES).map(({ finding: { id, type }, largestChange }) => ({
      id,
      type,
      on: !(Object.hasOwn(choices, id) && choices[id] === false),
      largestChange,
    })),
    noSwitch: ranked.slice(MAX_SWITCHES).map(({ finding }) => finding.id),
  }
}

function isJudgement(finding: Finding): finding is Judgement {
  return (
    finding.group === 'our-reading' &&
    (finding.type === 'suspicious-unit' || finding.type === 'revised-accounts' || finding.type === 'loan-order')
  )
}

function largestChange(
  finding: Judgement,
  accounts: ReadonlyMap<number, Filing[]>,
  readings: UnitReadings,
): number {
  if (finding.type === 'loan-order') return 0
  const versions = accounts.get(readFinancialYear(finding.financialYears[0] ?? '') ?? NaN) ?? []
  if (finding.type === 'revised-accounts') {
    return biggestGap(pickVersion(versions, true), pickVersion(versions, false), readings, readings)
  }
  const filing = versions.find((f) => f.position === finding.filings[0]?.position)
  return biggestGap(filing, filing, readings, new Map())
}

/** The larger of the gaps in revenue and profit. A figure that disappears counts in full. */
function biggestGap(
  on: Filing | undefined,
  off: Filing | undefined,
  onReadings: UnitReadings,
  offReadings: UnitReadings,
): number {
  if (!on || !off) return 0
  const a = readVersion(on, onReadings, null)
  const b = readVersion(off, offReadings, null)
  const gap = (x: Figure | null, y: Figure | null) => Math.abs((x?.rupees ?? 0) - (y?.rupees ?? 0))
  return Math.max(gap(a.revenue, b.revenue), gap(a.profit, b.profit))
}

function unitReadings(findings: readonly Finding[], off: ReadonlySet<string>): UnitReadings {
  const readings = new Map<number, { unit: Unit } | 'looks-wrong' | 'unchecked'>()
  for (const finding of findings) {
    if (finding.type === 'unchecked-unit') for (const { position } of finding.filings) readings.set(position, 'unchecked')
    const position = finding.filings[0]?.position
    if (finding.type !== 'suspicious-unit' || position === undefined) continue
    const unit = finding.facts.suggestedUnit
    readings.set(position, unit === null || off.has(finding.id) ? 'looks-wrong' : { unit })
  }
  return readings
}

/** Versions come earliest first, with undated ones last. */
function pickVersion(versions: readonly Filing[], useLatest: boolean): Filing | undefined {
  return useLatest ? latestVersion(versions) : versions[0]
}

// Years

function buildYears(
  distinct: readonly Filing[],
  findings: readonly Finding[],
  accounts: ReadonlyMap<number, Filing[]>,
  off: ReadonlySet<string>,
): YearEntry[] {
  const returns = byYear(distinct, 'annual-return')
  const readings = unitReadings(findings, off)
  const skippedYears = skippedAccountsYears(findings)
  const shortYear = findings.find((f) => f.type === 'short-first-year')?.financialYears[0]
  const useFirstVersion = new Set(
    findings.filter((f) => f.type === 'revised-accounts' && off.has(f.id)).flatMap((f) => f.financialYears),
  )

  const known = [...accounts.keys(), ...skippedYears].sort((a, b) => a - b)
  const first = known[0]
  const last = known.at(-1)
  const years: YearEntry[] = []
  if (first === undefined || last === undefined) return years

  for (let start = first; start <= last; start++) {
    const year = label(start)
    const versions = accounts.get(start) ?? []
    const latest = latestVersion(versions)
    const order = versionOrder(versions.map((f) => ({ date: f.filed.iso, note: f.note })))
    const versionMark = (filing: Filing): Mark | null => {
      if (versions.length < 2) return null
      if (order === 'by-date' || order === 'by-note' || filing.filed.iso !== latest?.filed.iso) return filing === latest ? 'revised' : 'replaced-later'
      return filing === latest ? 'listed-last' : 'listed-earlier'
    }
    const used = pickVersion(versions, !useFirstVersion.has(year))
    const { revenue, profit } = used ? readVersion(used, readings, versionMark(used)) : { revenue: null, profit: null }
    const wasFiled = used !== undefined || skippedYears.has(start)
    years.push({
      year,
      status: revenue || profit ? 'filed' : wasFiled ? 'unreadable' : 'not-filed',
      revenue,
      profit,
      revenueChange: compareRevenue(revenue, years.at(-1), shortYear),
      isLoss: profit ? profit.rupees < 0 : null,
      unusedVersions: versions.filter((f) => f !== used).map((f) => readVersion(f, readings, versionMark(f))),
      shareholders: readShareholders(latestVersion(returns.get(start) ?? [])),
    })
  }
  return years
}

/** Years whose Accounts record was too damaged to keep. */
function skippedAccountsYears(findings: readonly Finding[]): Set<number> {
  const years = new Set<number>()
  for (const finding of findings) {
    if (finding.type !== 'unreadable' || !finding.facts.skipped) continue
    if (finding.facts.form === null || readFormKind(finding.facts.form) !== 'accounts') continue
    const year = readFinancialYear(finding.financialYears[0] ?? '')
    if (year !== null) years.add(year)
  }
  return years
}

function readVersion(filing: Filing, readings: UnitReadings, versionMark: Mark | null): AccountsVersion {
  const reading = readings.get(filing.position)
  const marks: Mark[] = []
  if (reading) marks.push(typeof reading === 'string' ? reading : 'our-reading')
  if (versionMark) marks.push(versionMark)

  const figure = (money: Money | null): Figure | null => {
    if (!money) return null
    const filedUnit = money.filedUnit === null ? null : readUnit(money.filedUnit)
    const unit = typeof reading === 'object' ? reading.unit : filedUnit
    if (unit === null) return null
    const rupees = unit === filedUnit ? money.rupees : toWholeRupees(money.filedValue, RUPEES_PER_UNIT[unit])
    if (rupees === null || !Number.isSafeInteger(rupees)) return null
    return {
      ...ref(filing),
      rupees,
      unit,
      filedValue: money.filedValue,
      filedUnit: money.filedUnit,
      filed: filing.filed,
      marks: [...marks],
    }
  }
  return {
    ...ref(filing),
    filed: filing.filed,
    note: filing.note,
    revenue: figure(filing.revenue),
    profit: figure(filing.profit),
  }
}

function compareRevenue(
  revenue: Figure | null,
  previous: YearEntry | undefined,
  shortYear: string | undefined,
): RevenueChange {
  const because = (reason: NoChangeReason): RevenueChange => ({ percent: null, reason, marks: [] })
  if (!revenue) return because('no-figures')
  if (!previous) return because('first-year')
  if (previous.status === 'not-filed') return because('previous-year-missing')
  if (!previous.revenue) return because('previous-year-unreadable')
  if (previous.year === shortYear) return because('previous-year-short')
  if (previous.revenue.rupees <= 0) return because('previous-revenue-not-positive')
  const percent = ((revenue.rupees - previous.revenue.rupees) / previous.revenue.rupees) * 100
  return {
    percent: oneDecimal(percent),
    reason: null,
    marks: [...new Set([...revenue.marks, ...previous.revenue.marks])],
  }
}

function oneDecimal(value: number): number {
  const size = Math.round(Math.abs(value) * 10) / 10
  return value < 0 && size > 0 ? -size : size
}

function readShareholders(filing: Filing | undefined): YearEntry['shareholders'] {
  if (!filing || filing.shareholders === null) return null
  return { ...ref(filing), count: filing.shareholders, filed: filing.filed }
}

// Events

function placeEvents(
  distinct: readonly Filing[],
  findings: readonly Finding[],
  years: readonly YearEntry[],
  off: ReadonlySet<string>,
): { events: StoryEvent[]; unplacedEvents: UnplacedEvent[] } {
  const accountsYears = new Set(years.map((year) => year.year))
  const unclear = new Set(
    findings.flatMap((f) => (f.type === 'loan-order' && !off.has(f.id) ? [f.facts.repaid.position] : [])),
  )
  const events: StoryEvent[] = []
  const unplacedEvents: UnplacedEvent[] = []
  for (const filing of byDate(distinct)) {
    if (filing.kind === 'accounts' || filing.kind === 'annual-return') continue
    const { iso } = filing.filed
    if (iso === null) {
      unplacedEvents.push({ filing, reason: 'undated' })
    } else if (unclear.has(filing.position)) {
      unplacedEvents.push({ filing, reason: 'date-unclear' })
    } else {
      const year = label(financialYearOf(iso))
      events.push({ filing, year, outsideAccountsYears: !accountsYears.has(year) })
    }
  }
  return { events, unplacedEvents }
}

/** Financial years start on 1 April. */
export function financialYearOf(iso: string): number {
  const [year = 0, month = 1] = iso.split('-').map(Number)
  return month >= 4 ? year : year - 1
}

/** Earliest first, undated last, and file order for the same day. */
function byDate(filings: readonly Filing[]): Filing[] {
  const key = (filing: Filing) => filing.filed.iso ?? '~'
  return [...filings].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : a.position - b.position))
}

// Directors

function listDirectors(distinct: readonly Filing[]): Directors {
  const names = new Map<string, string>()
  const undated: FilingRef[] = []
  let lastFiling: Directors['lastFiling'] = null
  let mayBeIncomplete = true

  for (const filing of byDate(distinct)) {
    const people = filing.kind === 'incorporation' ? (filing.directors ?? []) : filing.name === null ? [] : [filing.name]
    const isDirectorFiling =
      filing.kind === 'incorporation' || filing.kind === 'director-joined' || filing.kind === 'director-left'
    if (!isDirectorFiling || people.length === 0) continue
    if (filing.filed.iso === null) {
      undated.push(ref(filing))
      continue
    }
    if (filing.kind === 'incorporation') mayBeIncomplete = false
    for (const person of people) {
      const name = person.trim().replace(/\s+/g, ' ')
      if (filing.kind === 'director-left') names.delete(name.toLowerCase())
      else if (name !== '') names.set(name.toLowerCase(), name)
    }
    lastFiling = { ...ref(filing), date: filing.filed.iso }
  }
  return { names: [...names.values()], lastFiling, mayBeIncomplete, undated }
}

function ref(record: FilingRef): FilingRef {
  return { position: record.position, id: record.id }
}
