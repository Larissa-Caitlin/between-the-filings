import { describe, expect, it } from 'vitest'
import { parseFilings } from '../src/engine/parse'
import { normaliseFilings, readDate, readFinancialYear } from '../src/engine/normalise'
import type { RawFiling } from '../src/engine/types'

const raw = (changes: Partial<RawFiling> = {}): RawFiling => ({
  position: 1, id: 'A1', form: 'Accounts', kind: 'accounts', filed: '2020-01-01',
  financialYear: '2018-19', unit: 'lakhs', revenue: 1, profit: 1,
  capitalInr: null, raisedInr: null, amountInr: null, shares: null, shareholders: null,
  lender: null, name: null, directors: null, note: null, ...changes,
})
const one = (changes: Partial<RawFiling>) => {
  const result = normaliseFilings([raw(changes)])
  return { ...result, filing: result.filings[0]! }
}

describe('money', () => {
  it.each([
    ['rupees', 1840000, 1840000],
    ['lakhs', 96.4, 9640000],
    ['crores', 6.38, 63800000],
    ['Lakh', 1, 100000],
    [' CRORE ', 1, 10000000],
    ['lac', 2, 200000],
    ['lacs', 96.4, 9640000],
    [' LACS ', 1, 100000],
    ['rupee', 1, 1],
    ['crore', 1, 10000000],
    ['lakhs', 8.91, 891000],
    ['lakhs', 1.005, 100500],
    ['lakhs', -3.1, -310000],
    ['lakhs', 0, 0],
    ['rupees', 10.5, 11],
    ['rupees', -10.5, -11],
    ['lakhs', 1.000005, 100001],
    ['rupees', -0.2, 0],
  ])('converts %s %d to %d rupees', (unit, value, rupees) => {
    const { filing, issues } = one({ unit, revenue: value, profit: value })
    expect(filing.revenue).toEqual({ field: 'revenue', filedValue: value, filedUnit: unit, rupees })
    expect(filing.profit?.rupees).toBe(rupees)
    expect(issues).toEqual([])
  })

  it('converts every two-decimal lakh and crore figure exactly', () => {
    for (let hundredths = 1; hundredths <= 50_000; hundredths++) {
      const value = Number(`${Math.floor(hundredths / 100)}.${String(hundredths % 100).padStart(2, '0')}`)
      const lakh = normaliseFilings([raw({ revenue: value })]).filings[0]?.revenue?.rupees
      const crore = normaliseFilings([raw({ revenue: value, unit: 'crores' })]).filings[0]?.revenue?.rupees
      if (lakh !== hundredths * 1000 || crore !== hundredths * 100000) throw new Error(`Wrong for ${value}`)
    }
  })

  it('treats _inr fields as rupees, whatever the unit says', () => {
    const { filing } = one({ capitalInr: 100000, raisedInr: 4500000, amountInr: 12000000 })
    expect(filing.capital).toEqual({ field: 'capital_inr', filedValue: 100000, filedUnit: null, rupees: 100000 })
    expect(filing.raised?.rupees).toBe(4500000)
    expect(filing.amount?.rupees).toBe(12000000)
  })

  it.each([
    [null, 'missing-unit'],
    ['  ', 'missing-unit'],
    ['millions', 'unknown-unit'],
    ['lakh.', 'unknown-unit'],
    ['laks', 'unknown-unit'],
    ['constructor', 'unknown-unit'],
  ])('reports the unit %s once and does not guess', (unit, code) => {
    const { filing, issues } = one({ unit })
    expect(issues).toHaveLength(1)
    expect(issues[0]).toMatchObject({ position: 1, id: 'A1', code })
    expect(filing.revenue).toEqual({ field: 'revenue', filedValue: 1, filedUnit: unit, rupees: null })
    expect(filing.profit?.rupees).toBeNull()
  })

  it('does not ask for a unit when there are no figures', () => {
    const { filing, issues } = one({ unit: null, revenue: null, profit: null })
    expect(issues).toEqual([])
    expect(filing.revenue).toBeNull()
  })

  it('reports an amount too large to hold exactly', () => {
    const { filing, issues } = one({ revenue: 1e300 })
    expect(filing.revenue?.rupees).toBeNull()
    expect(issues.map((issue) => issue.code)).toEqual(['amount-too-large'])
  })
})

