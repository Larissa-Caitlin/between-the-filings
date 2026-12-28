// Turns the decided data into plain-English text, using templates only.
// It says what was filed. It never gives a cause.
import { formatCount, formatDate, formatMoney, formatPercent } from '../format'
import { financialYearOf } from './decide'
import { label, versionOrder } from './detect'
import { quote, readUnit } from './normalise'
import { readFormKind } from './parse'
import type {
  ChartNote,
  DatedRef,
  DecidedData,
  Figure,
  Filing,
  FilingRef,
  Finding,
  FindingStory,
  FindingType,
  KeyNumber,
  LoadedFile,
  Mark,
  Question,
  Story,
  StoryText,
  Unit,
  StoryEvent,
  UnplacedEvent,
  YearEntry,
  YearRevenue,
  YearStory,
} from './types'

export const UNIT_NAMES: Record<Unit, string> = { rupees: 'rupees', lakhs: 'lakh', crores: 'crore' }
/** A profit of zero is neither a profit nor a loss. */
export const BREAK_EVEN = 'Break-even'
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']

/** A change of up to this many percent reads as "about the same". */
const ABOUT_THE_SAME = 5
/** ₹1 crore, ₹10 crore and ₹100 crore, in rupees. */
const REVENUE_MILESTONES = [1_00_00_000, 10_00_00_000, 100_00_00_000]
const MAX_LISTED = 6
/** A shortened name with fewer letters than this isn't recognisable, so the full name stays. */
const FEWEST_LETTERS = 3
/** A closed year row lists this many events, then says how many more there are. */
const MAX_BRIEF_EVENTS = 2
const MAX_CANT_TELL = 5
const MAX_QUESTIONS = 6
/** So that one kind of problem can't fill the whole list. */
const MAX_QUESTIONS_PER_TYPE = 2

type FindingOf<T extends FindingType> = Extract<Finding, { type: T }>

