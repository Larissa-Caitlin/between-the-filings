import { describe, expect, it } from 'vitest'
import sampleText from '../public/samples/filings.json?raw'
import {
  applySwitches, buildCharts, createSourceReader, describeChange, groupFindings, labelSwitch, loadFile, questionsAsText,
  shownAsFiled, tellStory,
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
    expect(bar(profit, '2011-12')).toMatchObject({ valueText: 'Break-even', tone: 'normal' })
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
    expect(line({ [UNIT]: false })).toBe('1 of 3 choices set to as filed')
    expect(line({ [LOAN]: false })).toBe('1 of 3 choices set to as filed')
    expect(line({ [UNIT]: false, [REVISED]: false, [LOAN]: false })).toBe('3 of 3 choices set to as filed')
  })
  it('says what changed, both ways', () => {
    const change = (id: string) => {
      const [on, off] = [applySwitches(sample), applySwitches(sample, { [id]: false })]
      return [describeChange(sample, on, off, id), describeChange(sample, off, on, id)]
    }
    expect(change(UNIT)).toEqual([
      {
        text: '2023-24 revenue is now ₹8.91 lakh (looks wrong). Profit changed too.',
        year: '2023-24', places: ['revenue-chart', 'profit-chart'], goTo: 'See the chart',
      },
      {
        text: '2023-24 revenue is now ₹8.91 crore (our reading). Profit changed too.',
        year: '2023-24', places: ['revenue-chart', 'profit-chart'], goTo: 'See the chart',
      },
    ])
    expect(change(LOAN)).toEqual([
      { text: 'The loan repayment is now in 2019-20.', year: '2019-20', places: ['year'], goTo: 'See 2019-20' },
      { text: 'The loan repayment is now in no year.', year: '2019-20', places: ['unplaced'], goTo: 'See "Not placed in a year"' },
    ])
    expect(change(REVISED)[0]?.text).toContain('2021-22 revenue is now ₹4.03 crore. Profit changed too.')
    expect(describeChange(sample, applySwitches(sample), applySwitches(sample), 'nope')).toBeNull()
  })
})

