import { describe, expect, it } from 'vitest'
import sampleText from '../public/samples/filings.json?raw'
import {
  applySwitches, buildCharts, createSourceReader, describeChange, labelSwitch, loadFile, shownAsFiled, tellStory,
} from '../src/engine'
import type { Chart, LoadedFile, SwitchChoices } from '../src/engine'

type Rec = Record<string, unknown>
function load(text: string): LoadedFile {
  const file = loadFile(text)
  if (!file.ok) throw new Error(file.message)
  return file
}
const fy = (start: number) => `${start}-${String((start + 1) % 100).padStart(2, '0')}`
const accounts = (start: number, revenue: unknown, profit: unknown = 1, more: Rec = {}): Rec => ({
  id: `AC${start}`, form: 'Accounts', filed: `${start + 1}-10-30`, financial_year: fy(start), unit: 'lakhs', revenue, profit, ...more,
})
const chartsFor = (...filings: Rec[]) => buildCharts(applySwitches(load(JSON.stringify({ filings }))))
const bar = (chart: Chart, year: string) => chart.bars.find((b) => b.year === year)!
const size = (chart: Chart, year: string) => bar(chart, year).to - bar(chart, year).from

const sample = load(sampleText)
const UNIT = 'suspicious-unit:2023-24'
const REVISED = 'revised-accounts:2021-22'
const LOAN = 'loan-order:15-9'
const charts = (choices: SwitchChoices = {}) => buildCharts(applySwitches(sample, choices))

describe('charts for the sample file', () => {
  it('unit switch on', () => {
    const { revenue, profit } = charts()
    expect(revenue.bars.map((b) => b.valueText)).toEqual([
      '₹18.4 lakh', '₹96.4 lakh', '₹2.15 crore', '₹1.98 crore', 'No accounts', '₹4.13 crore', '₹6.38 crore', '₹8.91 crore', '₹11.25 crore',
    ])
    expect(profit.bars.map((b) => b.valueText)).toEqual([
      'Loss ₹3.1 lakh', 'Profit ₹4.1 lakh', 'Profit ₹18.2 lakh', 'Loss ₹22.6 lakh', 'No accounts', 'Profit ₹29.8 lakh',
      'Profit ₹54 lakh', 'Profit ₹77 lakh', 'Profit ₹1.02 crore',
    ])
    expect(revenue.zero).toBe(0)
    expect(size(revenue, '2024-25')).toBe(100)
    expect(size(revenue, '2023-24')).toBeCloseTo((8.91 / 11.246) * 100)
    for (const chart of [revenue, profit]) {
      expect(bar(chart, '2023-24').tone).toBe('our-reading')
      expect(bar(chart, '2023-24').notes[0]).toBe('Our reading')
    }
    expect(bar(revenue, '2023-24').notes).toEqual(['Our reading', 'Filed as 8.91 lakhs'])
    expect(bar(profit, '2023-24').notes).toEqual(['Our reading', 'Filed as 0.77 lakhs'])
    expect(bar(revenue, '2021-22').notes).toEqual(['Latest version'])
  })
  it('unit switch off', () => {
    const { revenue, profit } = charts({ [UNIT]: false })
    expect(bar(revenue, '2023-24')).toMatchObject({ tone: 'looks-wrong', valueText: '₹8.91 lakh', notes: ['Looks wrong', 'Filed as 8.91 lakhs'] })
    expect(bar(profit, '2023-24')).toMatchObject({ tone: 'looks-wrong', valueText: 'Profit ₹77,000' })
    // Never enlarged: under 1% of the tallest bar.
    expect(size(revenue, '2023-24')).toBeCloseTo((8.91 / 1124.6) * 100)
    const on = charts().revenue.bars.filter((b) => b.year !== '2023-24')
    expect(revenue.bars.filter((b) => b.year !== '2023-24')).toEqual(on)
  })
  it('puts losses below zero, on a scale of their own', () => {
    const { profit } = charts()
    const loss = bar(profit, '2019-20')
    expect(loss).toMatchObject({ below: true, tone: 'loss', from: 0, to: profit.zero })
    expect(profit.zero).toBeCloseTo((22.6 / (22.6 + 102.3)) * 100)
    expect(bar(profit, '2024-25')).toMatchObject({ below: false, from: profit.zero, to: 100 })
    expect(bar(profit, '2016-17').to).toBe(profit.zero)
  })
  it('leaves 2020-21 empty in both charts', () => {
    for (const chart of Object.values(charts())) {
      expect(bar(chart, '2020-21')).toEqual({
        year: '2020-21', tone: 'none', from: chart.zero, to: chart.zero, below: false, valueText: 'No accounts', notes: [], sources: [],
      })
    }
  })
  it('replaced version', () => {
    expect(bar(charts({ [REVISED]: false }).revenue, '2021-22')).toMatchObject({ valueText: '₹4.03 crore', notes: ['Replaced later'] })
  })
})

