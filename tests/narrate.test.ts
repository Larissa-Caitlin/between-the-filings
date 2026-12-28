import { describe, expect, it } from 'vitest'
import sampleText from '../public/samples/filings.json?raw'
import { applySwitches, loadFile, tellStory } from '../src/engine'
import type { LoadedFile, Story, StoryText, SwitchChoices } from '../src/engine'

type Rec = Record<string, unknown>

function load(text: string): LoadedFile {
  const file = loadFile(text)
  if (!file.ok) throw new Error(file.message)
  return file
}
const story = (file: LoadedFile, choices: SwitchChoices = {}) => tellStory(file, applySwitches(file, choices))
const company = (name: unknown, ...filings: unknown[]) => load(JSON.stringify({ company: name, filings }))
const fy = (start: number) => `${start}-${String((start + 1) % 100).padStart(2, '0')}`
const accounts = (start: number, revenue: unknown, more: Rec = {}): Rec => ({
  id: `AC${start}`, form: 'Accounts', filed: `${start + 1}-10-30`, financial_year: fy(start),
  unit: 'lakhs', revenue, profit: 1, ...more,
})
const headline = (...filings: unknown[]) => story(company('Acme Limited', ...filings)).headline.text

function texts(s: Story): StoryText[] {
  return [
    s.headline, ...s.keyNumbers, ...s.years.flatMap((y) => [...y.events, ...y.sentences]), ...s.unplacedEvents,
    ...s.findings.flatMap((f) => [f.found, f.did]),
    ...(s.chartNote ? [s.chartNote] : []), ...s.cantTell, ...s.questions,
  ]
}
const strings = (s: Story) => [
  ...texts(s).map((t) => t.text), ...s.keyNumbers.map((k) => k.label), ...s.years.map((y) => y.title), ...s.findings.map((f) => f.title),
]
function combinations(file: LoadedFile): Story[] {
  const ids = applySwitches(file).switches.map((s) => s.id)
  return Array.from({ length: 2 ** ids.length }, (_, bits) =>
    story(file, Object.fromEntries(ids.map((id, i) => [id, (bits & (1 << i)) === 0]))))
}

const sample = load(sampleText)
const UNIT = 'suspicious-unit:2023-24'
const REVISED = 'revised-accounts:2021-22'
const LOAN = 'loan-order:15-9'
const finding = (s: Story, id: string) => s.findings.find((f) => f.findingId === id)!

/** Files that reach the less common wording. */
const others: Record<string, LoadedFile> = {
  'one year': company('Acme Limited', accounts(2010, 10)),
  'no accounts': company('Acme Limited', { id: 'D', form: 'Director joined', filed: '2010-05-01' }),
  'no company name': company(null, accounts(2010, 10), accounts(2011, 20)),
  'no figures': company('Acme', accounts(2010, 'x'), accounts(2011, null, { profit: null }), accounts(2012, null)),
  'several units': company('Acme', accounts(2010, 500), accounts(2011, 5), accounts(2012, 510), accounts(2013, 5.1), accounts(2014, 520), accounts(2015, 1), accounts(2016, 530)),
  messy: company('Acme', accounts(2010, 500), accounts(2010, 510, { filed: 'soon', id: 'U' }), accounts(2012, 0, { profit: 0 }),
    accounts(2013, -4), accounts(2014, 7, { financial_year: '2014-16' }), null, { id: 5 },
    { id: 'E1', form: 'Loan repaid', filed: '31/02/2015' }, { id: 'E2', form: 'Loan registered', filed: null, lender: 'B' },
    { id: 'E3', form: 'Share allotment', filed: '01/05/2012' }, { id: 'E3', form: 'Share allotment', filed: '2012-06-01', shares: 1 },
    { id: 'E4', form: 'Mystery', filed: '2013-05-01' }, { id: 'E5', form: 'Incorporation', filed: '2010-06-01', directors: [] },
    ...Array.from({ length: 12 }, (_, i) => ({ id: `F${i}`, form: 'Director left', filed: '2013-06-01', name: `N${i}` }))),
}
const everyFile: [string, LoadedFile][] = [['sample', sample], ...Object.entries(others)]

