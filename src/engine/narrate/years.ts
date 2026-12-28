// Writes the year list, the directors on record and the events that have no year.
import { formatCount, formatMoney, formatPercent } from '../../format'
import { quote } from '../normalise'
import { MAX_LISTED, UNIT_NAMES, capitalise, counted, countedWord, dateOf, filedUnitName, inWords, listOf, money, refsForYear, say, shorten } from './shared'
import type { Context } from './shared'
import type { Figure, Filing, FindingOf, Mark, StoryEvent, StoryText, UnplacedEvent, YearEntry, YearStory } from '../types'

/** ₹1 crore, ₹10 crore and ₹100 crore, in rupees. */
const REVENUE_MILESTONES = [1_00_00_000, 10_00_00_000, 100_00_00_000]
/** A closed year row lists this many events, then says how many more there are. */
const MAX_BRIEF_EVENTS = 2

export function writeYear(entry: YearEntry, index: number, context: Context): YearStory {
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

function profitWas(profit: Figure): string {
  if (profit.rupees === 0) return 'the company broke even'
  return profit.rupees < 0 ? `the loss was ${formatMoney(-profit.rupees)}` : `profit was ${money(profit)}`
}

function writeChange(entry: YearEntry, previous: YearEntry | undefined, context: Context): StoryText | null {
  const { percent, reason } = entry.revenueChange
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
    return say(text, [entry.revenue, before])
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

/** 54.5%, without a sign, for sentences that say rose or fell. */
function percentSize(percent: number): string {
  return formatPercent(Math.abs(percent)).replace('+', '')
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
export function writeDirectors({ data }: Context, filings: readonly Filing[]): StoryText | null {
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
export function writeOutside({ filing }: StoryEvent): StoryText {
  const what = capitalise(describe(filing))
  return say(`${what}. This filing is dated ${dateOf(filing.filed.iso)}, outside the years with accounts.`, [filing])
}

export function writeUnplaced({ filing, reason }: UnplacedEvent, context: Context): StoryText {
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
