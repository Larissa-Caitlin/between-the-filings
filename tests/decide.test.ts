import { describe, expect, it } from 'vitest'
import sampleText from '../public/samples/filings.json?raw'
import { applySwitches, loadFile } from '../src/engine'
import type { DecidedData, LoadedFile } from '../src/engine'

type Rec = Record<string, unknown>

function load(text: string): LoadedFile {
  const file = loadFile(text)
  if (!file.ok) throw new Error(file.message)
  return file
}
const loadRecords = (...filings: unknown[]) => load(JSON.stringify({ filings }))
const yearOf = (data: DecidedData, year: string) => {
  const entry = data.years.find((y) => y.year === year)
  if (!entry) throw new Error(`No ${year}`)
  return entry
}
const figures = (data: DecidedData, year: string) => {
  const { revenue, profit } = yearOf(data, year)
  return [revenue?.rupees, profit?.rupees]
}
const change = (data: DecidedData, year: string) => {
  const { percent, reason } = yearOf(data, year).revenueChange
  return percent ?? reason
}
const eventYear = (data: DecidedData, id: string) => data.events.find((e) => e.filing.id === id)?.year

const fy = (start: number) => `${start}-${String((start + 1) % 100).padStart(2, '0')}`
const accounts = (start: number, revenue: unknown, more: Rec = {}): Rec => ({
  id: `AC${start}`, form: 'Accounts', filed: `${start + 1}-10-30`, financial_year: fy(start),
  unit: 'lakhs', revenue, profit: 1, ...more,
})
const loan = (id: string, form: string, filed: string, amount: number): Rec => ({
  id, form, filed, lender: 'Bank', amount_inr: amount,
})

const sample = load(sampleText)
const UNIT = 'suspicious-unit:2023-24'
const REVISED = 'revised-accounts:2021-22'
const LOAN = 'loan-order:15-9'

describe('the sample file, all switches on', () => {
  const data = applySwitches(sample)

  it('offers exactly three switches in order', () => {
    expect(data.switches.map((s) => [s.id, s.type, s.on, s.largestChange])).toEqual([
      [UNIT, 'suspicious-unit', true, 88209000],
      [REVISED, 'revised-accounts', true, 1000000],
      [LOAN, 'loan-order', true, 0],
    ])
    expect(data.noSwitch).toEqual([])
  })
  it('has 9 years, with only 2020-21 not filed', () => {
    expect(data.years.map((y) => [y.year, y.status])).toEqual([
      ['2016-17', 'filed'], ['2017-18', 'filed'], ['2018-19', 'filed'], ['2019-20', 'filed'], ['2020-21', 'not-filed'],
      ['2021-22', 'filed'], ['2022-23', 'filed'], ['2023-24', 'filed'], ['2024-25', 'filed'],
    ])
    expect(yearOf(data, '2020-21')).toMatchObject({ revenue: null, profit: null, isLoss: null, unusedVersions: [] })
  })
  it('uses our reading for 2023-24 and keeps what was filed', () => {
    expect(figures(data, '2023-24')).toEqual([89100000, 7700000])
    const { revenue, profit } = yearOf(data, '2023-24')
    expect(revenue).toEqual({
      position: 18, id: 'S1239', rupees: 89100000, unit: 'crores', filedValue: 8.91, filedUnit: 'lakhs',
      filed: { filedText: '2024-10-30', iso: '2024-10-30' }, marks: ['our-reading'],
    })
    expect(profit?.marks).toEqual(['our-reading'])
  })
  it('uses the latest version for 2021-22 and keeps the other', () => {
    expect(figures(data, '2021-22')).toEqual([41290000, 2980000])
    const { revenue, unusedVersions } = yearOf(data, '2021-22')
    expect(revenue).toMatchObject({ id: 'S1171', marks: ['revised'] })
    expect(yearOf(data, '2021-22').profit?.marks).toEqual(['revised'])
    expect(unusedVersions.map((v) => [v.id, v.revenue?.rupees, v.profit?.rupees])).toEqual([['S1166', 40290000, 3150000]])
    expect(unusedVersions[0]?.revenue?.marks).toEqual(['replaced-later'])
  })
  it('marks no other figure', () => {
    const marked = data.years.filter((y) => y.revenue?.marks.length || y.profit?.marks.length).map((y) => y.year)
    expect(marked).toEqual(['2021-22', '2023-24'])
  })
  it('gives the revenue change or the reason there is none', () => {
    expect(data.years.map((y) => change(data, y.year))).toEqual([
      'first-year', 'previous-year-short', 122.7, -7.6, 'no-figures', 'previous-year-missing', 54.5, 39.7, 26.2,
    ])
  })
  it('marks changes that rest on a corrected or revised figure', () => {
    expect(yearOf(data, '2024-25').revenueChange.marks).toEqual(['our-reading'])
    expect(yearOf(data, '2022-23').revenueChange.marks).toEqual(['revised'])
    expect(yearOf(data, '2018-19').revenueChange.marks).toEqual([])
  })
  it('puts events in their years', () => {
    expect(data.events.map((e) => [e.filing.id, e.year, e.outsideAccountsYears])).toEqual([
      ['S1001', '2016-17', false], ['S1077', '2018-19', false], ['S1102', '2019-20', false],
      ['S1130', '2020-21', false], ['S1131', '2020-21', false],
    ])
    expect(data.unplacedEvents.map((e) => [e.filing.id, e.reason])).toEqual([['S1190', 'date-unclear']])
  })
  it('gives the totals', () => {
    expect(data.totals.latest).toMatchObject({ year: '2024-25', revenue: { rupees: 112460000 }, profit: { rupees: 10230000 } })
    expect(data.totals.lossYears).toEqual(['2016-17', '2019-20'])
    expect(data.totals.directors).toEqual({
      names: ['Meera Joshi', 'Farah Khan'], lastFiling: { position: 12, id: 'S1131', date: '2020-12-02' },
      mayBeIncomplete: false, undated: [],
    })
  })
  it('takes shareholders from the annual returns', () => {
    expect(data.years.map((y) => y.shareholders?.count ?? null)).toEqual([2, 2, null, null, null, null, 5, null, null])
  })
})