describe('charts for other files', () => {
  const inRange = (chart: Chart) => {
    for (const b of chart.bars) {
      expect(b.from).toBeGreaterThanOrEqual(0)
      expect(b.to).toBeLessThanOrEqual(100)
      expect(b.from).toBeLessThanOrEqual(b.to)
    }
  }
  it('a zero year', () => {
    const { revenue, profit } = chartsFor(accounts(2010, 10), accounts(2011, 0, 0), accounts(2012, 20))
    expect(size(revenue, '2011-12')).toBe(0)
    expect(bar(revenue, '2011-12').valueText).toBe('₹0')
    expect(bar(profit, '2011-12')).toMatchObject({ valueText: 'Profit ₹0', tone: 'normal' })
  })
  it('nothing but zeros', () => {
    const { revenue } = chartsFor(accounts(2010, 0, 0))
    expect(revenue).toMatchObject({ zero: 0, bars: [{ from: 0, to: 0 }] })
  })
  it('one year, with a profit or a loss', () => {
    expect(size(chartsFor(accounts(2010, 10)).revenue, '2010-11')).toBe(100)
    expect(chartsFor(accounts(2010, 10, -4)).profit).toMatchObject({ zero: 100, bars: [{ from: 0, to: 100, below: true }] })
  })
  it('40 years, some with losses', () => {
    const { revenue, profit } = chartsFor(...Array.from({ length: 40 }, (_, i) => accounts(1980 + i, 10 + i, i % 3 === 0 ? -i : i)))
    expect(revenue.bars).toHaveLength(40)
    expect(revenue.manyYears).toBe(true)
    inRange(revenue)
    inRange(profit)
    expect(charts().revenue.manyYears).toBe(false)
  })
  it('no accounts, unreadable accounts and a missing figure', () => {
    expect(chartsFor({ id: 'D', form: 'Director joined', filed: '2010-05-01' }).revenue.bars).toEqual([])
    const { revenue, profit } = chartsFor(accounts(2010, 10), accounts(2011, 'x'), accounts(2012, null, 2))
    expect(revenue.bars.map((b) => b.valueText)).toEqual(['₹10 lakh', "Can't be read", 'No revenue figure'])
    expect(bar(profit, '2012-13').valueText).toBe('Profit ₹2 lakh')
  })
})