describe('headline for the sample file', () => {
  it('all switches on', () => {
    expect(story(sample).headline.text).toBe(
      "Tarangini Packaging grew from ₹18.4 lakh in revenue in 2016-17 to ₹11.25 crore in 2024-25, with losses in two years. One year's accounts aren't in this file, and we corrected the unit on another.",
    )
  })
  it('unit switch off', () => {
    expect(story(sample, { [UNIT]: false }).headline.text).toBe(
      "Tarangini Packaging grew from ₹18.4 lakh in revenue in 2016-17 to ₹11.25 crore in 2024-25, with losses in two years. One year's accounts aren't in this file, and the 2023-24 figures look wrong.",
    )
  })
})

describe('other headlines', () => {
  it.each([
    ['grew, no losses', [accounts(2010, 10), accounts(2011, 20)], 'Acme grew from ₹10 lakh in revenue in 2010-11 to ₹20 lakh in 2011-12, with no losses in the accounts we found.'],
    ['fell, one loss', [accounts(2010, 20), accounts(2011, 10, { profit: -1 })], "Acme's revenue fell from ₹20 lakh in 2010-11 to ₹10 lakh in 2011-12, with a loss in one year."],
    ['about the same', [accounts(2010, 100), accounts(2011, 104)], "Acme's revenue stayed about the same, at ₹1 crore in 2010-11 and ₹1.04 crore in 2011-12, with no losses in the accounts we found."],
    ['one year', [accounts(2010, 10)], 'This file has one year of accounts for Acme, 2010-11, with revenue of ₹10 lakh and a profit of ₹1 lakh.'],
    ['one year with a loss', [accounts(2010, 10, { profit: -2 })], 'This file has one year of accounts for Acme, 2010-11, with revenue of ₹10 lakh and a loss of ₹2 lakh.'],
    ['no accounts', [{ id: 'D', form: 'Director joined', filed: '2010-05-01', name: 'N' }], 'We found no accounts for Acme in this file.'],
    ['several missing years', [accounts(2010, 10), accounts(2013, 20)], 'Acme grew from ₹10 lakh in revenue in 2010-11 to ₹20 lakh in 2013-14, with no losses in the accounts we found. Accounts for two years aren\'t in this file.'],
    ['one corrected unit', [accounts(2010, 500), accounts(2011, 5), accounts(2012, 600)], "Acme grew from ₹5 crore in revenue in 2010-11 to ₹6 crore in 2012-13, with no losses in the accounts we found. We corrected the unit on one year's accounts."],
    ['several corrected units', [accounts(2010, 500), accounts(2011, 5), accounts(2012, 550), accounts(2013, 560), accounts(2014, 5), accounts(2015, 600)], 'Acme grew from ₹5 crore in revenue in 2010-11 to ₹6 crore in 2015-16, with no losses in the accounts we found. We corrected the unit on accounts for two years.'],
    ['an unreadable year', [accounts(2010, 10), accounts(2011, 'x'), accounts(2012, 20)], "Acme grew from ₹10 lakh in revenue in 2010-11 to ₹20 lakh in 2012-13, with no losses in the accounts we found. One year's accounts can't be read."],
  ])('%s', (_name, filings, expected) => expect(headline(...filings)).toBe(expected))

  it('copes with no company name', () => {
    expect(story(others['no company name']!).headline.text).toMatch(/^This company grew from/)
    expect(story(company(undefined, accounts(2010, 10))).headline.text).toContain('accounts for this company, 2010-11')
  })
  it.each([
    ['Acme Private Limited', 'Acme'], ['Acme Pvt Ltd', 'Acme'], ['Acme Pvt. Ltd.', 'Acme'], ['ACME LIMITED', 'ACME'],
    ['Limited Editions', 'Limited Editions'], ['Limited', 'Limited'],
  ])('shortens %s', (name, short) => {
    expect(story(company(name, accounts(2010, 10), accounts(2011, 20))).headline.text.startsWith(`${short} grew`)).toBe(true)
  })
})

