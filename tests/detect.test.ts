import { describe, expect, it } from 'vitest'
import sampleText from '../public/samples/filings.json?raw'
import { detectFindings } from '../src/engine/detect'
import { normaliseFilings } from '../src/engine/normalise'
import { parseFilings } from '../src/engine/parse'
import type { Finding, FindingType } from '../src/engine/types'

type Rec = Record<string, unknown>

function detectText(text: string): Finding[] {
  const parsed = parseFilings(text)
  if (!parsed.ok) throw new Error(parsed.message)
  return detectFindings({ ...normaliseFilings(parsed.filings), skipped: parsed.skipped })
}
const detect = (...filings: unknown[]) => detectText(JSON.stringify({ filings }))
const types = (findings: Finding[]) => findings.map((f) => f.type)
const only = <T extends FindingType>(findings: Finding[], type: T) =>
  findings.filter((f): f is Extract<Finding, { type: T }> => f.type === type)

const year = (start: number) => `${start}-${String((start + 1) % 100).padStart(2, '0')}`
const accounts = (start: number, revenue: number, more: Rec = {}): Rec => ({
  id: `AC${start}`, form: 'Accounts', filed: `${start + 1}-10-30`, financial_year: year(start),
  unit: 'lakhs', revenue, profit: 1, ...more,
})
const annualReturn = (start: number, more: Rec = {}): Rec => ({
  id: `AR${start}`, form: 'Annual return', filed: `${start + 1}-11-29`, financial_year: year(start), shareholders: 2, ...more,
})
/** Accounts and returns for each year from 2010, filed on time and in order. */
const company = (...revenues: number[]) =>
  revenues.flatMap((revenue, i) => [accounts(2010 + i, revenue), annualReturn(2010 + i)])
const loan = (id: string, form: string, filed: string, more: Rec = {}): Rec => ({
  id, form, filed, lender: 'Bank', amount_inr: 500, ...more,
})

describe('the sample file', () => {
  const findings = detectText(sampleText)
  const summary = findings.map((f) => [f.type, f.group, f.filings.map((r) => r.id).join(' '), f.financialYears.join(' ')])

  it('gives exactly the 12 expected findings', () => {
    expect(summary).toEqual([
      ['mixed-units', 'fixed', 'S1014 S1042 S1081 S1081 S1129 S1166 S1171 S1204 S1239 S1266',
        '2016-17 2017-18 2018-19 2019-20 2021-22 2022-23 2023-24 2024-25'],
      ['date-format', 'fixed', 'S1081', '2018-19'],
      ['duplicate', 'fixed', 'S1081 S1081', '2018-19'],
      ['revised-accounts', 'our-reading', 'S1166 S1171', '2021-22'],
      ['suspicious-unit', 'our-reading', 'S1239', '2023-24'],
      ['loan-order', 'our-reading', 'S1190 S1102', ''],
      ['missing-accounts', 'cant-fix', '', '2020-21'],
      ['missing-returns', 'cant-fix', '', '2018-19 2019-20 2020-21 2021-22 2023-24'],
      ['return-not-due', 'worth-knowing', 'S1266', '2024-25'],
      ['out-of-order', 'worth-knowing', 'S1129 S1190', '2019-20'],
      ['late', 'worth-knowing', 'S1129', '2019-20'],
      ['short-first-year', 'worth-knowing', 'S1001', '2016-17'],
    ])
  })

  it('carries the facts', () => {
    expect(only(findings, 'suspicious-unit')[0]?.facts).toMatchObject({
      filedValue: 8.91, filedUnit: 'lakhs', rupees: 891000, suggestedUnit: 'crores', suggestedRupees: 89100000,
      before: { id: 'S1204', rupees: 63800000 }, after: { id: 'S1266', rupees: 112460000 },
    })
    expect(only(findings, 'loan-order')[0]?.facts).toEqual({
      lender: 'Sample Bank', rupees: 12000000,
      repaid: { position: 15, id: 'S1190', date: '2019-06-30' },
      registered: { position: 9, id: 'S1102', date: '2020-01-20' },
      listedBefore: { position: 14, id: 'S1171', date: '2022-12-15' },
      listedAfter: { position: 16, id: 'S1204', date: '2023-10-29' },
    })
    expect(only(findings, 'late')[0]?.facts).toEqual({
      form: 'accounts', filed: '2021-01-12', usualDate: '2020-10-30', days: 74, agmExtendedByMonths: 3,
    })
    expect(only(findings, 'date-format')[0]?.facts.dates).toEqual([
      { position: 7, id: 'S1081', filedText: '29/10/2019', iso: '2019-10-29' },
    ])
    expect(only(findings, 'return-not-due')[0]?.facts).toEqual({
      years: [{ year: '2024-25', dueDate: '2025-11-29' }], latestFiled: '2025-10-30',
    })
    expect(only(findings, 'short-first-year')[0]?.facts.days).toBe(264)
  })

  it('has unique IDs that stay the same', () => {
    expect(new Set(findings.map((f) => f.id)).size).toBe(12)
    expect(detectText(sampleText)).toEqual(findings)
  })
})

