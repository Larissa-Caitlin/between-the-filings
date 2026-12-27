// Fixed text for the page, names for the switches, and what a flipped switch changed.
import { formatDate, formatMoney } from '../format'
import { UNIT_NAMES } from './narrate'
import { readUnit } from './normalise'
import type { ChangeMessage, DecidedData, Figure, Finding, LoadedFile, SwitchLabel, YearEntry } from './types'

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
} as const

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
    return { text: `The loan repayment is now ${place(now)}. It was ${place(was)}.`, year: now ?? was }
  }

  const year = finding.financialYears[0] ?? ''
  const entryIn = (data: DecidedData) => data.years.find((entry) => entry.year === year)
  const [was, now] = [entryIn(before), entryIn(after)]
  if (!was || !now) return null
  const changes = [
    compare(`${year} revenue`, was.revenue, now.revenue, formatMoney),
    compare('Profit', was.profit, now.profit, (rupees) => (rupees < 0 ? `a loss of ${formatMoney(-rupees)}` : formatMoney(rupees))),
  ].filter((text) => text !== null)
  return changes.length > 0 ? { text: changes.join(' '), year } : { text: `The ${year} figures shown stay the same.`, year: null }
}

function compare(
  name: string,
  was: YearEntry['revenue'],
  now: Figure | null,
  format: (rupees: number) => string,
): string | null {
  if (was?.rupees === now?.rupees) return null
  const show = (figure: Figure | null) => (figure ? format(figure.rupees) : 'not given')
  return `${name} is now ${show(now)}. It was ${show(was)}.`
}
