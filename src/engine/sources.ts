// Says what each filing gave: the filed value, unit, ID and date.
import { formatCount, formatDate, formatFiled, formatMoney } from '../format'
import { BREAK_EVEN, UNIT_NAMES, figuresByFiling } from './narrate'
import { compareText, financialYearOf, startYear } from './filings'
import { quote, readUnit } from './normalise'
import type { DecidedData, Figure, FiledDate, Filing, FilingRef, FilingSource, LoadedFile, Money } from './types'

export interface SourceReader {
  /** A short name for the button: "Source: A12" or "Based on 6 filings". */
  label: (refs: readonly FilingRef[]) => string
  /** Financial year order. An event goes by its filed date. Records with no year come last. */
  order: (refs: readonly FilingRef[]) => FilingRef[]
  /** What each filing says. */
  read: (refs: readonly FilingRef[]) => FilingSource[]
}

/** Prepares the lookups once, so each text can be explained quickly. */
export function createSourceReader(file: LoadedFile, data: DecidedData): SourceReader {
  const filings = new Map(file.filings.map((filing) => [filing.position, filing]))
  const shown = figuresByFiling(data)
  const place = (ref: FilingRef) => {
    const filing = filings.get(ref.position)
    const iso = filing?.filed.iso ?? null
    return { year: (filing && startYear(filing)) ?? (iso === null ? Infinity : financialYearOf(iso)), iso: iso ?? '~' }
  }
  const order = (refs: readonly FilingRef[]) =>
    refs
      .map((ref) => ({ ref, ...place(ref) }))
      .sort((a, b) => (a.year === b.year ? 0 : a.year - b.year) || compareText(a.iso, b.iso) || a.ref.position - b.ref.position)
      .map(({ ref }) => ref)
  return {
    order,
    label: (refs) => {
      if (refs.length > 3) return `Based on ${formatCount(refs.length)} filings`
      // Records that share an ID are named once.
      const counts = new Map<string, number>()
      for (const ref of order(refs)) {
        const name = ref.id ?? `record ${ref.position}`
        counts.set(name, (counts.get(name) ?? 0) + 1)
      }
      const names = [...counts].map(([name, count]) => (count === 1 ? name : `${name} (${count} records)`))
      return `${names.length === 1 ? 'Source' : 'Sources'}: ${names.join(', ')}`
    },
    read: (refs) => refs.map((ref) => explain(ref, filings.get(ref.position), shown.get(ref.position))),
  }
}

function explain(
  ref: FilingRef,
  filing: Filing | undefined,
  shown: { revenue: Figure | null; profit: Figure | null } | undefined,
): FilingSource {
  const place = { label: 'Place in the file', value: `Record ${ref.position}` }
  if (!filing) {
    return {
      position: ref.position,
      title: ref.id ?? `Record ${ref.position}`,
      rows: [{ label: 'Status', value: "We couldn't use this record." }, place],
    }
  }

  const rows: FilingSource['rows'] = []
  const add = (label: string, value: string | null) => {
    if (value !== null && value !== '') rows.push({ label, value })
  }
  add('Filing ID', filing.id)
  add('Filed on', filedOn(filing.filed))
  add('Revenue', filing.revenue && accountsFigure(filing.revenue, shown?.revenue ?? null))
  add('Profit', filing.profit && accountsFigure(filing.profit, shown?.profit ?? null))
  add('Version', versionOf(shown?.revenue ?? shown?.profit ?? null))
  add('Capital', rupeesFigure(filing.capital))
  add('Amount raised', rupeesFigure(filing.raised))
  add('Loan amount', rupeesFigure(filing.amount))
  add('Lender', filing.lender)
  add('Shares', filing.shares === null ? null : formatCount(filing.shares))
  add('Shareholders', filing.shareholders === null ? null : formatCount(filing.shareholders))
  add('Director', filing.name)
  add('Directors', filing.directors && filing.directors.join(', '))
  add('Note in the filing', filing.note)
  rows.push(place)

  const year = filing.financialYear ? ` for ${filing.financialYear.filedText.trim()}` : ''
  return { position: ref.position, title: `${filing.form.trim()}${year}`, rows }
}

function filedOn({ filedText, iso }: FiledDate): string {
  if (iso !== null) {
    const date = formatDate(iso)
    return filedText !== null && filedText.trim() !== iso ? `${date}, written as ${filedText.trim()}` : date
  }
  return filedText === null || filedText.trim() === '' ? 'No date given' : `Can't be read: ${quote(filedText)}`
}

function accountsFigure(money: Money, figure: Figure | null): string {
  const { filedValue, filedUnit } = money
  const known = filedUnit === null ? null : readUnit(filedUnit)
  const unit = filedUnit === null || filedUnit.trim() === '' ? 'with no unit' : known === null ? quote(filedUnit) : filedUnit
  const filed = `Filed as ${formatFiled(filedValue, unit)}`
  if (!figure) return `${filed}. We can't convert it.`
  const amount = `shown as ${money.field === 'profit' && figure.rupees === 0 ? BREAK_EVEN.toLowerCase() : formatMoney(figure.rupees)}`
  if (figure.marks.includes('our-reading')) return `${filed}, ${amount}. We read it in ${UNIT_NAMES[figure.unit]}. This is our reading.`
  if (figure.marks.includes('unchecked')) return `${filed}, ${amount}. We can't check its unit.`
  return figure.marks.includes('looks-wrong') ? `${filed}, ${amount}. It looks wrong.` : `${filed}, ${amount}`
}

function versionOf(figure: Figure | null): string | null {
  if (figure?.marks.includes('revised')) return 'The latest version'
  if (figure?.marks.includes('listed-last')) return 'Listed last. Another version has the same date.'
  if (figure?.marks.includes('listed-earlier')) return 'Listed earlier. Another version has the same date.'
  return figure?.marks.includes('replaced-later') ? 'An earlier version, replaced later' : null
}

function rupeesFigure(money: Money | null): string | null {
  if (!money) return null
  const filed = `Filed as ${formatFiled(money.filedValue, 'rupees')}`
  return money.rupees === null ? `${filed}. We can't convert it.` : `${filed}, shown as ${formatMoney(money.rupees)}`
}