describe('the sample file, switches off', () => {
  it('unit off', () => {
    const data = applySwitches(sample, { [UNIT]: false })
    expect(figures(data, '2023-24')).toEqual([891000, 77000])
    expect(yearOf(data, '2023-24').revenue?.marks).toEqual(['looks-wrong'])
    expect(yearOf(data, '2023-24').profit?.marks).toEqual(['looks-wrong'])
    expect(change(data, '2023-24')).toBe(-98.6)
    expect(change(data, '2024-25')).toBe(12521.8)
  })
  it('revised off', () => {
    const data = applySwitches(sample, { [REVISED]: false })
    expect(figures(data, '2021-22')).toEqual([40290000, 3150000])
    const { revenue, profit, unusedVersions } = yearOf(data, '2021-22')
    expect([revenue?.marks, profit?.marks]).toEqual([['replaced-later'], ['replaced-later']])
    expect(unusedVersions.map((v) => [v.id, v.revenue?.marks, v.profit?.marks])).toEqual([['S1171', ['revised'], ['revised']]])
    expect(yearOf(data, '2022-23').revenueChange.marks).toEqual(['replaced-later'])
    expect(change(data, '2022-23')).toBe(58.4)
  })
  it('loan off', () => {
    const data = applySwitches(sample, { [LOAN]: false })
    expect(eventYear(data, 'S1190')).toBe('2019-20')
    expect(data.unplacedEvents).toEqual([])
  })
  it('works for all 8 combinations, changes no input and always offers the same switches', () => {
    const before = structuredClone(sample)
    const seen = new Set<string>()
    for (let bits = 0; bits < 8; bits++) {
      const [unit, revised, order] = [(bits & 1) === 0, (bits & 2) === 0, (bits & 4) === 0]
      const choices = Object.freeze({ [UNIT]: unit, [REVISED]: revised, [LOAN]: order })
      const data = applySwitches(sample, choices)
      expect(data.switches.map((s) => [s.id, s.on])).toEqual([[UNIT, unit], [REVISED, revised], [LOAN, order]])
      expect(figures(data, '2023-24')).toEqual(unit ? [89100000, 7700000] : [891000, 77000])
      expect(figures(data, '2021-22')).toEqual(revised ? [41290000, 2980000] : [40290000, 3150000])
      expect(eventYear(data, 'S1190')).toBe(order ? undefined : '2019-20')
      expect(applySwitches(sample, choices)).toEqual(data)
      seen.add(JSON.stringify(data))
    }
    expect(seen.size).toBe(8)
    expect(sample).toEqual(before)
  })
  it("ignores choices for switches that don't exist", () => {
    const choices = { nope: false, duplicate: false, 'duplicate:7': false, 'mixed-units': false }
    expect(applySwitches(sample, choices)).toEqual(applySwitches(sample))
  })
})