describe('files with little or nothing wrong', () => {
  it('finds nothing in a clean file', () => {
    const start = { id: 'I', form: 'Incorporation', filed: '2010-04-01', capital_inr: 100000 }
    expect(detect(start, ...company(10, 12, 15, 11))).toEqual([])
  })
  it('copes with one year of accounts', () => expect(detect(...company(10))).toEqual([]))
  it('copes with no accounts at all', () => {
    expect(detect(annualReturn(2010))).toEqual([])
    expect(detectFindings({ filings: [], skipped: [], issues: [] })).toEqual([])
  })
  it('does not change its input', () => {
    const parsed = parseFilings(sampleText)
    if (!parsed.ok) throw new Error(parsed.message)
    const input = { ...normaliseFilings(parsed.filings), skipped: parsed.skipped }
    const before = structuredClone(input)
    detectFindings(input)
    expect(input).toEqual(before)
  })
})

describe('duplicates and conflicts', () => {
  it('treats the same amount in another unit as a copy', () => {
    const findings = detect(accounts(2010, 200), accounts(2010, 2, { unit: 'crores', profit: 0.01 }), annualReturn(2010))
    expect(types(findings)).toEqual(['mixed-units', 'duplicate'])
  })
  it.each([
    ['revenue', { revenue: 11 }], ['note', { note: 'Revised' }], ['date', { filed: '2011-10-29' }],
  ])('calls the same ID with a different %s a conflict', (_name, change) => {
    const findings = detect(accounts(2010, 10), { ...accounts(2010, 10), ...change }, annualReturn(2010))
    expect(only(findings, 'duplicate')).toEqual([])
    expect(only(findings, 'conflicting-id')[0]?.filings.map((f) => f.position)).toEqual([1, 2])
    expect(only(findings, 'revised-accounts')).toHaveLength(1)
  })
  it('does not call two IDs with the same content a duplicate', () => {
    expect(types(detect(...company(10), annualReturn(2010, { id: 'other' })))).toEqual([])
  })
})

