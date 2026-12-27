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
  canDisagree: 'You can disagree with us. Pick another option and the whole page updates.',
  seeWhyOrChange: 'See why, or change it',
  seeWhy: 'See why',
  undo: 'Undo',
  redo: 'Redo',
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

/** Counts the findings and puts them in groups. Findings with a switch come first, in the order of the switches. */
export function groupFindings(story: Story, { switches }: DecidedData): FindingsOverview {
  const order = new Map(switches.map((s, index) => [s.id, index]))
  const place = ({ findingId }: Story['findings'][number]) => order.get(findingId) ?? switches.length
  const findings = [...story.findings].sort((a, b) => place(a) - place(b))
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

/** "1 of 3 choices set to as filed". Null when every switch uses our reading. */
export function shownAsFiled({ switches }: DecidedData): string | null {
  const off = switches.filter((s) => !s.on).length
  return off === 0 ? null : `${off} of ${switches.length} ${switches.length === 1 ? 'choice' : 'choices'} set to as filed`
}

/** Says what changed when one switch was flipped. Kept short, as it sits over the page on a phone. */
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
      text: `The loan repayment is now ${place(now)}.`,
      year: now ?? was,
      places: [hasRow ? 'year' : 'unplaced'],
      goTo: hasRow ? `See ${now}` : `See "${pageText.unplaced}"`,
    }
  }

  const year = finding.financialYears[0] ?? ''
  const entryIn = (data: DecidedData) => data.years.find((entry) => entry.year === year)
  const [was, now] = [entryIn(before), entryIn(after)]
  if (!was || !now) return null
  const revenue = was.revenue?.rupees !== now.revenue?.rupees
  const profit = was.profit?.rupees !== now.profit?.rupees
  const places: ChangePlace[] = []
  if (revenue) places.push('revenue-chart')
  if (profit) places.push('profit-chart')
  if (places.length === 0) return { text: `The ${year} figures shown stay the same.`, year: null, places, goTo: null }
  const main = revenue
    ? `${year} revenue is now ${show(now.revenue, formatMoney)}.${profit ? ' Profit changed too.' : ''}`
    : `${year} profit is now ${show(now.profit, (rupees) => (rupees < 0 ? `a loss of ${formatMoney(-rupees)}` : formatMoney(rupees)))}.`
  return { text: main, year, places, goTo: 'See the chart' }
}

/** A corrected or doubtful figure says so wherever it appears. */
function show(figure: Figure | null, format: (rupees: number) => string): string {
  if (!figure) return 'not given'
  const { marks, rupees } = figure
  const mark = marks.includes('our-reading') ? ' (our reading)' : marks.includes('looks-wrong') ? ' (looks wrong)' : ''
  return `${format(rupees)}${mark}`
}