describe('rules for every text', () => {
  it.each(everyFile)('%s: no broken values, and no exclamation marks', (_name, file) => {
    for (const s of combinations(file)) {
      for (const text of strings(s)) {
        expect(text).not.toMatch(/undefined|null|NaN|!|\s{2}|\.\.|\s[.,;]|\bone (?:records|years|filings|days|shares)\b|\b1 (?:records|years|filings|days|shares)\b/)
        expect(text.trim()).not.toBe('')
      }
    }
  })
  it.each(everyFile)('%s: never gives a cause', (_name, file) => {
    for (const s of combinations(file)) {
      const checked = [s.headline, ...s.years.flatMap((y) => [...y.events, ...y.sentences]), ...s.unplacedEvents].map((t) => t.text)
      for (const text of [...checked, ...s.years.map((y) => y.title)]) {
        expect(text).not.toMatch(/covid|pandemic|because|due to|caused|led to|as a result/i)
      }
    }
  })
  it.each(everyFile)('%s: every source is in the file', (name, file) => {
    const known = new Map(file.filings.map((f) => [f.position, f.id]))
    for (const f of file.findings) for (const r of f.filings) known.set(r.position, r.id as string)
    for (const s of combinations(file)) {
      for (const t of texts(s)) {
        for (const source of t.sources) expect(known.get(source.position)).toBe(source.id)
        if (name !== 'no accounts') expect(t.sources, t.text).not.toEqual([])
      }
    }
  })
  it.each(everyFile)('%s: keeps to the limits', (_name, file) => {
    const ids = new Set(file.findings.map((f) => f.id))
    for (const s of combinations(file)) {
      expect(s.keyNumbers).toHaveLength(3)
      expect(s.cantTell.length).toBeLessThanOrEqual(5)
      expect(s.questions.length).toBeLessThanOrEqual(6)
      expect(s.questions.every((q) => ids.has(q.findingId))).toBe(true)
      expect(s.findings).toHaveLength(file.findings.length)
      expect(s.years.every((y) => y.sentences.length >= 1 && y.sentences.length <= 4)).toBe(true)
    }
  })
  it('gives the same story each time and changes nothing', () => {
    const data = applySwitches(sample)
    const before = structuredClone({ sample, data })
    expect(tellStory(sample, data)).toEqual(tellStory(sample, data))
    expect({ sample, data }).toEqual(before)
  })
})

describe('year titles', () => {
  const titles = (...filings: unknown[]) => story(company('Acme', ...filings)).years.map((y) => y.title)
  const start = { id: 'I', form: 'Incorporation', filed: '2010-06-01' }

  it('sample file, all switches on', () => {
    expect(story(sample).years.map((y) => `${y.year} ${y.title}`)).toEqual([
      "2016-17 The company's first year, with a loss",
      '2017-18 The first profit',
      '2018-19 Revenue passes ₹1 crore',
      '2019-20 Revenue fell, with a loss',
      '2020-21 No accounts found',
      '2021-22 Profit again, after a year with no accounts',
      '2022-23 Revenue rose 54.5%',
      '2023-24 Revenue rose 39.7% (our reading)',
      '2024-25 Revenue passes ₹10 crore',
    ])
  })
  it('sample file, unit switch off', () => {
    const off = story(sample, { [UNIT]: false }).years.map((y) => y.title)
    expect(off.slice(-2)).toEqual(['Figures that look wrong', 'Revenue passes ₹10 crore'])
  })
  it('first year', () => {
    expect(titles(start, accounts(2010, 10))).toEqual(["The company's first year, with a profit"])
    expect(titles(start, accounts(2010, 10, { profit: 0 }))).toEqual(["The company's first year"])
    expect(titles(accounts(2010, 10, { profit: -1 }))).toEqual(['The first accounts in the file'])
    expect(titles({ ...start, filed: '2009-06-01' }, accounts(2010, 10))).toEqual(['The first accounts in the file'])
  })
  it('losses', () => {
    const loss = { profit: -1 }
    expect(titles(accounts(2010, 10), accounts(2011, 12, loss), accounts(2012, 11, loss), accounts(2013, 11, loss), accounts(2015, 11, loss)).slice(1))
      .toEqual(['Revenue rose, with a loss', 'Revenue fell, with a loss', 'Revenue stayed the same, with a loss', 'No accounts found', 'A loss'])
  })
  it('first profit only when there was none before', () => {
    expect(titles(accounts(2010, 10), accounts(2011, 11, { profit: -1 }), accounts(2012, 12))[2]).toBe('Revenue rose 9.1%')
    expect(titles(accounts(2010, 10, { profit: 0 }), accounts(2011, 11))[1]).toBe('Revenue rose 10%')
    expect(titles(accounts(2010, 10, { profit: -1 }), accounts(2011, 11, { profit: -1 }), accounts(2012, 12))[2]).toBe('The first profit')
  })
  it('profit after a gap', () => {
    const [a, b] = [accounts(2010, 10), accounts(2011, 11, { profit: -1 })]
    expect(titles(a, b, accounts(2014, 12))[4]).toBe('Profit again, after two years with no accounts')
    expect(titles(a, accounts(2012, 12))[2]).toBe('Accounts after a gap')
  })
  it('milestones, once each and only when passed', () => {
    expect(titles(accounts(2010, 90), accounts(2011, 100), accounts(2012, 101), accounts(2013, 90), accounts(2014, 110)).slice(1))
      .toEqual(['Revenue rose 11.1%', 'Revenue passes ₹1 crore', 'Revenue fell 10.9%', 'Revenue rose 22.2%'])
    expect(titles(accounts(2010, 900), accounts(2011, 11000))[1]).toBe('Revenue passes ₹100 crore')
    expect(titles(accounts(2010, 200), accounts(2011, 200))[1]).toBe('Revenue stayed the same')
  })
  it('says when a title rests on a corrected or doubtful year', () => {
    const file = company('Acme', accounts(2010, 200), accounts(2011, 2.1), accounts(2012, 220))
    expect(story(file).years.map((y) => y.title).slice(1)).toEqual(['Revenue rose 5% (our reading)', 'Revenue rose 4.8% (our reading)'])
    expect(story(file, { 'suspicious-unit:2011-12': false }).years.map((y) => y.title).slice(1)).toEqual([
      'Figures that look wrong', 'Revenue rose 10,376.2%, but the year before looks wrong',
    ])
  })
})