describe('findings, limits and questions on the page', () => {
  const storyFor = (file: LoadedFile, choices: SwitchChoices = {}) => tellStory(file, applySwitches(file, choices))

  const overview = (file: LoadedFile) => groupFindings(storyFor(file), applySwitches(file))

  it('puts judgements in the order of the switches', () => {
    expect(overview(sample).groups[0]?.findings.map((f) => f.findingId)).toEqual([UNIT, REVISED, LOAN])
  })
  it('links the chart note to the finding that explains it', () => {
    const note = (file: LoadedFile, choices: SwitchChoices = {}) => storyFor(file, choices).chartNote
    expect(note(sample)).toMatchObject({ findingId: UNIT, canChange: true })
    expect(note(sample, { [UNIT]: false, [REVISED]: false })).toMatchObject({ findingId: UNIT, canChange: true })
    const doubtful = load(JSON.stringify({ filings: [accounts(2010, 500), accounts(2011, 1), accounts(2012, 900)] }))
    expect(note(doubtful)).toMatchObject({ findingId: 'suspicious-unit:2011-12', canChange: false })
    const revised = load(JSON.stringify({ filings: [accounts(2010, 10), accounts(2010, 12, 1, { id: 'B', filed: '2011-12-01' })] }))
    expect(note(revised, { 'revised-accounts:2010-11': false })).toMatchObject({ findingId: 'revised-accounts:2010-11', canChange: true })
  })
  it('counts and orders the findings', () => {
    const { title, link, groups } = overview(sample)
    expect(title).toBe('We found 12 things in these records')
    expect(link).toBe('See the 12 things we found in these records')
    expect(groups.map((g) => [g.title, g.count])).toEqual([
      ['Where we made a judgement', 3], ["What we couldn't fix", 2], ['What we fixed', 3], ['Good to know', 4],
    ])
  })
  it('uses the right words for one finding and for none', () => {
    const annualReturn = { id: 'R', form: 'Annual return', filed: '2011-11-20', financial_year: '2010-11', shareholders: 2 }
    const none = load(JSON.stringify({ filings: [accounts(2010, 10), annualReturn] }))
    expect(overview(none)).toEqual({ title: 'We found nothing to point out in these records', link: null, groups: [] })
    const one = load(JSON.stringify({ filings: [accounts(2010, 10), annualReturn, { id: 'X', form: 'Mystery', filed: '2011-11-21' }] }))
    expect(overview(one)).toMatchObject({ title: 'We found 1 thing in these records', link: 'See the 1 thing we found in these records' })
  })
  it('names the profit when only the profit changed', () => {
    const file = load(JSON.stringify({ filings: [accounts(2010, 10, 5), accounts(2010, 10, -3, { id: 'B', filed: '2011-12-01' })] }))
    const id = 'revised-accounts:2010-11'
    const [on, off] = [applySwitches(file), applySwitches(file, { [id]: false })]
    expect(describeChange(file, on, off, id)).toMatchObject({ text: '2010-11 profit is now ₹5 lakh.', places: ['profit-chart'] })
    expect(describeChange(file, off, on, id)?.text).toBe('2010-11 profit is now a loss of ₹3 lakh.')
  })
  it('gives the questions as numbered plain text', () => {
    const lines = questionsAsText(storyFor(sample)).split('\n')
    expect(lines).toHaveLength(6)
    expect(lines[0]).toBe('1. Were accounts filed for 2020-21? If so, can you share a copy?')
  })
  it('points to the unplaced list when the repayment falls outside the accounts years', () => {
    const loan = (id: string, form: string, filed: string): Rec => ({ id, form, filed, lender: 'B', amount_inr: 500000 })
    const file = load(JSON.stringify({ filings: [loan('P', 'Loan repaid', '2008-05-01'), loan('R', 'Loan registered', '2010-05-01'), accounts(2010, 10)] }))
    const on = applySwitches(file)
    const id = on.switches[0]!.id
    const off = applySwitches(file, { [id]: false })
    expect(describeChange(file, on, off, id)).toMatchObject({ year: '2008-09', places: ['unplaced'] })
    expect(tellStory(file, off).unplacedEvents.map((e) => e.sources[0]?.id)).toEqual(['P'])
  })

  const ids = [UNIT, REVISED, LOAN]
  const combinations = Array.from({ length: 8 }, (_, bits) => ids.map((_, i) => (bits & (1 << i)) === 0))
  it.each(combinations)('all parts of the page agree: unit %s, version %s, loan %s', (unit, revised, loan) => {
    const choices: Record<string, boolean> = { [UNIT]: unit, [REVISED]: revised, [LOAN]: loan }
    const data = applySwitches(sample, choices)
    const story = tellStory(sample, data)
    const { revenue, profit } = buildCharts(data)
    const text = (y: string) => story.years.find((entry) => entry.year === y)!
    const did = (id: string) => story.findings.find((f) => f.findingId === id)!.did.text

    expect(data.switches.map((s) => s.on)).toEqual([unit, revised, loan])
    // Unit: headline, both charts, note, year, finding and question.
    expect(story.headline.text).toContain(unit ? 'we corrected the unit on another' : 'the 2023-24 figures look wrong')
    expect([bar(revenue, '2023-24').tone, bar(profit, '2023-24').tone]).toEqual(Array(2).fill(unit ? 'our-reading' : 'looks-wrong'))
    expect(story.chartNote?.text).toContain(unit ? 'our correction' : 'look wrong')
    expect(text('2023-24').title).toBe(unit ? 'Revenue rose 39.7% (our reading)' : 'Figures that look wrong')
    expect(text('2023-24').sentences[0]?.text).toContain(unit ? '₹8.91 crore' : '₹8.91 lakh')
    expect(did(UNIT)).toContain(unit ? '₹8.91 crore, which fits' : 'as filed')
    expect(story.questions.find((q) => q.findingId === UNIT)?.text).toContain(unit ? 'We read the 2023-24 figures in crore' : 'were filed in lakh')
    // Version.
    expect(bar(revenue, '2021-22').valueText).toBe(revised ? '₹4.13 crore' : '₹4.03 crore')
    expect(text('2022-23').title).toBe(revised ? 'Revenue rose 54.5%' : 'Revenue rose 58.4%')
    expect(story.findings.every((f) => f.sources.length > 0)).toBe(true)
    expect(did(REVISED)).toContain(revised ? 'latest version' : 'first version')
    // Loan.
    expect(text('2019-20').events.map((e) => e.text)).toEqual(loan ? ['Loan of ₹1.2 crore registered'] : ['Loan of ₹1.2 crore repaid', 'Loan of ₹1.2 crore registered'])
    expect(story.unplacedEvents).toHaveLength(loan ? 1 : 0)
    // These never depend on a switch.
    expect(story.keyNumbers.map((k) => k.text)).toEqual(['₹11.25 crore', '₹1.02 crore', '2'])
    expect(groupFindings(story, data).title).toContain('12 things')
    expect(shownAsFiled(data) === null).toBe(unit && revised && loan)

    // Every flip from here says what changed and where, and flipping back gives the same page.
    for (const id of ids) {
      const flipped = { ...choices, [id]: !choices[id] }
      const after = applySwitches(sample, flipped)
      const change = describeChange(sample, data, after, id)
      expect(change?.places.length).toBeGreaterThan(0)
      expect(change?.goTo).not.toBeNull()
      expect(change?.text).not.toMatch(/undefined|null|NaN/)
      expect(applySwitches(sample, { ...flipped, [id]: choices[id]! })).toEqual(data)
    }
  })
})