/** Lookups used by several parts of the story. */
interface Context {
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

export function narrate(file: LoadedFile, data: DecidedData): Story {
  const context = buildContext(file, data)
  return {
    headline: writeHeadline(context),
    headlineLink: linkHeadline(context),
    keyNumbers: writeKeyNumbers(context),
    years: data.years.map((year, index) => writeYear(year, index, context)),
    directors: writeDirectors(context, file.filings),
    unplacedEvents: [
      ...data.events.filter((event) => event.outsideAccountsYears).map(writeOutside),
      ...data.unplacedEvents.map((event) => writeUnplaced(event, context)),
    ],
    findings: file.findings.map((finding) => writeFinding(finding, context)),
    chartNote: writeChartNote(context),
    cantTell: writeCantTell(context),
    questions: writeQuestions(context),
  }
}

function buildContext(file: LoadedFile, data: DecidedData): Context {
  const accountsRefs = new Map<string, FilingRef[]>()
  for (const filing of file.filings) {
    const start = filing.financialYear?.startYear ?? null
    if (filing.kind !== 'accounts' || start === null) continue
    const refs = accountsRefs.get(label(start))
    if (refs) refs.push(ref(filing))
    else accountsRefs.set(label(start), [ref(filing)])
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
    company: file.company?.trim().replace(/\s+/g, ' ') || 'This company',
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

// Headline

function writeHeadline(context: Context): StoryText {
  const { data } = context
  const name = shortName(context.company)
  const withRevenue = data.years.flatMap(({ year, revenue, profit }) => (revenue ? [{ year, revenue, profit }] : []))
  // A year whose unit we can't check never decides whether revenue grew or fell.
  const unchecked = new Set(findingsOf(context, 'unchecked-unit').flatMap((f) => f.financialYears))
  const usable = withRevenue.filter(({ year }) => !unchecked.has(year))
  const first = usable[0]
  const last = usable.at(-1)

  if (data.years.length === 0) return say(`We found no accounts for ${midSentence(name)} in this file.`)
  const parts: StoryText[] = []
  if (withRevenue.length > 1 && usable.length < 2) {
    parts.push(
      say(
        `This file has revenue for ${midSentence(name)} in ${inWords(withRevenue.length)} years, but we can't say whether it grew or fell.`,
        withRevenue.map(({ revenue }) => revenue),
      ),
    )
  } else if (!first || !last) {
    parts.push(say(`We couldn't find a usable revenue figure in the accounts of ${midSentence(name)}.`, allAccounts(context)))
  } else if (first === last) {
    const profit = first.profit ? ` and ${profitPhrase(first.profit)}` : ''
    parts.push(
      say(
        data.years.length === 1
          ? `This file has one year of accounts for ${midSentence(name)}, ${first.year}, with revenue of ${money(first.revenue)}${profit}.`
          : `Only one year of accounts for ${midSentence(name)} gives revenue: ${money(first.revenue)} in ${first.year}.`,
        [first.revenue, first.profit],
      ),
    )
  } else {
    const [from, to] = [money(first.revenue), money(last.revenue)]
    const trend = compareSize(first.revenue.rupees, last.revenue.rupees)
    const change =
      trend === 'same'
        ? `${name}'s revenue stayed about the same, at ${from} in ${first.year} and ${to} in ${last.year}`
        : trend === 'up'
          ? `${name} grew from ${from} in revenue in ${first.year} to ${to} in ${last.year}`
          : `${name}'s revenue fell from ${from} in ${first.year} to ${to} in ${last.year}`
    const lossFigures = data.years.filter((year) => year.isLoss).map((year) => year.profit)
    parts.push(say(`${change}${lossClause(data)}.`, [first.revenue, last.revenue, ...lossFigures]))
  }

  const problems = headlineProblems(context)
  if (problems) parts.push(problems)
  return join(parts)
}

function lossClause({ years, totals }: DecidedData): string {
  const losses = totals.lossYears.length
  if (losses === 1) return ', with a loss in one year'
  if (losses > 1) return `, with losses in ${inWords(losses)} years`
  return years.some((year) => year.profit) ? ', with no losses in the accounts we found' : ''
}

function headlineProblems(context: Context): StoryText | null {
  const { years } = context.data
  const missing = years.filter((year) => year.status === 'not-filed')
  const unreadable = years.filter((year) => year.status === 'unreadable')
  const corrected = yearsMarked(years, 'our-reading')
  const doubtful = yearsMarked(years, 'looks-wrong')

  const parts: string[] = []
  const accountsOf = (count: number, one: string, many: string) =>
    count === 1 ? `one year's accounts ${one}` : `accounts for ${inWords(count)} years ${many}`
  if (missing.length > 0) parts.push(accountsOf(missing.length, "aren't in this file", "aren't in this file"))
  if (unreadable.length > 0) parts.push(accountsOf(unreadable.length, "can't be read", "can't be read"))
  if (corrected.length > 0) {
    const count = corrected.length
    const others = count === 1 ? 'another' : `${inWords(count)} others`
    const alone = count === 1 ? "one year's accounts" : `accounts for ${inWords(count)} years`
    parts.push(`we corrected the unit on ${parts.length > 0 ? others : alone}`)
  }
  if (doubtful.length > 0) {
    parts.push(
      doubtful.length <= 2
        ? `the ${listOf(doubtful.map((year) => year.year))} figures look wrong`
        : `the figures for ${inWords(doubtful.length)} years look wrong`,
    )
  }
  const unchecked = findingsOf(context, 'unchecked-unit')
  if (unchecked.length > 0) parts.push(`we can't check the ${listOf(unchecked.flatMap((f) => f.financialYears))} figures`)
  if (parts.length === 0) return null
  const sources = [
    ...unchecked.flatMap((f) => f.filings),
    ...missing.flatMap((year) => context.nearestAccounts.get(year.year) ?? []),
    ...unreadable.flatMap((year) => refsForYear(year.year, context)),
    ...[...corrected, ...doubtful].flatMap((year) => [year.revenue, year.profit]),
  ]
  return say(`${capitalise(clauses(parts))}.`, sources)
}

function linkHeadline({ data, findings }: Context): Story['headlineLink'] {
  const finding = findings.find((f) => f.type === 'suspicious-unit') ?? findings.find((f) => f.type === 'unchecked-unit')
  if (!finding) return null
  const year = finding.financialYears[0] ?? ''
  const entry = data.years.find((y) => y.year === year)
  const isCorrected = (entry?.revenue ?? entry?.profit)?.marks.includes('our-reading')
  const text =
    finding.type === 'unchecked-unit'
      ? `See why we can't check the ${listOf(finding.financialYears)} figures`
      : isCorrected
        ? `See why we corrected the ${year} unit`
        : `See why the ${year} figures look wrong`
  return { text, findingId: finding.id }
}

/** Drops "Private Limited", "Pvt Ltd" or "Limited" from the end of a name. */
function shortName(name: string): string {
  const short = name.replace(/[\s,]+(?:(?:private|pvt\.?|\(p\))\s+)?(?:limited|ltd\.?)$/i, '').trim()
  const letters = short.match(/\p{L}/gu)?.length ?? 0
  return letters < FEWEST_LETTERS ? name : short
}

/** "This company" needs a small letter inside a sentence. A real name keeps its own. */
function midSentence(name: string): string {
  return name === 'This company' ? 'this company' : name
}

// Key numbers

function writeKeyNumbers({ data }: Context): KeyNumber[] {
  const { latest, lossYears } = data.totals
  const profits = data.years.flatMap((year) => (year.profit ? [year.profit] : []))
  const losses = data.years.filter((year) => year.isLoss).map((year) => year.profit)
  const isLoss = latest?.profit ? latest.profit.rupees < 0 : false
  const missing = (figures: { revenue: Figure | null; profit: Figure | null } | null) =>
    figures ? say('Not given', [figures.revenue ?? figures.profit]) : say('No accounts')
  const isUnchecked = (latest?.revenue ?? latest?.profit)?.marks.includes('unchecked')
  const where = latest ? ` in ${latest.year}${isUnchecked ? ', unit not checked' : ''}` : ''
  return [
    {
      label: latest ? `Revenue${where}` : 'Latest revenue',
      ...(latest?.revenue ? say(money(latest.revenue), [latest.revenue]) : missing(latest)),
    },
    {
      label: latest ? `${isLoss ? 'Loss' : 'Profit'}${where}` : 'Latest profit',
      ...(latest?.profit ? say(latest.profit.rupees === 0 ? BREAK_EVEN : formatMoney(Math.abs(latest.profit.rupees)), [latest.profit]) : missing(latest)),
    },
    {
      label: lossYears.length === 1 ? 'Year with a loss' : 'Years with a loss',
      ...(profits.length === 0
        ? missing(latest)
        : say(String(lossYears.length), lossYears.length > 0 ? losses : profits)),
    },
  ]
}

// Years

function writeYear(entry: YearEntry, index: number, context: Context): YearStory {
  const sentences: StoryText[] = []
  if (entry.status === 'not-filed') {
    sentences.push(say('No accounts were found for this year.', context.nearestAccounts.get(entry.year)))
  } else if (entry.status === 'unreadable') {
    sentences.push(
      say("Accounts were filed for this year, but we can't read the figures.", refsForYear(entry.year, context)),
    )
  } else {
    sentences.push(writeFigures(entry))
    const change = writeChange(entry, context.data.years[index - 1], context)
    if (change) sentences.push(change)
  }
  const { shareholders } = entry
  const holders = shareholders ? counted(shareholders.count, 'shareholder') : null
  if (holders !== null) sentences.push(say(`The annual return for this year lists ${holders}.`, [shareholders]))
  const events = writeEvents(entry.year, context)
  if (events) sentences.push(events)
  return { year: entry.year, title: yearTitle(entry, index, context), events: writeBriefEvents(entry.year, context), shareholders: holders, sentences }
}

/** Says what stands out most about a year. The first rule that applies wins. */
function yearTitle(entry: YearEntry, index: number, { data }: Context): string {
  const { status, revenue, profit, isLoss } = entry
  if (status === 'not-filed') return 'No accounts found'
  if (status === 'unreadable') return "Accounts we can't read"
  const marks = (revenue ?? profit)?.marks ?? []
  if (marks.includes('looks-wrong')) return 'Figures that look wrong'
  if (marks.includes('unchecked')) return "Figures we can't check"

  const isProfit = profit !== null && profit.rupees > 0
  const earlier = data.years.slice(0, index)
  // A figure that looks wrong, or can't be checked, can't tell us what came first.
  const isDoubtful = (mark: Mark) => mark === 'looks-wrong' || mark === 'unchecked'
  const trusted = earlier.filter((year) => !(year.revenue ?? year.profit)?.marks.some(isDoubtful))
  const title = (): string => {
    if (index === 0) {
      const incorporated = data.events.some((e) => e.filing.kind === 'incorporation' && e.year === entry.year)
      if (!incorporated) return 'The first accounts in the file'
      return `The company's first year${isLoss ? ', with a loss' : isProfit ? ', with a profit' : ''}`
    }
    if (isLoss) {
      const trend = revenueTrend(entry, earlier.at(-1), false)
      return trend === null ? 'A loss' : `${trend}, with a loss`
    }
    if (isProfit && trusted.some((year) => year.isLoss) && !trusted.some((year) => (year.profit?.rupees ?? 0) > 0)) {
      return 'The first profit'
    }
    const gap = yearsMissingBefore(earlier)
    if (isProfit && gap > 0 && earlier.at(-1 - gap)?.isLoss) {
      return `Profit again, after ${gap === 1 ? 'a year' : `${inWords(gap)} years`} with no accounts`
    }
    const milestone = revenueMilestone(revenue, trusted)
    if (milestone !== null) return `Revenue passes ${formatMoney(milestone)}`
    return revenueTrend(entry, earlier.at(-1), true) ?? (revenue ? plainTitle(entry) : 'Accounts without revenue')
  }
  return `${title()}${marks.includes('our-reading') ? ' (our reading)' : ''}`
}

function yearsMissingBefore(earlier: readonly YearEntry[]): number {
  let count = 0
  while (earlier.at(-1 - count)?.status === 'not-filed') count++
  return count
}

/** The largest milestone that revenue is above for the first time. */
function revenueMilestone(revenue: Figure | null, earlier: readonly YearEntry[]): number | null {
  const before = earlier.flatMap((year) => (year.revenue ? [year.revenue.rupees] : []))
  if (!revenue || before.length === 0) return null
  const passed = REVENUE_MILESTONES.filter((size) => revenue.rupees > size && before.every((r) => r <= size))
  return passed.at(-1) ?? null
}

/** "Revenue rose 54.5%", or null when there is nothing to compare with. */
function revenueTrend(entry: YearEntry, previous: YearEntry | undefined, withSize: boolean): string | null {
  const { percent } = entry.revenueChange
  if (percent === null) return null
  const trend = percent === 0 ? 'Revenue stayed the same' : `Revenue ${percent > 0 ? 'rose' : 'fell'}${withSize ? ` ${percentSize(percent)}` : ''}`
  if (!withSize) return trend
  const before = previous?.revenue?.marks ?? []
  if (before.includes('looks-wrong')) return `${trend}, but the year before looks wrong`
  if (before.includes('unchecked')) return `${trend}, but we can't check the year before`
  const own = entry.revenue?.marks ?? []
  return before.includes('our-reading') && !own.includes('our-reading') ? `${trend} (our reading)` : trend
}

function plainTitle({ revenueChange }: YearEntry): string {
  if (revenueChange.reason === 'previous-year-missing') return 'Accounts after a gap'
  return revenueChange.reason === 'previous-year-short' ? 'Accounts after a short first year' : 'Accounts filed'
}

function writeFigures({ revenue, profit }: YearEntry): StoryText {
  const main = revenue ?? profit
  const figures =
    revenue && profit
      ? `revenue was ${money(revenue)} and ${profitWas(profit)}`
      : revenue
        ? `revenue was ${money(revenue)}, and we found no usable profit figure`
        : profit
          ? `${profitWas(profit)}, and we found no usable revenue figure`
          : ''
  const marks = main?.marks ?? []
  const start = marks.includes('revised')
    ? `In the latest version of the accounts, ${figures}`
    : marks.includes('replaced-later')
      ? `In the first version of the accounts, which was replaced later, ${figures}`
      : marks.includes('listed-last') || marks.includes('listed-earlier')
        ? `In the version of the accounts listed ${marks.includes('listed-last') ? 'last' : 'first'}, ${figures}`
        : capitalise(figures)
  const end = marks.includes('looks-wrong')
    ? ' as filed, but these figures look wrong'
    : marks.includes('unchecked')
      ? " as filed, but we can't check the unit"
      : main && marks.includes('our-reading')
      ? `, after we corrected the unit from ${filedUnitName(main)} to ${UNIT_NAMES[main.unit]}`
      : ''
  return say(`${start}${end}.`, [revenue, profit])
}

function writeChange(entry: YearEntry, previous: YearEntry | undefined, context: Context): StoryText | null {
  const { percent, reason, marks } = entry.revenueChange
  if (percent !== null) {
    const before = previous?.revenue
    const basis = before?.marks.includes('our-reading')
      ? entry.revenue?.marks.includes('our-reading')
        ? ''
        : `, using our corrected ${previous?.year} figure`
      : before?.marks.includes('looks-wrong')
        ? `, but the ${previous?.year} figure looks wrong`
        : before?.marks.includes('replaced-later')
          ? `, using a ${previous?.year} figure that was replaced later`
          : before?.marks.includes('unchecked')
            ? `, but we can't check the ${previous?.year} figure`
            : before?.marks.includes('listed-last') || before?.marks.includes('listed-earlier')
              ? `, using the ${previous?.year} version listed ${before.marks.includes('listed-last') ? 'last' : 'first'}`
              : entry.revenue?.marks.includes('unchecked')
                ? `, but we can't check the ${entry.year} figure`
                : ''
    const change =
      percent === 0
        ? 'Revenue was the same as the year before'
        : `Revenue ${percent > 0 ? 'rose' : 'fell'} ${percentSize(percent)} from the year before`
    const text = `${change}${ownBasis(entry, before)}${basis}.`
    return { ...say(text, [entry.revenue, before]), marks: [...marks] }
  }
  const own = [entry.revenue]
  const priorRefs = previous ? refsForYear(previous.year, context) : []
  switch (reason) {
    case 'first-year': {
      const short = context.findings.find((f) => f.type === 'short-first-year' && f.financialYears[0] === entry.year)
      return short
        ? say('This is the first year of accounts in the file, and it looks shorter than 12 months.', [...own, ...short.filings])
        : say('This is the first year of accounts in the file.', own)
    }
    case 'previous-year-missing':
      return say("It can't be compared with the year before, which has no accounts.", own)
    case 'previous-year-unreadable':
      return say("It can't be compared with the year before, which has no usable revenue figure.", [...own, ...priorRefs])
    case 'previous-year-short':
      return say("We don't compare it with the year before, which looks shorter than 12 months.", [...own, ...priorRefs])
    case 'previous-revenue-not-positive':
      return say("It can't be compared as a percentage, as the year before had no revenue above zero.", [...own, ...priorRefs])
    default:
      return null
  }
}

/** Says when this year's own figure is corrected or doubtful. */
function ownBasis({ revenue }: YearEntry, before: Figure | null | undefined): string {
  if (revenue?.marks.includes('our-reading')) {
    return before?.marks.includes('our-reading') ? ', using our corrected figures for both years' : ', using our corrected figure'
  }
  return revenue?.marks.includes('looks-wrong') ? ", but this year's figure looks wrong" : ''
}

function writeEvents(year: string, { data }: Context): StoryText | null {
  const filings = data.events.filter((event) => event.year === year).map((event) => event.filing)
  if (filings.length === 0) return null
  const listed = filings.slice(0, MAX_LISTED).map((f) => `${describe(f)} (filing dated ${dateOf(f.filed.iso)})`)
  const more = filings.length - listed.length
  if (more > 0) listed.push(`and ${formatCount(more)} more`)
  return say(`Also filed this year: ${listed.join('; ')}.`, filings)
}

/** The same events in a few words. The full sentence has the names, dates and lenders. */
function writeBriefEvents(year: string, { data }: Context): StoryText[] {
  const groups: Filing[][] = []
  for (const { filing } of data.events.filter((event) => event.year === year)) {
    // Director changes are joined only when the filings have the same date.
    const sameDay = isDirectorChange(filing)
      ? groups.find(([first]) => first && isDirectorChange(first) && first.filed.iso === filing.filed.iso)
      : undefined
    if (sameDay) sameDay.push(filing)
    else groups.push([filing])
  }
  const texts = groups.slice(0, MAX_BRIEF_EVENTS).map((group) => say(capitalise(describeBriefly(group)), group))
  const rest = groups.slice(MAX_BRIEF_EVENTS).flat()
  if (rest.length > 0) texts.push(say(`and ${formatCount(rest.length)} more`, rest))
  return texts
}

function isDirectorChange({ kind }: Filing): boolean {
  return kind === 'director-joined' || kind === 'director-left'
}

function describeBriefly(group: readonly Filing[]): string {
  const [first] = group
  if (!first) return ''
  if (group.length > 1) {
    const change = (kind: Filing['kind'], verb: string) => {
      const people = group.filter((filing) => filing.kind === kind)
      if (people.length === 0) return []
      const names = people.map((filing) => filing.name ?? 'someone not named')
      return [`${names.length > 2 ? `${formatCount(names.length)} people` : listOf(names)} ${verb}`]
    }
    return `${[...change('director-left', 'left'), ...change('director-joined', 'joined')].join(' and ')} as directors`
  }
  const amount = first.amount?.rupees != null ? ` of ${formatMoney(first.amount.rupees)}` : ''
  switch (first.kind) {
    case 'incorporation':
      return 'company incorporated'
    case 'loan-registered':
      return `loan${amount} registered`
    case 'loan-repaid':
      return `loan${amount} repaid`
    case 'unknown':
      return "a form we don't recognise"
    default:
      return describe(first)
  }
}

/** What an event filing says, as a short phrase. */
function describe(filing: Filing): string {
  const amount = filing.amount?.rupees != null ? ` of ${formatMoney(filing.amount.rupees)}` : ''
  switch (filing.kind) {
    case 'incorporation': {
      const capital = filing.capital?.rupees != null ? ` with ${formatMoney(filing.capital.rupees)} in capital` : ''
      const names = filing.directors ?? []
      const directors = names.length === 0 ? '' : `, naming ${listOf(names)} as ${names.length === 1 ? 'director' : 'directors'}`
      return `company incorporated${capital}${directors}`
    }
    case 'share-allotment': {
      const shares = filing.shares === null ? 'shares' : counted(filing.shares, 'share')
      const raised = filing.raised?.rupees != null ? `, raising ${formatMoney(filing.raised.rupees)}` : ''
      return `${shares} allotted${raised}`
    }
    case 'loan-registered':
      return `loan${amount} registered${filing.lender ? ` with ${filing.lender}` : ''}`
    case 'loan-repaid':
      return `loan${amount} repaid${filing.lender ? ` to ${filing.lender}` : ''}`
    case 'director-joined':
      return `${filing.name ?? 'someone not named'} joined as a director`
    case 'director-left':
      return `${filing.name ?? 'someone not named'} left as a director`
    default:
      return `a form we don't recognise, called ${quote(filing.form.trim())}`
  }
}

/** Who the dated director filings leave on record. */
function writeDirectors({ data }: Context, filings: readonly Filing[]): StoryText | null {
  const { names, lastFiling, mayBeIncomplete, undated } = data.totals.directors
  if (!lastFiling) return null
  const kinds: Filing['kind'][] = ['incorporation', 'director-joined', 'director-left']
  const used = filings.filter((f) => kinds.includes(f.kind) && f.filed.iso !== null)
  const people = names.length === 0 ? 'No directors we can name' : shorten(names)
  const notes = [
    mayBeIncomplete ? ' There may be others, as no dated incorporation filing names the first directors.' : '',
    undated.length > 0 ? ` This leaves out ${countedWord(undated.length, 'director filing')} with no readable date.` : '',
  ]
  return say(`${people}, going by filings up to the one dated ${dateOf(lastFiling.date)}.${notes.join('')}`, [...used, ...undated])
}

/** An event dated before the first or after the last accounts year, so no year entry lists it. */
function writeOutside({ filing }: StoryEvent): StoryText {
  const what = capitalise(describe(filing))
  return say(`${what}. This filing is dated ${dateOf(filing.filed.iso)}, outside the years with accounts.`, [filing])
}

function writeUnplaced({ filing, reason }: UnplacedEvent, context: Context): StoryText {
  const what = capitalise(describe(filing))
  if (reason === 'undated') {
    const { filedText } = filing.filed
    const why =
      filedText === null || filedText.trim() === ''
        ? 'It has no filed date'
        : `Its filed date, ${quote(filedText)}, can't be read`
    return say(`${what}. ${why}, so we can't place it in a year.`, [filing])
  }
  const order = context.findings.find(
    (f): f is FindingOf<'loan-order'> => f.type === 'loan-order' && f.facts.repaid.position === filing.position,
  )
  const registered = order
    ? `, but a loan of the same amount from the same lender was registered in a later filing, dated ${dateOf(order.facts.registered.date)}. They may be the same loan`
    : ''
  return say(
    `${what}. This filing is dated ${dateOf(filing.filed.iso)}${registered}. The order is unclear, so we haven't put it in a year.`,
    [filing, order?.facts.registered],
  )
}

// Findings

function writeFinding(finding: Finding, context: Context): FindingStory {
  const { title, found, did, off } = findingText(finding, context)
  const offered = context.data.switches.find((s) => s.id === finding.id)
  const shownDid = offered && !offered.on && off ? off : did
  return {
    findingId: finding.id,
    group: finding.group,
    title,
    found,
    did: shownDid,
    switchText: offered && off ? { on: did, off } : null,
    sources: join([found, shownDid]).sources,
  }
}

interface FindingText {
  title: string
  found: StoryText
  did: StoryText
  /** What we did with the switch off, for findings that can have one. */
  off?: StoryText
}

function findingText(finding: Finding, context: Context): FindingText {
  const { filings, financialYears } = finding
  const year = financialYears[0] ?? ''
  const tell = (text: string) => say(text, filings)

  switch (finding.type) {
    case 'mixed-units': {
      const used = finding.facts.units.map(
        ({ unit, filings: records }) => `${countedWord(records.length, 'record')} in ${UNIT_NAMES[unit]}`,
      )
      return {
        title: 'Amounts filed in different units',
        found: tell(`The accounts don't all use the same unit. The file has ${listOf(used)}.`),
        did: tell('We converted every amount to rupees, so the years can be compared.'),
      }
    }
    case 'date-format': {
      const { dates } = finding.facts
      const example = dates[0]
      const text = example?.filedText.trim() ?? ''
      const one = dates.length === 1
      return {
        title: one ? 'A date written differently' : 'Dates written differently',
        found: tell(
          one
            ? `${example?.id} gives its filed date as ${text}, with the day first. We write every date year first before sorting.`
            : `${capitalise(inWords(dates.length))} records give the filed date with the day first, such as ${text}. We write every date year first before sorting.`,
        ),
        did: tell(`We read ${one ? 'it' : text} as ${dateOf(example?.iso ?? null)}.`),
      }
    }
    case 'duplicate': {
      const filing = context.filings.get(filings[0]?.position ?? NaN)
      return {
        title: 'The same filing listed more than once',
        found: tell(
          `${filings[0]?.id}${filing ? `, ${nameFiling(filing)},` : ''} is listed ${times(finding.facts.copies)} with the same content.`,
        ),
        did: tell('We count it once.'),
      }
    }
    case 'revised-accounts':
      return revisedText(finding, context)
    case 'suspicious-unit':
      return unitText(finding, context)
    case 'unchecked-unit':
      return uncheckedText(finding)
    case 'loan-order':
      return loanText(finding)
    case 'missing-accounts': {
      const { firstYear, lastYear, yearUnknown } = finding.facts
      const gap = sourcesForGaps(financialYears, context)
      return {
        title: `No accounts for ${yearsShort(financialYears)}`,
        found: say(
          `The file has accounts from ${firstYear} to ${lastYear}, but none for ${listYears(financialYears)}.${unknownYearNote(yearUnknown)}`,
          [...gap, ...yearUnknown],
        ),
        did: say(`We left ${financialYears.length === 1 ? 'that year' : 'those years'} blank. We don't estimate figures.`, gap),
      }
    }
    case 'missing-returns': {
      const { yearUnknown } = finding.facts
      const sources = sourcesForGaps(financialYears, context)
      return {
        title: `No annual return for ${yearsShort(financialYears)}`,
        found: say(
          `An annual return is a yearly form that includes the number of shareholders. The file has none for ${listYears(financialYears)}.${unknownYearNote(yearUnknown)}`,
          [...sources, ...yearUnknown],
        ),
        did: say(`We show no number of shareholders for ${financialYears.length === 1 ? 'that year' : 'those years'}.`, sources),
      }
    }
    case 'return-not-due': {
      const { years, latestFiled } = finding.facts
      const due = years.map((y) => `${y.year} is ${dateOf(y.dueDate)}`)
      return {
        title: `The file ends before the ${listYears(financialYears)} annual ${years.length === 1 ? 'return was' : 'returns were'} due`,
        found: tell(
          `The file has no annual return for ${listYears(financialYears)}. The usual date for ${listOf(due.slice(0, MAX_LISTED))}. The latest filing here is dated ${dateOf(latestFiled)}.`,
        ),
        did: tell(`We don't count ${years.length === 1 ? 'it' : 'them'} as missing. A newer copy of the records may include ${years.length === 1 ? 'it' : 'them'}.`),
      }
    }
    case 'unreadable':
      return unreadableText(finding)
    case 'conflicting-id': {
      const { versions } = finding.facts
      const listed = versions.slice(0, MAX_LISTED).map((v) => `${quote(v.form.trim())} ${filingDated(v)}`)
      return {
        title: 'One ID used for different filings',
        found: tell(
          `${filings[0]?.id} is used for ${inWords(versions.length)} filings with different content: ${listOf(listed)}${versions.length > MAX_LISTED ? ', among others' : ''}.`,
        ),
        did: tell('We kept them as separate filings.'),
      }
    }
    case 'out-of-order': {
      const count = filings.length
      return {
        title: count === 1 ? 'A filing listed out of date order' : 'Filings listed out of date order',
        found: tell(
          `${capitalise(countedWord(count, 'record'))} ${count === 1 ? 'is' : 'are'} out of date order: ${listIds(filings)}. Without ${count === 1 ? 'it' : 'them'}, the rest are in order.`,
        ),
        did: tell('We sort by filed date, and keep each place in the original file.'),
      }
    }
    case 'late': {
      const { form, filed, usualDate, days, agmExtendedByMonths: months } = finding.facts
      const name = form === 'accounts' ? `${year} accounts` : `${year} annual return`
      const verb = form === 'accounts' ? 'look' : 'looks'
      const they = form === 'accounts' ? 'they' : 'it'
      return {
        title:
          months !== null
            ? `The ${name} came after the usual date, in a year with extra time`
            : `The ${name} ${verb} late`,
        found: tell(
          `The ${name} ${form === 'accounts' ? 'were' : 'was'} filed on ${dateOf(filed)}. That is ${counted(days, 'day')} after the usual date, ${dateOf(usualDate)}.`,
        ),
        did: tell(
          months !== null
            ? `We point this out, but ${they} may not be late. Companies got ${inWords(months)} more months to hold their ${year} AGM, the yearly shareholders' meeting, and the filing date counts from that meeting.`
            : `We point this out, but ${they} may not be late. The date depends on when the yearly shareholders' meeting was held, which the file doesn't say.`,
        ),
      }
    }
    case 'short-first-year': {
      const { incorporated, days, yearEnd } = finding.facts
      return {
        title: 'The first year looks short',
        found: tell(
          `The incorporation filing is dated ${dateOf(incorporated)}. From then to ${dateOf(yearEnd)} is ${counted(days, 'day')}, not a full year.`,
        ),
        did: tell("We don't compare the next year's revenue with it."),
      }
    }
    case 'unknown-form': {
      const { forms } = finding.facts
      const listed = forms.slice(0, MAX_LISTED).map((f) => `${quote(f.form)} (${listIds(f.filings)})`)
      if (forms.length > MAX_LISTED) listed.push(`${formatCount(forms.length - MAX_LISTED)} more`)
      return {
        title: forms.length === 1 ? "A form we don't recognise" : "Forms we don't recognise",
        found: tell(`We don't know ${forms.length === 1 ? 'this form name' : 'these form names'}: ${listOf(listed)}.`),
        did: tell('We kept these filings and list them by name only.'),
      }
    }
  }
}

function revisedText(finding: FindingOf<'revised-accounts'>, { shown }: Context): FindingText {
  const { versions } = finding.facts
  const year = finding.financialYears[0] ?? ''
  const dated = versions.filter((v) => v.date !== null)
  const first = versions[0]
  const latest = dated.at(-1) ?? versions.at(-1)
  const show = (version: DatedRef | undefined): StoryText => {
    const figures = version && shown.get(version.position)
    const revenue = figures?.revenue ? `revenue of ${moneyWithMark(figures.revenue)}` : 'no usable revenue figure'
    const profit = figures?.profit ? profitPhrase(figures.profit, true) : 'no usable profit figure'
    return say(`${revenue} and ${profit}`, [version, figures?.revenue, figures?.profit])
  }
  const [a, b] = [show(first), show(latest)]
  const order = versionOrder(versions)
  if (order === 'latest-unclear' || order === 'all-unclear') {
    const tied = versions.filter((v) => v.date === latest?.date)
    const all = tied.length === 2 ? 'both' : 'all'
    const sameId = tied.every((v) => v.id === latest?.id) ? ` and ${all} with the ID ${latest?.id}` : ''
    const newer = tied.length === 2 ? 'newer' : 'newest'
    const allTied = order === 'all-unclear'
    const earlier = allTied ? '' : ` The first, ${filingDated(first)}, shows ${a.text}.`
    const count = `Accounts for ${year} were filed ${times(versions.length)}`
    const dates = allTied && tied.length === versions.length
      ? `${count}, ${all} ${filingDated(latest)}${sameId}.`
      : `${count}.${earlier} ${capitalise(inWords(tied.length))} are ${filingDated(latest)}${sameId}.`
    return {
      title: `${capitalise(inWords(versions.length))} versions of the ${year} accounts`,
      found: {
        ...say(
          `${dates}${allTied ? ` The one listed first shows ${a.text}.` : ''} The one listed last shows ${b.text}. We can't tell which is ${newer}.`,
          finding.filings,
        ),
        marks: uniqueMarks([...a.marks, ...b.marks]),
      },
      did: { ...say(`We can't tell which is ${newer}, so we show the one listed last in the file.`, [latest]), marks: ['listed-last'] },
      off: allTied
        ? { ...say('We show the one listed first in the file.', [first]), marks: ['listed-earlier'] }
        : { ...say(`We show the first version, ${filingDated(first)}, which was replaced later.`, [first]), marks: ['replaced-later'] },
    }
  }
  const byNote = order === 'by-note'
  return {
    title: `${capitalise(inWords(versions.length))} versions of the ${year} accounts`,
    found: {
      ...say(
        first === latest
          ? `Accounts for ${year} were filed more than once. The only version with a readable date, ${filingDated(first)}, shows ${a.text}.`
          : `Accounts for ${year} were filed ${times(versions.length)}. The first, ${filingDated(first)}, shows ${a.text}. The latest, ${filingDated(latest)}, shows ${b.text}.${byNote ? ' The dates don\'t settle which is newer, but only that one is marked "Revised" in its note.' : ''}`,
        finding.filings,
      ),
      marks: uniqueMarks([...a.marks, ...b.marks]),
    },
    did: { ...say(byNote ? 'We use the one marked "Revised" as the latest, going by the note in that filing.' : `We use the latest version, ${filingDated(latest)}.`, [latest]), marks: ['revised'] },
    off: {
      ...say(`We show the first version, ${filingDated(first)}, which was replaced later.`, [first]),
      marks: ['replaced-later'],
    },
  }
}

function unitText(finding: FindingOf<'suspicious-unit'>, context: Context): FindingText {
  const { facts, filings } = finding
  const year = finding.financialYears[0] ?? ''
  const filedUnit = facts.filedUnit === null ? null : readUnit(facts.filedUnit)
  const filedName = filedUnit === null ? 'the filed unit' : UNIT_NAMES[filedUnit]
  // The check used our reading of an earlier year, and the later year as filed. The text says so.
  const flagged = new Set(findingsOf(context, 'suspicious-unit').map((f) => f.filings[0]?.position))
  const [beforeMarks, afterMarks]: Mark[][] = [
    flagged.has(facts.before.position) ? ['our-reading'] : [],
    flagged.has(facts.after.position) ? ['looks-wrong'] : [],
  ]
  const before = `${formatMoney(facts.before.rupees)} in ${facts.before.year}${beforeMarks?.length ? ' (our reading)' : ''}`
  const after = `${formatMoney(facts.after.rupees)} in ${facts.after.year}${afterMarks?.length ? ' (as filed, but it looks wrong)' : ''}`
  const around = [facts.before, facts.after]
  const found: StoryText = {
    ...say(
      `The ${year} accounts give revenue of ${formatMoney(facts.rupees)} as filed. The nearest years with revenue show ${before} and ${after}.`,
      [...filings, ...around],
    ),
    marks: uniqueMarks(['looks-wrong', ...(beforeMarks ?? []), ...(afterMarks ?? [])]),
  }
  const title = `The ${year} figures look wrong`
  const { suggestedUnit, suggestedRupees } = facts
  if (suggestedUnit === null || suggestedRupees === null) {
    return {
      title,
      found,
      did: {
        ...say("We couldn't find one other unit that clearly fits, so we show the figures as filed and mark them as doubtful.", filings),
        marks: ['looks-wrong'],
      },
    }
  }
  return {
    title,
    found,
    did: {
      ...say(
        `We read the figures in ${UNIT_NAMES[suggestedUnit]}, not ${filedName}. That makes revenue ${formatMoney(suggestedRupees)}, which fits the years on either side. This is our reading, not what was filed.`,
        [...filings, ...around],
      ),
      marks: ['our-reading'],
    },
    off: {
      ...say(
        `We show the figures as filed, in ${filedName}. Read in ${UNIT_NAMES[suggestedUnit]}, revenue would be ${formatMoney(suggestedRupees)}, which fits the years on either side.`,
        [...filings, ...around],
      ),
      marks: ['looks-wrong'],
    },
  }
}

/** The first or last year, far from the only year next to it. */
function uncheckedText({ facts, filings }: FindingOf<'unchecked-unit'>): FindingText {
  const { years, neighbour } = facts
  const [first, second] = years
  const amount = (year: YearRevenue | null | undefined) => `${formatMoney(year?.rupees ?? 0)} in ${year?.year}`
  const refs = [...filings, neighbour]
  return {
    title: `We can't check the ${listOf(years.map(({ year }) => year))} figures`,
    found: {
      ...say(
        `Revenue is ${amount(first)} and ${amount(neighbour ?? second)}. One is more than 20 times the other, so a unit may be wrong. There is no year on the other side to compare with.`,
        refs,
      ),
      marks: ['unchecked'],
    },
    did: {
      ...say(`We show the figures as filed, and don't use ${years.length === 1 ? 'that year' : 'those years'} to say whether revenue grew or fell.`, filings),
      marks: ['unchecked'],
    },
  }
}

function loanText(finding: FindingOf<'loan-order'>): FindingText {
  const { lender, rupees, repaid, registered, listedBefore, listedAfter } = finding.facts
  const next = [listedBefore, listedAfter].filter((r) => r !== null).filter((r) => r.date !== null)
  const allLater = next.length > 0 && next.every((r) => repaid.date !== null && r.date !== null && r.date > repaid.date)
  const place =
    next.length === 2
      ? `between filings dated ${dateOf(next[0]?.date ?? null)} and ${dateOf(next[1]?.date ?? null)}`
      : `next to a filing dated ${dateOf(next[0]?.date ?? null)}`
  const hint =
    next.length === 0
      ? ''
      : ` In the file, the repayment is listed ${place}. ${allLater ? 'That hints that its date may be wrong, but it is not proof.' : "That doesn't tell us which date is right."}`
  const sources = [repaid, registered, ...next]
  return {
    title: 'A loan repayment dated before the loan',
    found: say(
      `The repayment of ${formatMoney(rupees)} to ${lender} was filed on ${dateOf(repaid.date)}. A loan of the same amount from the same lender was registered later, in a filing dated ${dateOf(registered.date)}. They may be the same loan.${hint}`,
      sources,
    ),
    did: say('We treat the repayment date as unclear and leave it out of every year.', [repaid]),
    off: say(
      `We use the filed date, which puts the repayment in ${repaid.date === null ? 'no year' : label(financialYearOf(repaid.date))}.`,
      [repaid],
    ),
  }
}

function unreadableText({ facts, filings }: FindingOf<'unreadable'>): FindingText {
  const record = filings[0]
  const place = record?.id
    ? `${record.id} is record ${record.position} in the file.`
    : `This is record ${record?.position} in the file.`
  const reasons = facts.problems.map(({ code, message }) =>
    code === 'missing-revenue'
      ? 'The accounts give no revenue figure.'
      : code === 'missing-profit'
        ? 'The accounts give no profit figure.'
        : code === 'no-figures'
          ? 'The accounts give no revenue or profit figure.'
          : (message ?? ''),
  )
  if (isDateOnly(facts)) {
    const isMissing = facts.problems.some(({ code }) => code === 'missing-date')
    const state = isMissing ? 'is missing' : "can't be read"
    const figures = facts.form !== null && readFormKind(facts.form) === 'accounts' ? ', including its figures' : ''
    return {
      title: isMissing ? 'A filing with no date' : "A date we can't read",
      found: say(`${place} ${reasons.filter(Boolean).join(' ')}`, filings),
      did: say(`Only the date ${state}. We kept the rest of the record${figures}.`, filings),
    }
  }
  return {
    title: facts.skipped ? "A record we can't use" : 'A record with a gap',
    found: say(`${place} ${reasons.filter(Boolean).join(' ')}`, filings),
    did: say(
      facts.skipped ? 'We left this record out.' : 'We kept the record, and left out only the part that is missing or unclear.',
      filings,
    ),
  }
}

/** True when everything in the record can be read except its filed date. */
function isDateOnly({ skipped, problems }: FindingOf<'unreadable'>['facts']): boolean {
  return !skipped && problems.every(({ code }) => code === 'missing-date' || code === 'invalid-date')
}

function unknownYearNote(refs: readonly FilingRef[]): string {
  if (refs.length === 0) return ''
  return ` The year on ${listIds(refs)} can't be read, so ${refs.length === 1 ? 'it' : 'one of them'} may belong here.`
}

// Chart note

function writeChartNote(context: Context): ChartNote | null {
  const { data } = context
  const parts: string[] = []
  const corrected = yearsMarked(data.years, 'our-reading')
  const doubtful = yearsMarked(data.years, 'looks-wrong')
  const unchecked = yearsMarked(data.years, 'unchecked')
  const replaced = yearsMarked(data.years, 'replaced-later')
  const sameDate = data.years.filter((year) => (['listed-last', 'listed-earlier'] as const).some((mark) => yearsMarked([year], mark).length > 0))
  const names = (years: readonly YearEntry[]) => listYears(years.map((year) => year.year))
  if (corrected.length === 1) {
    const figure = corrected[0]?.revenue ?? corrected[0]?.profit
    if (figure) {
      parts.push(`the ${names(corrected)} figures are shown in ${UNIT_NAMES[figure.unit]}, which is our correction, not in ${filedUnitName(figure)} as filed`)
    }
  } else if (corrected.length > 1) {
    parts.push(`the ${names(corrected)} figures use units we corrected`)
  }
  if (doubtful.length > 0) parts.push(`the ${names(doubtful)} figures are shown as filed and look wrong`)
  if (unchecked.length > 0) parts.push(`we can't check the unit of the ${names(unchecked)} figures`)
  if (sameDate.length > 0) parts.push(`the ${names(sameDate)} accounts have more than one version with the same date`)
  if (replaced.length > 0) {
    parts.push(`the ${names(replaced)} figures come from ${replaced.length === 1 ? 'a version that was' : 'versions that were'} replaced later`)
  }
  if (parts.length === 0) return null
  const figure = [...corrected, ...doubtful, ...unchecked].map((year) => year.revenue ?? year.profit)[0]
  const finding = figure
    ? context.findings.find(
        (f) => (f.type === 'suspicious-unit' || f.type === 'unchecked-unit') && f.filings.some((r) => r.position === figure.position),
      )
    : findingsOf(context, 'revised-accounts').find((f) => f.financialYears[0] === [...sameDate, ...replaced][0]?.year)
  return {
    ...say(
      `${capitalise(clauses(parts))}.`,
      [...corrected, ...doubtful, ...unchecked, ...sameDate, ...replaced].flatMap((year) => [year.revenue, year.profit]),
    ),
    findingId: finding?.id ?? null,
    canChange: data.switches.some((s) => s.id === finding?.id),
  }
}

// What the filings can't tell you

function writeCantTell(context: Context): StoryText[] {
  const { data } = context
  const points: StoryText[] = []
  const all = <T extends FindingType>(type: T) => findingsOf(context, type)

  const gap = all('missing-accounts')[0]
  if (gap) {
    points.push(say(`The revenue and profit for ${listYears(gap.financialYears)}. The file has no accounts for ${gap.financialYears.length === 1 ? 'that year' : 'those years'}.`, sourcesForGaps(gap.financialYears, context)))
  }
  const units = all('suspicious-unit')
  if (units.length > 0) {
    points.push(say(`Which unit was meant in the ${listYears(units.flatMap((f) => f.financialYears))} accounts. The original ${units.length === 1 ? 'filing' : 'filings'} or the company could confirm it.`, units.flatMap((f) => f.filings)))
  }
  const unchecked = all('unchecked-unit')
  if (unchecked.length > 0) {
    points.push(say(`Whether the ${listYears(unchecked.flatMap((f) => f.financialYears))} accounts use the right unit. There aren't enough years beside them to compare.`, unchecked.flatMap((f) => f.filings)))
  }
  const unreadable = all('unreadable')
  const refsOf = (findings: readonly Finding[]) => findings.flatMap((f) => f.filings)
  const damaged = refsOf(unreadable.filter((f) => !isDateOnly(f.facts)))
  if (damaged.length > 0) {
    points.push(say(`Everything in ${listIds(damaged)}. Part or all of ${damaged.length === 1 ? 'that record' : 'those records'} is missing or can't be read.`, damaged))
  }
  const undated = refsOf(unreadable.filter((f) => isDateOnly(f.facts)))
  if (undated.length > 0) {
    points.push(say(`When ${listIds(undated)} ${undated.length === 1 ? 'was' : 'were'} filed. Only ${undated.length === 1 ? 'its date' : 'their dates'} can't be read.`, undated))
  }
  const loans = all('loan-order')
  if (loans.length > 0) {
    const lenders = [...new Set(loans.map((f) => f.facts.lender))]
    points.push(say(`Whether the filings about ${shorten(lenders)} are for the same loan, and when it was repaid. One repayment is dated before the loan it matches.`, loans.flatMap((f) => f.filings)))
  }
  const returns = all('missing-returns')[0]
  if (returns) {
    points.push(say(`How many shareholders there were in ${listYears(returns.financialYears)}. The file has no annual return for ${returns.financialYears.length === 1 ? 'that year' : 'those years'}.`, sourcesForGaps(returns.financialYears, context)))
  }
  const compared = data.years.filter((year) => year.revenueChange.percent !== null)
  if (compared.length > 0) {
    points.push(say('Why revenue went up or down. The filings give figures, not reasons.', compared.map((year) => year.revenue)))
  }
  const { directors } = data.totals
  if (directors.lastFiling && directors.mayBeIncomplete) {
    points.push(say('Who all the directors are. The file has no dated incorporation filing that names the first ones.', [directors.lastFiling]))
  }
  return points.slice(0, MAX_CANT_TELL)
}

// Questions

/** Most important first. Types left out have nothing to ask. */
const QUESTION_ORDER: FindingType[] = [
  'missing-accounts',
  'suspicious-unit',
  'unchecked-unit',
  'unreadable',
  'conflicting-id',
  'loan-order',
  'revised-accounts',
  'missing-returns',
  'late',
  'unknown-form',
]

function writeQuestions(context: Context): Question[] {
  return QUESTION_ORDER.flatMap((type) =>
    findingsOf(context, type)
      .slice(0, MAX_QUESTIONS_PER_TYPE)
      .flatMap((finding) => {
        const question = questionFor(finding, context)
        return question ? [{ findingId: finding.id, ...question }] : []
      }),
  ).slice(0, MAX_QUESTIONS)
}

function questionFor(finding: Finding, context: Context): StoryText | null {
  const { filings, financialYears } = finding
  const years = listYears(financialYears)
  const ask = (text: string, sources: readonly FilingRef[] = filings) => say(text, sources)
  switch (finding.type) {
    case 'missing-accounts':
      return ask(`Were accounts filed for ${years}? If so, can you share a copy?`, sourcesForGaps(financialYears, context))
    case 'suspicious-unit': {
      const { suggestedUnit, filedUnit, rupees } = finding.facts
      const known = filedUnit === null ? null : readUnit(filedUnit)
      const filed = known === null ? 'the filed unit' : UNIT_NAMES[known]
      if (suggestedUnit === null) {
        return { ...ask(`Is revenue of ${formatMoney(rupees)} in ${years} right, and in which unit was it filed?`), marks: ['looks-wrong'] }
      }
      const off = context.data.switches.some((s) => s.id === finding.id && !s.on)
      return ask(
        off
          ? `The ${years} figures were filed in ${filed}. Should they be in ${UNIT_NAMES[suggestedUnit]}?`
          : `We read the ${years} figures in ${UNIT_NAMES[suggestedUnit]}, not ${filed} as filed. Is that right?`,
      )
    }
    case 'unchecked-unit': {
      const amounts = finding.facts.years.map(({ rupees, year }) => `${formatMoney(rupees)} in ${year}`)
      return { ...ask(`Is revenue of ${listOf(amounts)} right, and in which unit was it filed?`), marks: ['unchecked'] }
    }
    case 'unreadable':
      if (isDateOnly(finding.facts)) return ask(`On what date was ${filings[0]?.id} filed?`)
      return ask(`Can you share a clear copy of ${filings[0]?.id ?? `record ${filings[0]?.position}`}?`)
    case 'conflicting-id':
      return ask(`Which filing does the ID ${filings[0]?.id} belong to?`)
    case 'loan-order': {
      const { rupees, lender, repaid } = finding.facts
      return ask(`Were there two loans of ${formatMoney(rupees)} from ${lender}, or one? If one, is ${dateOf(repaid.date)} the right date for the repayment filing?`)
    }
    case 'revised-accounts':
      return ask(`What changed between the versions of the ${years} accounts, and which one is final?`)
    case 'missing-returns':
      return ask(`Were annual returns filed for ${years}?`, sourcesForGaps(financialYears, context))
    case 'late':
      return ask(`When was the yearly shareholders' meeting (AGM) for ${years} held, and was the ${finding.facts.form === 'accounts' ? 'accounts filing' : 'annual return'} in time?`)
    case 'unknown-form':
      return ask(`What is the form called ${quote(finding.facts.forms[0]?.form ?? '')}?`)
    default:
      return null
  }
}

// Sources

/** Builds a text. Marks come from the figures it uses. */
function say(text: string, from: readonly (FilingRef | Figure | null | undefined)[] = []): StoryText {
  const sources = new Map<number, FilingRef>()
  const marks: Mark[] = []
  for (const source of from) {
    if (!source) continue
    if (!sources.has(source.position)) sources.set(source.position, ref(source))
    if ('marks' in source) marks.push(...source.marks)
  }
  return { text, sources: [...sources.values()], marks: uniqueMarks(marks) }
}

function join(parts: readonly StoryText[]): StoryText {
  const joined = say(parts.map((part) => part.text).join(' '), parts.flatMap((part) => part.sources))
  return { ...joined, marks: uniqueMarks(parts.flatMap((part) => part.marks)) }
}

function ref(record: FilingRef): FilingRef {
  return { position: record.position, id: record.id }
}

function uniqueMarks(marks: readonly Mark[]): Mark[] {
  return [...new Set(marks)]
}

function findingsOf<T extends FindingType>(context: Context, type: T): FindingOf<T>[] {
  return context.findings.filter((finding): finding is FindingOf<T> => finding.type === type)
}

function allAccounts({ accountsRefs, findings }: Context): FilingRef[] {
  const skipped = findings.filter((f) => f.type === 'unreadable').flatMap((f) => f.filings)
  return [...[...accountsRefs.values()].flat(), ...skipped]
}

/** The accounts records for a year, including any we had to leave out. */
function refsForYear(year: string, { accountsRefs, findings }: Context): FilingRef[] {
  const skipped = findings.filter((f) => f.type === 'unreadable' && f.facts.skipped && f.financialYears.includes(year))
  return [...(accountsRefs.get(year) ?? []), ...skipped.flatMap((f) => f.filings)]
}

/** A missing filing can't be a source, so point to the accounts for that year, or the nearest ones. */
function sourcesForGaps(years: readonly string[], { accountsRefs, nearestAccounts }: Context): FilingRef[] {
  return years.flatMap((year) => accountsRefs.get(year) ?? nearestAccounts.get(year) ?? [])
}

function yearsMarked(years: readonly YearEntry[], mark: Mark): YearEntry[] {
  return years.filter((year) => (year.revenue ?? year.profit)?.marks.includes(mark))
}

// Words

function money(figure: Figure): string {
  return formatMoney(figure.rupees)
}

/** For places where the sentence itself doesn't say the figure is corrected or doubtful. */
function moneyWithMark(figure: Figure): string {
  if (figure.marks.includes('our-reading')) return `${money(figure)} (unit corrected)`
  if (figure.marks.includes('unchecked')) return `${money(figure)} (can't be checked)`
  return figure.marks.includes('looks-wrong') ? `${money(figure)} (looks wrong)` : money(figure)
}

function profitPhrase(profit: Figure, withMark = false): string {
  if (profit.rupees === 0) return 'no profit or loss'
  const size = { ...profit, rupees: Math.abs(profit.rupees) }
  return `a ${profit.rupees < 0 ? 'loss' : 'profit'} of ${withMark ? moneyWithMark(size) : money(size)}`
}

function profitWas(profit: Figure): string {
  if (profit.rupees === 0) return 'the company broke even'
  return profit.rupees < 0 ? `the loss was ${formatMoney(-profit.rupees)}` : `profit was ${money(profit)}`
}

/** "lakh" for a filed "lakhs". A unit we don't know stays as filed. */
export function unitName(filedUnit: string): string {
  const unit = readUnit(filedUnit)
  return unit === null ? filedUnit : UNIT_NAMES[unit]
}

function filedUnitName(figure: Figure): string {
  const unit = figure.filedUnit === null ? null : readUnit(figure.filedUnit)
  return unit === null ? 'the filed unit' : UNIT_NAMES[unit]
}

/** 54.5%, without a sign, for sentences that say rose or fell. */
function percentSize(percent: number): string {
  return formatPercent(Math.abs(percent)).replace('+', '')
}

function compareSize(from: number, to: number): 'up' | 'down' | 'same' {
  if (Math.abs(to - from) * 100 <= Math.abs(from) * ABOUT_THE_SAME) return 'same'
  return to > from ? 'up' : 'down'
}

function nameFiling(filing: Filing): string {
  const year = filing.financialYear ? ` for ${filing.financialYear.filedText.trim()}` : ''
  if (filing.kind === 'accounts') return `the accounts${year}`
  if (filing.kind === 'annual-return') return `the annual return${year}`
  return `a filing for ${quote(filing.form.trim())}`
}

function dateOf(iso: string | null): string {
  return iso === null ? 'an unknown date' : formatDate(iso)
}

function filingDated(record: DatedRef | undefined): string {
  return record?.date ? `dated ${formatDate(record.date)}` : 'with no readable date'
}

function inWords(count: number): string {
  return NUMBER_WORDS[count] ?? formatCount(count)
}

/** 1 share, 15,000 shares. */
function counted(count: number, noun: string): string {
  return `${formatCount(count)} ${noun}${count === 1 ? '' : 's'}`
}

/** one record, two records. */
function countedWord(count: number, noun: string): string {
  return `${inWords(count)} ${noun}${count === 1 ? '' : 's'}`
}

function times(count: number): string {
  return count === 2 ? 'twice' : `${inWords(count)} times`
}

/** a, b and c. */
function listOf(items: readonly string[]): string {
  return items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`
}

/** Joins whole clauses, so there is a comma before "and". */
function clauses(parts: readonly string[]): string {
  return parts.length < 2 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')}, and ${parts.at(-1)}`
}

function shorten(items: readonly string[]): string {
  if (items.length <= MAX_LISTED) return listOf(items)
  return listOf([...items.slice(0, MAX_LISTED - 1), `${formatCount(items.length - MAX_LISTED + 1)} more`])
}

/** Joins three or more years in a row: 2018-19 to 2021-22, and 2023-24. */
function listYears(years: readonly string[]): string {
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

function listIds(refs: readonly FilingRef[]): string {
  return shorten(refs.map((r) => r.id ?? `record ${r.position}`))
}

/** For titles: 2020-21, or "two years". */
function yearsShort(years: readonly string[]): string {
  return years.length === 1 ? (years[0] ?? '') : `${inWords(years.length)} years`
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