describe('more than three judgement calls', () => {
  const file = loadRecords(
    loan('P', 'Loan repaid', '2010-06-01', 7), loan('L', 'Loan registered', '2011-06-01', 7),
    accounts(2010, 500), accounts(2011, 510), accounts(2011, 511, { id: 'R1', filed: '2012-12-01' }),
    accounts(2012, 5.2), accounts(2013, 530), accounts(2013, 580, { id: 'R2', filed: '2014-12-01' }),
    accounts(2014, 540), accounts(2014, 560, { id: 'R3', filed: '2015-12-01' }),
  )
  const small = 'revised-accounts:2011-12'
  const loanOrder = 'loan-order:1-2'

  it('offers the three largest and applies our reading to the rest', () => {
    const data = applySwitches(file)
    expect(data.switches.map((s) => s.id)).toEqual([
      'suspicious-unit:2012-13', 'revised-accounts:2013-14', 'revised-accounts:2014-15',
    ])
    expect(data.noSwitch).toEqual([small, loanOrder])
    expect(yearOf(data, '2011-12').revenue?.id).toBe('R1')
    expect(data.unplacedEvents.map((e) => e.filing.id)).toEqual(['P'])
  })
  it('ignores a choice for one that was not offered', () => {
    expect(applySwitches(file, { [small]: false, [loanOrder]: false })).toEqual(applySwitches(file))
  })
  it('keeps the order of the findings when changes are equal', () => {
    const equal = loadRecords(...[2010, 2011, 2012, 2013].flatMap((start) => [
      accounts(start, 100), accounts(start, 110, { id: `R${start}`, filed: `${start + 1}-12-01` }),
    ]))
    expect(applySwitches(equal).switches.map((s) => s.id)).toEqual([2010, 2011, 2012].map((s) => `revised-accounts:${fy(s)}`))
  })
})

describe('units', () => {
  it('corrects only the filing the problem was found in, even when another version is shown', () => {
    const file = loadRecords(
      accounts(2010, 500), accounts(2011, 510), accounts(2011, 5.2, { id: 'R', filed: '2012-12-01' }), accounts(2012, 520),
    )
    const on = yearOf(applySwitches(file), '2011-12')
    expect(on.revenue).toMatchObject({ id: 'R', rupees: 52000000, marks: ['our-reading', 'revised'] })
    const off = yearOf(applySwitches(file, { 'revised-accounts:2011-12': false }), '2011-12')
    expect(off.revenue).toMatchObject({ id: 'AC2011', rupees: 51000000, marks: ['replaced-later'] })
    expect(off.unusedVersions[0]?.revenue).toMatchObject({ rupees: 52000000, marks: ['our-reading', 'revised'] })
  })
  it('marks a figure as looking wrong when no unit fits, and offers no switch', () => {
    const data = applySwitches(loadRecords(accounts(2010, 1000), accounts(2011, 1), accounts(2012, 1000)))
    expect(data.switches).toEqual([])
    expect(yearOf(data, '2011-12').revenue).toMatchObject({ rupees: 100000, marks: ['looks-wrong'] })
  })
})

describe('version marks', () => {
  const three = loadRecords(
    accounts(2010, 100), accounts(2010, 110, { id: 'B', filed: '2011-11-15' }), accounts(2010, 120, { id: 'C', filed: '2011-12-15' }),
    accounts(2011, 130), accounts(2011, 140, { id: 'D', filed: '2012-12-15' }),
  )
  const marksOf = (data: DecidedData) => data.years.flatMap((y) =>
    [y, ...y.unusedVersions].flatMap((v) => [v.revenue, v.profit]).map((f) => ({ id: f?.id, marks: f?.marks ?? [] })))

  it('never puts both marks on one figure, in any combination', () => {
    for (const file of [sample, three]) {
      const ids = applySwitches(file).switches.map((s) => s.id)
      for (let bits = 0; bits < 2 ** ids.length; bits++) {
        const data = applySwitches(file, Object.fromEntries(ids.map((id, i) => [id, (bits & (1 << i)) === 0])))
        for (const { marks } of marksOf(data)) {
          expect(marks.includes('revised') && marks.includes('replaced-later')).toBe(false)
        }
      }
    }
  })
  it('marks only the latest of three versions as revised, whichever is shown', () => {
    for (const on of [true, false]) {
      const [first] = applySwitches(three, { 'revised-accounts:2010-11': on }).years
      const versions = [first!, ...first!.unusedVersions].map((v) => [v.revenue?.id, v.revenue?.marks])
      expect(Object.fromEntries(versions)).toEqual({ AC2010: ['replaced-later'], B: ['replaced-later'], C: ['revised'] })
    }
  })
})