describe('where a figure came from', () => {
  const read = (id: string, choices: SwitchChoices = {}) => {
    const filing = sample.filings.find((f) => f.id === id)!
    const [source] = createSourceReader(sample, applySwitches(sample, choices)).read([filing])
    return { title: source!.title, ...Object.fromEntries(source!.rows.map((r) => [r.label, r.value])) }
  }
  it('gives the filed value, unit, ID and date', () => {
    expect(read('S1239')).toEqual({
      title: 'Accounts for 2023-24', 'Filing ID': 'S1239', 'Filed on': '30 Oct 2024',
      Revenue: 'Filed as 8.91 lakhs, shown as ₹8.91 crore. We read it in crore. This is our reading.',
      Profit: 'Filed as 0.77 lakhs, shown as ₹77 lakh. We read it in crore. This is our reading.',
      'Place in the file': 'Record 18',
    })
    expect(read('S1239', { [UNIT]: false })).toMatchObject({ Revenue: 'Filed as 8.91 lakhs, shown as ₹8.91 lakh. It looks wrong.' })
    expect(read('S1014')).toMatchObject({ Revenue: 'Filed as 18,40,000 rupees, shown as ₹18.4 lakh' })
  })
  it('keeps the date as written, and covers other forms', () => {
    expect(read('S1081')['Filed on' as never]).toBe('29 Oct 2019, written as 29/10/2019')
    expect(read('S1171')).toMatchObject({ Version: 'The latest version', 'Note in the filing': 'Revised' })
    expect(read('S1190')).toMatchObject({ title: 'Loan repaid', Lender: 'Sample Bank', 'Loan amount': 'Filed as 1,20,00,000 rupees, shown as ₹1.2 crore' })
  })
  it('names the button', () => {
    const { label } = createSourceReader(sample, applySwitches(sample))
    const refs = tellStory(sample, applySwitches(sample)).headline.sources
    expect(label(refs)).toBe('Based on 6 filings')
    expect(label(refs.slice(0, 1))).toBe('Source: S1014')
    expect(label(refs.slice(0, 2))).toBe('Sources: S1014, S1266')
  })
  it('copes with skipped records, bad dates and unknown units', () => {
    const file = load(JSON.stringify({ filings: [accounts(2010, 'x'), accounts(2011, 5, 1, { unit: 'millions', filed: '31/02/2012' }), null] }))
    const all = createSourceReader(file, applySwitches(file)).read(file.findings.flatMap((f) => f.filings))
    const text = JSON.stringify(all)
    expect(text).toContain("We couldn't use this record.")
    expect(text).toContain('Can\'t be read: \\"31/02/2012\\"')
    expect(text).toContain('We can\'t convert it.')
    expect(text).not.toMatch(/undefined|NaN|"null"/)
  })
})

describe('switch wording', () => {
  const finding = (id: string) => sample.findings.find((f) => f.id === id)!
  it('names both choices', () => {
    expect([UNIT, REVISED, LOAN].map((id) => labelSwitch(finding(id)))).toEqual([
      { id: UNIT, title: 'Unit for the 2023-24 figures', on: 'Our reading: crore', off: 'As filed: lakh' },
      { id: REVISED, title: 'Version of the 2021-22 accounts', on: 'Latest version', off: 'First version' },
      { id: LOAN, title: 'Loan repayment date', on: 'Our reading: unclear', off: 'As filed: 30 Jun 2019' },
    ])
    expect(labelSwitch(finding('mixed-units'))).toBeNull()
  })
  it('counts what is shown as filed', () => {
    const line = (choices: SwitchChoices) => shownAsFiled(applySwitches(sample, choices))
    expect(line({})).toBeNull()
    expect(line({ [UNIT]: false })).toBe('1 of 3 figures shown as filed')
    expect(line({ [LOAN]: false })).toBe('Loan repayment date shown as filed')
    expect(line({ [UNIT]: false, [REVISED]: false, [LOAN]: false })).toBe('2 of 3 figures shown as filed, loan repayment date shown as filed')
  })
  it('says what changed, both ways', () => {
    const change = (id: string) => {
      const [on, off] = [applySwitches(sample), applySwitches(sample, { [id]: false })]
      return [describeChange(sample, on, off, id), describeChange(sample, off, on, id)]
    }
    expect(change(UNIT)).toEqual([
      { text: '2023-24 revenue is now ₹8.91 lakh. It was ₹8.91 crore. Profit is now ₹77,000. It was ₹77 lakh.', year: '2023-24' },
      { text: '2023-24 revenue is now ₹8.91 crore. It was ₹8.91 lakh. Profit is now ₹77 lakh. It was ₹77,000.', year: '2023-24' },
    ])
    expect(change(LOAN)).toEqual([
      { text: 'The loan repayment is now in 2019-20. It was in no year.', year: '2019-20' },
      { text: 'The loan repayment is now in no year. It was in 2019-20.', year: '2019-20' },
    ])
    expect(change(REVISED)[0]?.text).toContain('2021-22 revenue is now ₹4.03 crore. It was ₹4.13 crore.')
    expect(describeChange(sample, applySwitches(sample), applySwitches(sample), 'nope')).toBeNull()
  })
})