describe('wording', () => {
  const all = (file: LoadedFile) => combinations(file).flatMap(strings).join('\n')
  it.each(everyFile)('%s: says rose or fell, never changed by a signed figure', (_name, file) => {
    expect(all(file)).not.toMatch(/changed by|[+-]\d[\d,.]*%|Other filings dated/)
  })
  it('says rose, fell and the same', () => {
    const [, up, down, same] = story(company('A', accounts(2010, 10), accounts(2011, 15), accounts(2012, 12), accounts(2013, 12))).years
    expect([up, down, same].map((y) => y?.sentences[1]?.text)).toEqual([
      'Revenue rose 50% from the year before.', 'Revenue fell 20% from the year before.', 'Revenue was the same as the year before.',
    ])
  })
  it('introduces events', () => {
    expect(story(sample).years[2]?.sentences[2]?.text).toBe('Also filed this year: 15,000 shares allotted, raising ₹45 lakh (filing dated 15 Feb 2019).')
  })
  it('joins years in a row', () => {
    expect(finding(story(sample), 'missing-returns').found.text).toContain('none for 2018-19 to 2021-22, and 2023-24.')
    const gaps = (...years: number[]) => finding(story(company('A', ...years.map((y) => accounts(y, 10)))), 'missing-accounts').found.text
    expect(gaps(2010, 2013)).toContain('none for 2011-12 and 2012-13.')
    expect(gaps(2010, 2014)).toContain('none for 2011-12 to 2013-14.')
    expect(gaps(2010, 2014, 2016, 2018)).toContain('none for 2011-12 to 2013-14, 2015-16, and 2017-18.')
  })
  it('return not due, and date format', () => {
    const s = story(sample)
    const due = finding(s, 'return-not-due')
    expect(due.title).toBe('The file ends before the 2024-25 annual return was due')
    expect(due.did.text).toBe("We don't count it as missing. A newer copy of the records may include it.")
    expect(finding(s, 'date-format').found.text).toContain('We write every date year first before sorting.')
  })
  it('says which neighbour we corrected when several units are wrong', () => {
    const s = story(company('A', accounts(2010, 500), accounts(2011, 5), accounts(2012, 60000), accounts(2013, 600)))
    expect(finding(s, 'suspicious-unit:2011-12').found.text).toContain('₹600 crore in 2012-13 (as filed, but it looks wrong)')
    expect(finding(s, 'suspicious-unit:2012-13').found.text).toContain('₹5 crore in 2011-12 (our reading)')
  })
  it('corrects only the wrong years when a normal year sits between them', () => {
    expect(headline(accounts(2010, 500), accounts(2011, 5), accounts(2012, 550), accounts(2013, 5), accounts(2014, 600)))
      .toMatch(/We corrected the unit on accounts for two years\.$/)
  })
})