describe('years', () => {
  it('calls a year unreadable when its accounts were skipped or have no usable figures', () => {
    const data = applySwitches(loadRecords(
      accounts(2010, 10), accounts(2011, 'x'), accounts(2012, 12, { unit: 'millions' }), accounts(2013, 13),
    ))
    expect(data.years.map((y) => y.status)).toEqual(['filed', 'unreadable', 'unreadable', 'filed'])
    expect(change(data, '2011-12')).toBe('no-figures')
    expect(change(data, '2013-14')).toBe('previous-year-unreadable')
  })
  it('includes a skipped last year', () => {
    expect(applySwitches(loadRecords(accounts(2010, 10), accounts(2011, 'x'))).years).toHaveLength(2)
  })
  it.each([[0], [-5]])('gives no change after revenue of %d', (revenue) => {
    const data = applySwitches(loadRecords(accounts(2010, revenue), accounts(2011, 10)))
    expect(change(data, '2011-12')).toBe('previous-revenue-not-positive')
  })
  it('keeps a year with only one figure', () => {
    const data = applySwitches(loadRecords(accounts(2010, 10, { profit: null }), accounts(2011, null, { profit: -1 })))
    expect(data.years.map((y) => [y.status, y.isLoss])).toEqual([['filed', null], ['filed', true]])
  })
})

describe('events and directors', () => {
  const joined = (id: string, filed: unknown, name = 'New Person') => ({ id, form: 'Director joined', filed, name })

  it('splits years between 31 March and 1 April', () => {
    const data = applySwitches(loadRecords(accounts(2010, 1), accounts(2011, 1), joined('A', '2011-03-31'), joined('B', '2011-04-01')))
    expect([eventYear(data, 'A'), eventYear(data, 'B')]).toEqual(['2010-11', '2011-12'])
  })
  it('keeps an event outside the accounts years and says so', () => {
    const data = applySwitches(loadRecords(accounts(2010, 1), joined('A', '2015-05-01')))
    expect(data.events).toMatchObject([{ filing: { id: 'A' }, year: '2015-16', outsideAccountsYears: true }])
  })
  it('lists a duplicate once, an undated event separately, and keeps unknown forms', () => {
    const data = applySwitches(loadRecords(
      accounts(2010, 1), joined('A', '2010-05-01'), joined('A', '01/05/2010'), joined('B', '31/02/2011', 'Undated Person'),
      { id: 'C', form: 'Mystery', filed: '2010-06-01' },
    ))
    expect(data.events.map((e) => e.filing.id)).toEqual(['A', 'C'])
    expect(data.unplacedEvents).toMatchObject([{ filing: { id: 'B' }, reason: 'undated' }])
    expect(data.totals.directors).toMatchObject({
      names: ['New Person'], mayBeIncomplete: true, undated: [{ position: 4, id: 'B' }],
    })
  })
  it('matches names whatever the capitals and spaces', () => {
    const data = applySwitches(loadRecords(
      { id: 'I', form: 'Incorporation', filed: '2010-04-01', directors: ['Asha  Rao', 'Ben Roy'] },
      { id: 'X', form: 'Director left', filed: '2011-04-01', name: ' ASHA RAO ' },
    ))
    expect(data.totals.directors.names).toEqual(['Ben Roy'])
  })
})

describe('small and broken files', () => {
  it('copes with one year', () => {
    const data = applySwitches(loadRecords(accounts(2010, 10)))
    expect(data.years).toHaveLength(1)
    expect(change(data, '2010-11')).toBe('first-year')
    expect(data.totals.latest?.year).toBe('2010-11')
  })
  it('copes with no accounts', () => {
    const data = applySwitches(loadRecords({ id: 'A', form: 'Loan registered', filed: '2010-05-01', lender: 'B', amount_inr: 1 }))
    expect(data).toMatchObject({ switches: [], years: [], totals: { latest: null, lossYears: [] } })
    expect(data.events[0]?.outsideAccountsYears).toBe(true)
  })
  it('passes on a clear error', () => {
    expect(loadFile('')).toMatchObject({ ok: false, code: 'empty-file' })
  })
})