describe('suspicious units', () => {
  const suspicious = (...records: Rec[]) => only(detect(...records), 'suspicious-unit')
  it.each([
    ['really grew 10 times in a year', [10, 100, 110]],
    ['grew 10 times every year', [1, 10, 100, 1000]],
    ['jumped 100 times and stayed there', [10, 1000, 1100]],
    ['is exactly 1/20 of both', [200, 10, 200]],
    ['is exactly 20 times both', [10, 200, 10]],
    ['is odd only in the first year', [0.1, 100, 100]],
    ['is odd only in the last year', [100, 100, 0.1]],
  ])('does not flag a company that %s', (_name, revenues) => {
    expect(suspicious(...company(...revenues))).toEqual([])
  })
  it('flags a figure that is too high and suggests the smaller unit', () => {
    const records = company(500, 600, 700)
    records[2] = accounts(2011, 600, { unit: 'crores' })
    const [finding] = suspicious(...records)
    expect(finding).toMatchObject({ group: 'our-reading', facts: { suggestedUnit: 'lakhs', suggestedRupees: 60000000 } })
  })
  it("puts it in can't fix when no unit fits", () => {
    expect(suspicious(...company(1000, 1, 1000))[0]).toMatchObject({
      group: 'cant-fix', facts: { suggestedUnit: null, suggestedRupees: null },
    })
  })
  it('accepts a suggestion exactly on either limit', () => {
    expect(suspicious(...company(1000, 5, 3000))[0]?.facts.suggestedUnit).toBe('crores')
    expect(suspicious(...company(1000, 60, 3000))).toEqual([])
    expect(suspicious(...company(2000, 40, 2000))[0]?.facts.suggestedUnit).toBe('crores')
    expect(suspicious(...company(2000, 41, 2000))[0]?.facts.suggestedUnit).toBeNull()
    expect(suspicious(...company(2000, 9.99, 2000))[0]?.facts.suggestedUnit).toBeNull()
  })
  it('never flags a year with zero revenue', () => {
    expect(suspicious(...company(500, 0, 520))).toEqual([])
    expect(suspicious(...company(500, 0, 0, 520))).toEqual([])
  })
  it('never uses a zero year as a neighbour', () => {
    expect(suspicious(...company(0, 500, 0))).toEqual([])
    const [finding, ...others] = suspicious(...company(500, 0, 5, 0, 520))
    expect(others).toEqual([])
    expect(finding?.financialYears).toEqual(['2012-13'])
    expect(finding?.facts).toMatchObject({ before: { year: '2010-11' }, after: { year: '2014-15' }, suggestedUnit: 'crores' })
  })
  it('looks past a missing year to the nearest one with figures', () => {
    const [finding] = suspicious(accounts(2010, 500), accounts(2012, 5), accounts(2015, 500))
    expect(finding?.facts.before.year).toBe('2010-11')
    expect(finding?.facts.after.year).toBe('2015-16')
  })
  it('does not flag a normal year between two years with the wrong unit', () => {
    const findings = suspicious(...company(500, 5, 550, 5, 600))
    expect(findings.map((f) => [f.financialYears[0], f.facts.suggestedUnit])).toEqual([['2011-12', 'crores'], ['2013-14', 'crores']])
  })
  it('compares with the corrected value of an earlier year, and the later year as filed', () => {
    const records = company(500, 5, 60000, 600)
    const findings = suspicious(...records)
    expect(findings.map((f) => f.financialYears[0])).toEqual(['2011-12', '2012-13'])
    expect(findings[0]?.facts.after.rupees).toBe(6000000000)
    expect(findings[1]?.facts.before).toEqual({ position: 3, id: 'AC2011', year: '2011-12', rupees: 50000000 })
  })
  it('does not compare with an earlier year that could not be corrected', () => {
    const findings = suspicious(...company(1000, 1, 1100, 1, 1200))
    expect(findings.map((f) => [f.financialYears[0], f.group, f.facts.before.year])).toEqual([
      ['2011-12', 'cant-fix', '2010-11'], ['2013-14', 'cant-fix', '2012-13'],
    ])
    const found = suspicious(...company(1000, 100000, 11, 1200))
    expect(found.find((f) => f.id.endsWith('2011-12'))?.group).toBe('cant-fix')
    const second = found.find((f) => f.id.endsWith('2012-13'))
    expect(second).toMatchObject({ group: 'our-reading', facts: { before: { year: '2010-11' }, suggestedUnit: 'crores' } })
  })
  it('uses the latest version of a year, not an undated one', () => {
    const fixed = accounts(2011, 510, { id: 'R', filed: '2012-12-15' })
    const undated = accounts(2011, 5, { id: 'U', filed: 'soon' })
    expect(suspicious(accounts(2010, 500), accounts(2011, 5), fixed, undated, accounts(2012, 520))).toEqual([])
  })
})

describe('loans', () => {
  const orders = (...records: Rec[]) => only(detect(...records), 'loan-order')
  it('accepts a loan registered first, or on the same day', () => {
    expect(orders(loan('L', 'Loan registered', '2011-01-01'), loan('P', 'Loan repaid', '2012-01-01'))).toEqual([])
    expect(orders(loan('L', 'Loan registered', '2011-01-01'), loan('P', 'Loan repaid', '2011-01-01'))).toEqual([])
  })
  it.each([['lender', { lender: 'Other' }], ['amount', { amount_inr: 501 }]])('needs the same %s', (_name, change) => {
    expect(orders(loan('P', 'Loan repaid', '2010-01-01'), loan('L', 'Loan registered', '2011-01-01', change))).toEqual([])
  })
  it('pairs equal loans one to one', () => {
    expect(orders(
      loan('L1', 'Loan registered', '2010-01-01'), loan('P1', 'Loan repaid', '2011-01-01'),
      loan('P2', 'Loan repaid', '2012-01-01'), loan('L2', 'Loan registered', '2013-01-01'),
    ).map((f) => f.filings.map((r) => r.id))).toEqual([['P2', 'L2']])
  })
  it('leaves the neighbours empty at the ends of the file', () => {
    const [finding] = orders(loan('P', 'Loan repaid', '2010-01-01'), loan('L', 'Loan registered', '2011-01-01'))
    expect(finding?.facts.listedBefore).toBeNull()
    expect(finding?.facts.listedAfter?.id).toBe('L')
  })
})

