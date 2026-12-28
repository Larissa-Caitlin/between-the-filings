// Writes the top of the page: the headline, its link, the key numbers and the chart note.
import { formatMoney } from '../../format'
import { BREAK_EVEN, UNIT_NAMES, capitalise, clauses, filedUnitName, findingsOf, inWords, join, listOf, listYears, money, profitPhrase, refsForYear, say } from './shared'
import type { Context } from './shared'
import type { ChartNote, DecidedData, Figure, FilingRef, KeyNumber, Mark, Story, StoryText, YearEntry } from '../types'

/** A change of up to this many percent reads as "about the same". */
const ABOUT_THE_SAME = 5
/** A shortened name with fewer letters than this isn't recognisable, so the full name stays. */
const FEWEST_LETTERS = 3

export function writeHeadline(context: Context): StoryText {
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

export function linkHeadline({ data, findings }: Context): Story['headlineLink'] {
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

function compareSize(from: number, to: number): 'up' | 'down' | 'same' {
  if (Math.abs(to - from) * 100 <= Math.abs(from) * ABOUT_THE_SAME) return 'same'
  return to > from ? 'up' : 'down'
}

function allAccounts({ accountsRefs, findings }: Context): FilingRef[] {
  const skipped = findings.filter((f) => f.type === 'unreadable').flatMap((f) => f.filings)
  return [...[...accountsRefs.values()].flat(), ...skipped]
}

export function writeKeyNumbers({ data }: Context): KeyNumber[] {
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

export function writeChartNote(context: Context): ChartNote | null {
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

function yearsMarked(years: readonly YearEntry[], mark: Mark): YearEntry[] {
  return years.filter((year) => (year.revenue ?? year.profit)?.marks.includes(mark))
}
