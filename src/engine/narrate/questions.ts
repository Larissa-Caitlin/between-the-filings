// Writes what the filings can't tell you, and the questions to ask the company.
import { formatMoney } from '../../format'
import { quote, readUnit } from '../normalise'
import { UNIT_NAMES, dateOf, findingsOf, isDateOnly, listIds, listOf, listYears, say, shorten, sourcesForGaps } from './shared'
import type { Context } from './shared'
import type { FilingRef, Finding, FindingType, Question, StoryText } from '../types'

const MAX_CANT_TELL = 5
const MAX_QUESTIONS = 6
/** So that one kind of problem can't fill the whole list. */
const MAX_QUESTIONS_PER_TYPE = 2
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

export function writeCantTell(context: Context): StoryText[] {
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

export function writeQuestions(context: Context): Question[] {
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
        return ask(`Is revenue of ${formatMoney(rupees)} in ${years} right, and in which unit was it filed?`)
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
      return ask(`Is revenue of ${listOf(amounts)} right, and in which unit was it filed?`)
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
