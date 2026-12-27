// Works out the size and place of every bar, so the components don't have to.
import { formatFiled, formatMoney } from '../format'
import type { Chart, ChartBar, DecidedData, Figure, YearEntry } from './types'

/** More years than this can't stand side by side and stay readable. */
const MOST_COLUMNS = 10

/** Revenue and profit get their own scales. Bars are never enlarged to make them easier to see. */
export function buildCharts({ years }: DecidedData): { revenue: Chart; profit: Chart } {
  return {
    revenue: buildChart(years, (year) => year.revenue, 'No revenue figure', formatRevenue),
    profit: buildChart(years, (year) => year.profit, 'No profit figure', formatProfit),
  }
}

function buildChart(
  years: readonly YearEntry[],
  pick: (year: YearEntry) => Figure | null,
  noFigure: string,
  format: (rupees: number) => string,
): Chart {
  const values = years.flatMap((year) => pick(year)?.rupees ?? [])
  const lowest = values.reduce((least, value) => Math.min(least, value), 0)
  const highest = values.reduce((most, value) => Math.max(most, value), 0)
  // With no range there is nothing to draw, so everything sits on zero.
  const range = highest - lowest || 1
  const place = (rupees: number) => ((rupees - lowest) / range) * 100
  const zero = place(0)

  const bars = years.map((entry): ChartBar => {
    const figure = pick(entry)
    if (!figure) {
      const valueText =
        entry.status === 'not-filed' ? 'No accounts' : entry.status === 'unreadable' ? "Can't be read" : noFigure
      return { year: entry.year, tone: 'none', from: zero, to: zero, below: false, valueText, notes: [], sources: [] }
    }
    const end = place(figure.rupees)
    return {
      year: entry.year,
      tone: toneOf(figure),
      from: Math.min(zero, end),
      to: Math.max(zero, end),
      below: figure.rupees < 0,
      valueText: format(figure.rupees),
      notes: notesFor(figure),
      sources: [{ position: figure.position, id: figure.id }],
    }
  })
  return { bars, zero, manyYears: years.length > MOST_COLUMNS, hasFigures: values.length > 0 }
}

function toneOf({ marks, rupees }: Figure): ChartBar['tone'] {
  if (marks.includes('our-reading')) return 'our-reading'
  if (marks.includes('looks-wrong')) return 'looks-wrong'
  return rupees < 0 ? 'loss' : 'normal'
}

function notesFor({ marks, filedValue, filedUnit }: Figure): string[] {
  const notes: string[] = []
  if (marks.includes('our-reading')) notes.push('Our reading')
  if (marks.includes('looks-wrong')) notes.push('Looks wrong')
  if (notes.length > 0 && filedUnit !== null) notes.push(`Filed as ${formatFiled(filedValue, filedUnit)}`)
  if (marks.includes('revised')) notes.push('Latest version')
  if (marks.includes('replaced-later')) notes.push('Replaced later')
  return notes
}

function formatRevenue(rupees: number): string {
  return formatMoney(rupees)
}

function formatProfit(rupees: number): string {
  return `${rupees < 0 ? 'Loss' : 'Profit'} ${formatMoney(Math.abs(rupees))}`
}
