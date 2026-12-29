// Holds the fixed text of the page, and names the groups, switches and changes.
import { formatCount, formatDate, formatMoney } from '../format'
import { tidySpaces, versionOrder } from './filings'
import { BREAK_EVEN, UNIT_NAMES } from './narrate'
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
  SkippedNotice,
  Story,
  SwitchLabel,
  YearsOverview,
} from './types'

export const pageText = {
  loading: 'Reading the filings',
  loadFailed: "We couldn't open the filings.",
  loadFailedNext: 'Check your connection, then try again.',
  openFailed: "We couldn't open that file.",
  openFailedNext: 'It may have been moved or changed. Choose it again.',
  showFailed: "We couldn't show this file.",
  showFailedNext: 'Something in it went wrong on our side. Choose another file.',
  manyFiles: 'Please drop one file at a time.',
  tryAgain: 'Try again',
  backToOriginal: 'Go back to the original',
  anotherFile: 'Try another file',
  chooseFile: 'Choose a .json file',
  orDrop: 'or drop one here',
  staysHere: 'Your file stays in your browser. Nothing is uploaded.',
  samples: 'Or try a sample',
  noCompany: 'No company name in the file',
  about: "This page explains a company's MCA filings, the records it sends to India's Ministry of Corporate Affairs.",
  wholeNote: 'Show the whole note',
  shortNote: 'Show less',
  directors: 'Directors on record',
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
  previousYear: 'Previous year',
  nextYear: 'Next year',
  asItWasFiled: 'As it was filed',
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

/** Sample files, in the public/samples folder. */
export const samples = [
  { name: 'Original', file: 'filings.json' },
  { name: 'Empty', file: 'empty.json' },
  { name: 'Broken', file: 'broken.json' },
  { name: 'Very long', file: 'very-long.json' },
] as const

const LATEST_YEARS = 10
/** A huge file could otherwise make a list so long that the browser stops responding. */
const MOST_IN_A_LIST = 200

/** The start of a very long list, and how many are left out. */
export function limitList<T>(items: readonly T[]): { shown: readonly T[]; more: string | null } {
  const left = items.length - MOST_IN_A_LIST
  return left > 0 ? { shown: items.slice(0, MOST_IN_A_LIST), more: `and ${formatCount(left)} more, not listed here` } : { shown: items, more: null }
}

/** Keeps a long history short: the latest years first, the rest on request. */
export function foldYears({ years }: Story): YearsOverview {
  if (years.length <= LATEST_YEARS) return { earlier: [], latest: years, showAll: null }
  return { earlier: years.slice(0, -LATEST_YEARS), latest: years.slice(-LATEST_YEARS), showAll: `Show all ${formatCount(years.length)} years` }
}

/** Accounts with one of these problems have no figures we can place in a year. */
const NO_FIGURES = new Set(['missing-unit', 'unknown-unit', 'amount-too-large', 'no-figures', 'invalid-financial-year'])

/** For the top of the page, when some records were left out, or some accounts can't be read. */
export function skippedNotice({ findings, filings }: LoadedFile): SkippedNotice | null {
  const accounts = new Set(filings.filter((filing) => filing.kind === 'accounts').map((filing) => filing.position))
  const unreadable = findings.filter((finding) => finding.type === 'unreadable')
  const skipped = unreadable.filter((finding) => finding.facts.skipped)
  const noFigures = unreadable.filter(
    ({ facts, filings: [record] }) =>
      !facts.skipped && accounts.has(record?.position ?? NaN) && facts.problems.some(({ code }) => NO_FIGURES.has(code)),
  )
  const all = [...skipped, ...noFigures]
  const [first] = all
  if (!first) return null
  const parts: string[] = []
  if (skipped.length > 0) {
    const one = skipped.length === 1
    parts.push(`We couldn't read ${formatCount(skipped.length)} ${one ? 'record' : 'records'} in this file, so ${one ? "it isn't" : "they aren't"} in the story.`)
  }
  if (noFigures.length > 0) {
    const one = noFigures.length === 1
    parts.push(`We couldn't use the figures in ${formatCount(noFigures.length)} accounts ${one ? 'filing' : 'filings'}, so ${one ? 'its' : 'their'} revenue and profit aren't in the story.`)
  }
  return { text: parts.join(' '), link: all.length === 1 ? 'See which one' : 'See which ones', findingId: first.id }
}

/** The name of the browser tab. A very long company name is cut short. */
export function tabTitle(company: string | null): string {
  const name = tidySpaces(company ?? '')
  const site = 'Company filings story'
  if (name === '') return site
  const letters = Array.from(name.slice(0, 200))
  return `${letters.length > 80 ? `${letters.slice(0, 80).join('')}…` : name} | ${site}`
}

/** Tells screen readers that a new file is on the page. */
export function describeFile({ company }: LoadedFile): string {
  return `Now showing ${company ?? 'a file with no company name'}.`
}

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
    case 'revised-accounts': {
      const order = versionOrder(finding.facts.versions)
      return {
        id: finding.id,
        title: `Version of the ${year} accounts`,
        on: order === 'by-date' || order === 'by-note' ? 'Latest version' : 'Listed last',
        off: order === 'all-unclear' ? 'Listed first' : 'First version',
      }
    }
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
    : `${year} profit is now ${show(now.profit, showProfit)}.`
  return { text: main, year, places, goTo: 'See the chart' }
}

function showProfit(rupees: number): string {
  if (rupees === 0) return BREAK_EVEN.toLowerCase()
  return rupees < 0 ? `a loss of ${formatMoney(-rupees)}` : formatMoney(rupees)
}

/** A corrected or doubtful figure says so wherever it appears. */
function show(figure: Figure | null, format: (rupees: number) => string): string {
  if (!figure) return 'not given'
  const { marks, rupees } = figure
  const mark = marks.includes('our-reading') ? ' (our reading)' : marks.includes('looks-wrong') ? ' (looks wrong)' : marks.includes('unchecked') ? " (can't be checked)" : ''
  return `${format(rupees)}${mark}`
}