describe('the rest of the sample story', () => {
  const on = story(sample)

  it('gives three key numbers', () => {
    expect(on.keyNumbers.map((k) => [k.label, k.text])).toEqual([
      ['Revenue in 2024-25', '₹11.25 crore'], ['Profit in 2024-25', '₹1.02 crore'], ['Years with a loss', '2'],
    ])
  })
  it('lists the events of a missing year', () => {
    const year = on.years.find((y) => y.year === '2020-21')!
    expect(year.sentences[0]?.text).toBe('No accounts were found for this year.')
    expect(year.sentences[1]?.text).toContain('Arvind Rao left as a director (filing dated 2 Dec 2020)')
    expect(year.sentences[1]?.sources.map((s) => s.id)).toEqual(['S1130', 'S1131'])
  })
  it('has text for both positions of each switch, and shows the current one', () => {
    for (const id of [UNIT, REVISED, LOAN]) {
      const [a, b] = [finding(on, id), finding(story(sample, { [id]: false }), id)]
      expect(a.did.text).not.toBe(b.did.text)
    }
    const allOff = story(sample, { [UNIT]: false, [REVISED]: false, [LOAN]: false })
    const differ = on.findings.filter((f) => f.did.text !== finding(allOff, f.findingId).did.text)
    expect(differ.map((f) => f.findingId).sort()).toEqual([UNIT, REVISED, LOAN].sort())
  })
  it('explains the unit, the loan and the late filing', () => {
    expect(finding(on, UNIT).did.text).toContain('₹8.91 crore, which fits the years on either side')
    expect(finding(on, LOAN).found.text).toMatch(/between filings dated 15 Dec 2022 and 29 Oct 2023.*hints.*not proof/)
    expect(finding(on, 'late:10').found.text).toContain('74 days')
    expect(finding(on, 'late:10').did.text).toContain('may not be late')
  })
  it('updates the text everywhere when a switch is flipped', () => {
    const off = story(sample, { [UNIT]: false, [REVISED]: false, [LOAN]: false })
    const year = (s: Story, name: string) => s.years.find((y) => y.year === name)!.sentences.map((t) => t.text).join(' ')
    expect(year(on, '2023-24')).toContain('₹8.91 crore')
    expect(year(off, '2023-24')).toContain('₹8.91 lakh')
    expect(year(off, '2024-25')).toContain('Revenue rose 12,521.8% from the year before')
    expect(year(on, '2021-22')).toContain('₹4.13 crore')
    expect(year(off, '2021-22')).toContain('₹4.03 crore')
    expect(year(on, '2019-20')).not.toContain('repaid')
    expect(year(off, '2019-20')).toContain('repaid')
    expect([on.unplacedEvents.length, off.unplacedEvents.length]).toEqual([1, 0])
    expect(on.chartNote?.text).toContain('our correction')
    expect(off.chartNote?.text).toContain('look wrong')
    expect(on.chartNote?.text).not.toBe(off.chartNote?.text)
  })
  it('marks every sentence that gives a corrected or doubtful figure', () => {
    for (const s of combinations(sample)) {
      const year = s.years.find((y) => y.year === '2023-24')!.sentences[0]
      expect(year?.text).toContain(year?.text.includes('₹8.91 crore') ? 'after we corrected the unit' : 'these figures look wrong')
    }
  })
  it('says when a change rests on a corrected or replaced figure', () => {
    const change = (s: Story, name: string) => s.years.find((y) => y.year === name)!.sentences[1]?.text
    expect(change(on, '2024-25')).toBe('Revenue rose 26.2% from the year before, using our corrected 2023-24 figure.')
    expect(change(on, '2018-19')).toBe('Revenue rose 122.7% from the year before.')
    expect(change(story(sample, { [REVISED]: false }), '2022-23')).toContain('using a 2021-22 figure that was replaced later')
  })
  it('asks about the missing year first', () => {
    expect(on.questions.map((q) => q.findingId)).toEqual(['missing-accounts', UNIT, LOAN, REVISED, 'missing-returns', 'late:10'])
  })
  it('has no chart note when no figure is corrected or doubtful', () => {
    expect(story(others['one year']!).chartNote).toBeNull()
  })
})

