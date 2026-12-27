// Fixed text for the page, names for the switches, and what a flipped switch changed.
import { formatCount, formatDate, formatMoney } from '../format'
import { UNIT_NAMES } from './narrate'
import { readUnit } from './normalise'
import type {
  ChangeMessage,
  ChangePlace,
  DecidedData,
  Figure,
  Finding,
  FindingGroup,
  FindingsOverview,
  LoadedFile,
  Story,
  SwitchLabel,
  YearEntry,
} from './types'

export const pageText = {
  loading: 'Reading the filings',
  loadFailed: "We couldn't open the filings. Check your connection, then reload the page.",
  noCompany: 'No company name in the file',
  revenueChart: 'Revenue by year',
  profitChart: 'Profit by year',
  profitScale: 'Drawn on a different scale from revenue.',
  chartHint: 'Select a year to see where its figure came from.',
  years: 'Year by year',
  unplaced: 'Not placed in a year',
  openAll: 'Open all',
  closeAll: 'Close all',
  revenue: 'Revenue',
  found: 'What we found',
  did: 'What we did',
  reset: 'Reset to our reading',
  resetDone: 'Everything is back to our reading.',
  resetUndone: 'Your choices are back.',
  toSwitches: 'Go to the choices',
  undo: 'Undo',
  close: 'Close',
  backToSwitch: 'Back to the switch',
  changeBar: 'What changed',
  cantTell: "What these filings can't tell you",
  questions: 'Questions to ask the company',
  copyQuestions: 'Copy questions',
  copied: 'Questions copied.',
  copyFailed: "We couldn't copy the questions. Select them and copy them yourself.",
} as const

const GROUP_TITLES: [FindingGroup, string][] = [
  ['our-reading', 'Where we made a judgement'],
  ['cant-fix', "What we couldn't fix"],
  ['fixed', 'What we fixed'],
  ['worth-knowing', 'Good to know'],
]

/** Counts the findings and puts them in groups. */
export function groupFindings({ findings }: Story): FindingsOverview {
  const things = `${formatCount(findings.length)} ${findings.length === 1 ? 'thing' : 'things'}`
  return {
    title: findings.length === 0 ? 'We found nothing to point out in these records' : `We found ${things} in these records`,
    link: findings.length === 0 ? null : `See the ${things} we found in these records`,
    groups: GROUP_TITLES.flatMap(([group, title]) => {
      const own = findings.filter((finding) => finding.group === group)
      return own.length > 0 ? [{ group, title, count: own.length, findings: own }] : []
    }),
  }
}

/** The questions as plain text, one on each line, for pasting into an email. */
export function questionsAsText({ questions }: Story): string {
  return questions.map((question, index) => `${index + 1}. ${question.text}`).join('\n')
}

/** Names both choices of a switch, so nobody has to guess what "off" means. */
export function labelSwitch(finding: Finding): SwitchLabel | null {
  const year = finding.financialYears[0] ?? ''
  switch (finding.type) {
    case 'suspicious-unit': {
      const { suggestedUnit, filedUnit } = finding.facts
      const filed = filedUnit === null ? null : readUnit(filedUnit)
      if (suggestedUnit === null || filed === null) return null
      return {
        id: finding.id,
        title: `Unit for the ${year} figures`,
        on: `Our reading: ${UNIT_NAMES[suggestedUnit]}`,
        off: `As filed: ${UNIT_NAMES[filed]}`,
      }
    }
    case 'revised-accounts':
      return { id: finding.id, title: `Version of the ${year} accounts`, on: 'Latest version', off: 'First version' }
    case 'loan-order': {
      const { date } = finding.facts.repaid
      return {
        id: finding.id,
        title: 'Loan repayment date',
        on: 'Our reading: unclear',
        off: date === null ? 'As filed' : `As filed: ${formatDate(date)}`,
      }
    }
    default:
      return null
  }
}

/** "1 of 3 figures shown as filed". Null when every switch uses our reading. */
export function shownAsFiled({ switches }: DecidedData): string | null {
  const off = switches.filter((s) => !s.on)
  const dates = off.filter((s) => s.type === 'loan-order').length
  const figures = off.length - dates
  const parts: string[] = []
  if (figures > 0) parts.push(`${figures} of ${switches.length} figures shown as filed`)
  if (dates > 0) {
    const text = dates === 1 ? 'loan repayment date shown as filed' : `${dates} loan repayment dates shown as filed`
    parts.push(parts.length > 0 ? text : text.charAt(0).toUpperCase() + text.slice(1))
  }
  return parts.length > 0 ? parts.join(', ') : null
}

/** Says what changed when one switch was flipped. */
export function describeChange(
  file: LoadedFile,
  before: DecidedData,
  after: DecidedData,
  switchId: string,
): ChangeMessage | null {
  const finding = file.findings.find((f) => f.id === switchId)
  if (!finding) return null

  if (finding.type === 'loan-order') {
    const { position } = finding.facts.repaid
    const yearIn = (data: DecidedData) => data.events.find((e) => e.filing.position === position)?.year ?? null
    const [was, now] = [yearIn(before), yearIn(after)]
    if (was === now) return null
    const place = (year: string | null) => (year === null ? 'in no year' : `in ${year}`)
    // A year outside the accounts has no row, so its events are listed with the unplaced ones.
    const hasRow = now !== null && after.years.some((entry) => entry.year === now)
    return {
      text: `The loan repayment is now ${place(now)}. It was ${place(was)}.`,
      year: now ?? was,
      places: [hasRow ? 'year' : 'unplaced'],
      goTo: hasRow ? `See ${now}` : `See "${pageText.unplaced}"`,
    }
  }

  const year = finding.financialYears[0] ?? ''
  const entryIn = (data: DecidedData) => data.years.find((entry) => entry.year === year)
  const [was, now] = [entryIn(before), entryIn(after)]
  if (!was || !now) return null
  const revenue = compare(`${year} revenue`, was.revenue, now.revenue, formatMoney)
  const profit = compare(revenue === null ? `${year} profit` : 'Profit', was.profit, now.profit, (rupees) =>
    rupees < 0 ? `a loss of ${formatMoney(-rupees)}` : formatMoney(rupees),
  )
  const places: ChangePlace[] = []
  if (revenue !== null) places.push('revenue-chart')
  if (profit !== null) places.push('profit-chart')
  if (places.length === 0) return { text: `The ${year} figures shown stay the same.`, year: null, places, goTo: null }
  return { text: [revenue, profit].filter((text) => text !== null).join(' '), year, places, goTo: 'See the chart' }
}

function compare(
  name: string,
  was: YearEntry['revenue'],
  now: Figure | null,
  format: (rupees: number) => string,
): string | null {
  if (was?.rupees === now?.rupees) return null
  // A corrected or doubtful figure says so wherever it appears.
  const mark = ({ marks }: Figure) =>
    marks.includes('our-reading') ? ' (our reading)' : marks.includes('looks-wrong') ? ' (looks wrong)' : ''
  const show = (figure: Figure | null) => (figure ? `${format(figure.rupees)}${mark(figure)}` : 'not given')
  return `${name} is now ${show(now)}. It was ${show(was)}.`
}