describe('missing and unreadable', () => {
  it('calls a skipped Accounts or return record unreadable, not missing', () => {
    const records = company(10, 11, 12)
    records[2] = accounts(2011, 11, { revenue: 'eleven' })
    records[3] = annualReturn(2011, { shareholders: 'two' })
    const findings = detect(...records)
    expect(types(findings)).toEqual(['unreadable', 'unreadable'])
    expect(findings.map((f) => f.financialYears)).toEqual([['2011-12'], ['2011-12']])
    expect(only(findings, 'unreadable')[0]?.facts).toMatchObject({ skipped: true, form: 'Accounts' })
  })
  it.each([
    ['an unknown unit', { unit: 'millions' }, 'unknown-unit'],
    ['no figures', { revenue: null, profit: null }, 'no-figures'],
    ['no revenue', { revenue: null }, 'missing-revenue'],
    ['no profit', { profit: undefined }, 'missing-profit'],
    ['an impossible date', { filed: '31/02/2012' }, 'invalid-date'],
  ])('calls accounts with %s unreadable, not missing', (_name, change, code) => {
    const records = company(10, 11, 12)
    records[2] = accounts(2011, 11, change)
    const findings = detect(...records)
    expect(types(findings)).toEqual(['unreadable'])
    expect(only(findings, 'unreadable')[0]?.facts.problems.map((p) => p.code)).toEqual([code])
  })
  it('still uses the figure that is there when the other is missing', () => {
    const records = company(500, 5, 520)
    records[2] = accounts(2011, 5, { profit: null })
    const findings = detect(...records)
    expect(types(findings)).toEqual(['suspicious-unit', 'unreadable'])
    expect(only(findings, 'suspicious-unit')[0]?.facts.rupees).toBe(500000)
  })
  it('does not call a zero figure missing', () => {
    expect(detect(accounts(2010, 0, { profit: 0 }), annualReturn(2010))).toEqual([])
  })
  it('notes accounts whose year is unknown next to a missing year', () => {
    const records = company(10, 11, 12)
    records[2] = accounts(2011, 11, { financial_year: '2011-13' })
    const [missing] = only(detect(...records), 'missing-accounts')
    expect(missing?.financialYears).toEqual(['2011-12'])
    expect(missing?.facts.yearUnknown).toEqual([{ position: 3, id: 'AC2011' }])
  })
  it('counts a return as missing once its due date has passed', () => {
    const later = (filed: string) => ({ id: 'D', form: 'Director joined', filed, name: 'N' })
    expect(types(detect(accounts(2010, 10), later('2011-11-28')))).toEqual(['return-not-due'])
    expect(types(detect(accounts(2010, 10), later('2011-11-29')))).toEqual(['missing-returns'])
  })
})

describe('worth knowing', () => {
  it('counts late days for accounts and returns, but not on the usual date', () => {
    const records = company(10, 11)
    records[2] = accounts(2011, 11, { filed: '2012-10-31' })
    records[3] = annualReturn(2011, { filed: '2012-12-01' })
    expect(only(detect(...records), 'late').map((f) => [f.facts.form, f.facts.days, f.facts.agmExtendedByMonths])).toEqual([
      ['accounts', 1, null], ['annual-return', 2, null],
    ])
  })
  it('ignores the first year and revised filings', () => {
    const records = company(10, 11)
    records[0] = accounts(2010, 10, { filed: '2011-11-20' })
    const revised = accounts(2011, 12, { id: 'R', filed: '2013-01-01' })
    expect(only(detect(...records, revised), 'late')).toEqual([])
    expect(only(detect(accounts(2010, 10), { ...revised, note: 'Revised' }), 'late')).toEqual([])
  })
  it('lists unknown forms once, by name', () => {
    const odd = (id: string, form: string) => ({ id, form, filed: '2012-01-01' })
    const findings = detect(...company(10), odd('X1', 'Mystery'), odd('X2', 'Other form'), odd('X3', ' mystery '))
    expect(findings).toEqual([{
      id: 'unknown-form', type: 'unknown-form', group: 'worth-knowing', financialYears: [],
      filings: [{ position: 3, id: 'X1' }, { position: 4, id: 'X2' }, { position: 5, id: 'X3' }],
      facts: { forms: [
        { form: 'Mystery', filings: [{ position: 3, id: 'X1' }, { position: 5, id: 'X3' }] },
        { form: 'Other form', filings: [{ position: 4, id: 'X2' }] },
      ] },
    }])
  })
  it('puts a return that is not due yet in worth-knowing', () => {
    expect(detect(accounts(2010, 10)).map((f) => [f.type, f.group])).toEqual([['return-not-due', 'worth-knowing']])
  })
  it('gives a short first year only after 1 April', () => {
    const from = (filed: string) => detect({ id: 'I', form: 'Incorporation', filed }, ...company(10))
    expect(types(from('2010-04-01'))).toEqual([])
    expect(only(from('2010-04-02'), 'short-first-year')[0]?.facts.days).toBe(364)
  })
})
