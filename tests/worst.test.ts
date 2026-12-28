import { describe, expect, it } from 'vitest'
import { applySwitches, loadFile, tellStory } from '../src/engine'
import type { LoadedFile } from '../src/engine'

type Rec = Record<string, unknown>
function load(...filings: unknown[]): LoadedFile {
  const file = loadFile(JSON.stringify({ company: 'Acme Limited', filings }))
  if (!file.ok) throw new Error(file.message)
  return file
}
const story = (file: LoadedFile) => tellStory(file, applySwitches(file))
const accounts = (start: number, revenue: unknown, more: Rec = {}): Rec => ({
  id: `AC${start}`, form: 'Accounts', filed: `${start + 1}-10-30`, financial_year: `${start}-${String(start + 1).slice(2)}`,
  unit: 'lakhs', revenue, profit: 1, ...more,
})
const unitFindings = (file: LoadedFile) => file.findings.filter((f) => f.type === 'suspicious-unit' || f.type === 'unchecked-unit')

describe('the directors on record', () => {
  it('names every director, however many there are', () => {
    const names = Array.from({ length: 12 }, (_, i) => `Director ${i + 1}`)
    const text = story(load({ id: 'I', form: 'Incorporation', filed: '2010-05-01', directors: names }, accounts(2010, 5))).directors?.text
    for (const name of names) expect(text).toContain(name)
    expect(text).toContain('Director 11 and Director 12, going by filings')
    expect(text).not.toContain('more')
  })
})

describe('names made only of spaces', () => {
  const file = load(
    { id: 'I', form: 'Incorporation', filed: '2010-04-01', directors: ['Asha', '  ', ''] },
    { id: 'D', form: 'Director joined', filed: '2010-06-01', name: '   ' },
    { id: 'E', form: 'Director left', filed: '2010-07-01', name: '' },
    { id: 'R', form: 'Loan repaid', filed: '2010-08-01', lender: '  ', amount_inr: 5000000 },
    { id: 'L', form: 'Loan registered', filed: '2010-09-01', lender: ' ', amount_inr: 5000000 },
    accounts(2010, 5),
  )
  it('are treated as missing', () => {
    const text = story(file).years[0]?.sentences.at(-1)?.text
    expect(text).toContain('naming Asha as director (')
    expect(text).toContain('someone not named joined as a director')
    expect(text).toContain('someone not named left as a director')
    expect(text).toContain('loan of ₹50 lakh repaid (filing')
    expect(text).toContain('loan of ₹50 lakh registered (filing')
    expect(story(file).years[0]?.events.map((e) => e.text).join()).not.toMatch(/^\s|,\s*(joined|left)/)
  })
  it('never match one loan to another', () => {
    expect(file.findings.filter((f) => f.type === 'loan-order')).toEqual([])
  })
  it('add nobody to the directors on record', () => {
    expect(story(file).directors?.text).toMatch(/^Asha, going by/)
  })
})

describe('records with problems', () => {
  it('are named in the title, so they can be told apart', () => {
    const file = load(accounts(2010, 5), accounts(2011, 'x'), { form: 'Accounts' }, accounts(2012, 6, { unit: 'bags' }), accounts(2013, 7, { filed: '31/02/2014' }))
    const titles = story(file).findings.filter((f) => f.findingId.startsWith('unreadable')).map((f) => f.title)
    expect(titles).toEqual([
      "A record we can't use: AC2011", "A record we can't use: record 3", 'A record with a gap: AC2012', "A date we can't read: AC2013",
    ])
  })
})

describe('negative revenue', () => {
  it.each([
    ['between normal years', [50, -0.5, 60]],
    ['between other negative years', [-5, -6, -5.5]],
    ['between a negative and a normal year', [-5, -0.5, 10]],
    ['in the first year', [-0.01, 50, 60]],
    ['in the last year', [50, 60, -5000]],
  ])('is never flagged or changed %s', (_name, revenues) => {
    const file = load(...revenues.map((revenue, i) => accounts(2010 + i, revenue)))
    expect(unitFindings(file)).toEqual([])
    expect(applySwitches(file).years.map((y) => [y.revenue?.rupees, y.revenue?.marks])).toEqual(revenues.map((r) => [Math.round(r * 100000), []]))
  })
  it('is never used as a neighbour', () => {
    // 2012-13 is compared with 2010-11 and 2013-14, not with the negative year beside it.
    const file = load(accounts(2010, 500), accounts(2011, -5), accounts(2012, 5.2), accounts(2013, 530))
    expect(unitFindings(file).map((f) => f.id)).toEqual(['suspicious-unit:2012-13'])
    expect(applySwitches(file).years[2]?.revenue?.rupees).toBe(52000000)
  })
})