describe('events dated outside the accounts years', () => {
  const joined = (id: string, filed: string, name: string): Rec => ({ id, form: 'Director joined', filed, name })

  it('lists events before the first and after the last accounts year, with their sources', () => {
    const s = story(company('Acme', joined('B', '2009-05-01', 'Asha'), joined('I', '2011-05-01', 'Ravi'), accounts(2010, 10), accounts(2012, 20), joined('A', '2014-05-01', 'Mina')))
    expect(s.unplacedEvents.map((e) => [e.text, e.sources.map((r) => r.id)])).toEqual([
      ['Asha joined as a director. This filing is dated 1 May 2009, outside the years with accounts.', ['B']],
      ['Mina joined as a director. This filing is dated 1 May 2014, outside the years with accounts.', ['A']],
    ])
    expect(s.years[1]?.sentences.some((t) => t.text.includes('Ravi'))).toBe(true)
  })

  it('lists them when the file has no accounts', () => {
    expect(story(company('Acme', joined('D', '2010-05-01', 'Asha'))).unplacedEvents.map((e) => e.text)).toEqual([
      'Asha joined as a director. This filing is dated 1 May 2010, outside the years with accounts.',
    ])
  })
})

describe('events in the closed year rows', () => {
  const brief = (s: Story) => Object.fromEntries(s.years.filter((y) => y.events.length > 0).map((y) => [y.year, y.events.map((e) => e.text)]))
  const event = (id: string, form: string, filed: string, more: Rec = {}): Rec => ({ id, form, filed, ...more })
  const inYear = (...events: Rec[]) => brief(story(company('Acme', accounts(2010, 10), ...events)))['2010-11']

  it('gives the sample file its events, with sources', () => {
    const s = story(sample)
    expect(brief(s)).toEqual({
      '2016-17': ['Company incorporated'],
      '2018-19': ['15,000 shares allotted, raising ₹45 lakh'],
      '2019-20': ['Loan of ₹1.2 crore registered'],
      '2020-21': ['Arvind Rao left and Farah Khan joined as directors'],
    })
    expect(s.years[4]?.events[0]?.sources.map((r) => r.id)).toEqual(['S1130', 'S1131'])
  })
  it('follows the loan switch', () => {
    expect(brief(story(sample, { [LOAN]: false }))['2019-20']).toEqual(['Loan of ₹1.2 crore repaid', 'Loan of ₹1.2 crore registered'])
  })
  it('joins director names only when the filings have the same date', () => {
    const left = event('L', 'Director left', '2010-05-01', { name: 'Asha' })
    expect(inYear(left, event('J', 'Director joined', '2010-05-01', { name: 'Ravi' }))).toEqual(['Asha left and Ravi joined as directors'])
    expect(inYear(left, event('J', 'Director joined', '2010-05-02', { name: 'Ravi' }))).toEqual(['Asha left as a director', 'Ravi joined as a director'])
    expect(inYear(left, event('L2', 'Director left', '2010-05-01', { name: 'Mina' }))).toEqual(['Asha and Mina left as directors'])
    expect(inYear(...['A', 'B', 'C'].map((id) => event(id, 'Director left', '2010-05-01', { name: id })))).toEqual(['3 people left as directors'])
  })
  it('shows two events, then counts the filings left', () => {
    const loan = (n: number) => event(`N${n}`, 'Loan registered', `2010-06-0${n}`)
    expect(inYear(loan(1), loan(2))).toEqual(['Loan registered', 'Loan registered'])
    expect(inYear(loan(1), loan(2), loan(3), loan(4), event('X', 'Mystery', '2010-07-01'))).toEqual(['Loan registered', 'Loan registered', 'and 3 more'])
    expect(inYear(event('X', 'Mystery', '2010-07-01'))).toEqual(["A form we don't recognise"])
  })
})