describe('dates', () => {
  it.each([
    ['2019-10-29', '2019-10-29'],
    ['29/10/2019', '2019-10-29'],
    ['05/06/2020', '2020-06-05'],
    ['29/02/2020', '2020-02-29'],
    ['2000-02-29', '2000-02-29'],
  ])('reads %s', (text, iso) => expect(readDate(text)).toBe(iso))

  it.each([
    '31/02/2020', '2020-02-31', '29/02/2019', '1900-02-29', '31/04/2020', '2020-13-01', '2020-00-10',
    '2020-01-00', '12/31/2020', '1/2/2020', '2020/01/02', '29-10-2019', '29 Oct 2019', '2020-01-01T00:00', '',
  ])('rejects "%s"', (text) => expect(readDate(text)).toBeNull())

  it('keeps the filed text next to the date', () => {
    expect(one({ filed: '29/10/2019' }).filing.filed).toEqual({ filedText: '29/10/2019', iso: '2019-10-29' })
  })

  it('keeps an Accounts record dated 31/02/2020, with its figures and year', () => {
    const { filing, issues } = one({ position: 4, filed: '31/02/2020', revenue: 96.4, profit: -4.1 })
    expect(filing.kind).toBe('accounts')
    expect(filing.filed).toEqual({ filedText: '31/02/2020', iso: null })
    expect(filing.revenue).toEqual({ field: 'revenue', filedValue: 96.4, filedUnit: 'lakhs', rupees: 9640000 })
    expect(filing.profit?.rupees).toBe(-410000)
    expect(filing.financialYear).toEqual({ filedText: '2018-19', startYear: 2018 })
    expect(issues).toHaveLength(1)
    expect(issues[0]).toMatchObject({ position: 4, id: 'A1', code: 'invalid-date' })
    expect(issues[0]?.message).toContain('31/02/2020')
  })

  it.each([[null], ['  ']])('keeps a record with no date (%j) and reports it', (filed) => {
    const { filing, issues } = one({ filed })
    expect(filing.filed).toEqual({ filedText: filed, iso: null })
    expect(filing.revenue?.rupees).toBe(100000)
    expect(issues.map((issue) => issue.code)).toEqual(['missing-date'])
  })
})

describe('financial years', () => {
  it.each([['2018-19', 2018], ['1999-00', 1999], ['2009-10', 2009]])('accepts %s', (text, start) => {
    expect(readFinancialYear(text)).toBe(start)
  })
  it.each(['2018-20', '2018-18', '2018-2019', '2018', '18-19', ''])('rejects "%s"', (text) => {
    expect(readFinancialYear(text)).toBeNull()
  })
  it('keeps the record, keeps the text and reports the problem', () => {
    const { filing, issues } = one({ financialYear: '2018-20' })
    expect(filing.financialYear).toEqual({ filedText: '2018-20', startYear: null })
    expect(issues.map((issue) => issue.code)).toEqual(['invalid-financial-year'])
  })
})

describe('order', () => {
  it('sorts by filed date, then original position, and leaves the input alone', () => {
    const input = [
      raw({ position: 1, filed: '2021-01-01' }),
      raw({ position: 2, filed: '02/01/2020' }),
      raw({ position: 3, filed: '2020-01-02' }),
      raw({ position: 4, filed: '2019-12-31' }),
    ]
    const before = structuredClone(input)
    expect(normaliseFilings(input).filings.map((f) => f.position)).toEqual([4, 2, 3, 1])
    expect(input).toEqual(before)
  })
  it('keeps a record whose filed date is not text, with an unknown date', () => {
    const parsed = parseFilings(JSON.stringify({ filings: [
      { id: 'A1', form: 'Accounts', filed: 2020, financial_year: '2018-19', unit: 'lakhs', revenue: 5, profit: 1 },
      { id: 'A2', form: 'Accounts', filed: ['2020-01-01'], financial_year: '2019-20', unit: 'lakhs', revenue: 6, profit: 1 },
    ] }))
    const { filings, issues } = normaliseFilings(parsed.ok ? parsed.filings : [])
    expect(filings.map((f) => [f.filed.iso, f.revenue?.rupees])).toEqual([[null, 500000], [null, 600000]])
    expect(issues.map((issue) => issue.code)).toEqual(['invalid-date', 'invalid-date'])
  })
  it('puts undated records last, in their original order', () => {
    const input = [
      raw({ position: 1, filed: '31/02/2020' }),
      raw({ position: 2, filed: '2021-01-01' }),
      raw({ position: 3, filed: null }),
      raw({ position: 4, filed: '2019-01-01' }),
      raw({ position: 5, filed: '2020-13-01' }),
    ]
    expect(normaliseFilings(input).filings.map((f) => f.position)).toEqual([4, 2, 1, 3, 5])
  })
  it('does not merge duplicates', () => {
    expect(normaliseFilings([raw(), raw({ position: 2 })]).filings).toHaveLength(2)
  })
})
