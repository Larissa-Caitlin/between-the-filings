import { describe, expect, it } from 'vitest'
import page from '../index.html?raw'
import sampleText from '../public/samples/filings.json?raw'
import { applySwitches, buildCharts, createSourceReader, labelSwitch, loadFile, pageText, tabTitle, tellStory } from '../src/engine'
import type { FilingRef, LoadedFile, Story, SwitchChoices } from '../src/engine'

type Rec = Record<string, unknown>
function loadText(text: string): LoadedFile {
  const file = loadFile(text)
  if (!file.ok) throw new Error(file.message)
  return file
}
const load = (...filings: Rec[]) => loadText(JSON.stringify({ company: 'Acme', filings }))
const accounts = (start: number, revenue: number, more: Rec = {}): Rec => ({
  id: `AC${start}`, form: 'Accounts', filed: `${start + 1}-10-30`, financial_year: `${start}-${(start + 1) % 100}`, unit: 'lakhs', revenue, profit: 1, ...more,
})
const event = (id: string, form: string, filed: string | null, more: Rec = {}): Rec => ({ id, form, filed, ...more })
const story = (file: LoadedFile, choices: SwitchChoices = {}) => tellStory(file, applySwitches(file, choices))

const sample = loadText(sampleText)
const UNIT = 'suspicious-unit:2023-24'
const ids = [UNIT, 'revised-accounts:2021-22', 'loan-order:15-9']
const combinations = Array.from({ length: 8 }, (_, bits) => Object.fromEntries(ids.map((id, i) => [id, (bits & (1 << i)) === 0])))
const finding = (s: Story, id: string) => s.findings.find((f) => f.findingId === id)!
const sentences = (s: Story, year: string) => s.years.find((y) => y.year === year)!.sentences.map((t) => t.text)

describe('lakh and crore', () => {
  it('never says lakhs or crores outside the source panel', () => {
    for (const choices of combinations) {
      const shown = JSON.stringify([story(sample, choices), buildCharts(applySwitches(sample, choices)), sample.findings.map(labelSwitch), pageText])
      expect(shown).not.toMatch(/\b(lakhs|crores|lacs?)\b/i)
    }
  })
  it('keeps the filed text in the source panel', () => {
    const rows = createSourceReader(sample, applySwitches(sample)).read(sample.filings.filter((f) => f.id === 'S1239'))[0]?.rows
    expect(rows?.find((r) => r.label === 'Revenue')?.value).toContain('Filed as 8.91 lakhs')
  })
})

describe('sources', () => {
  const reader = createSourceReader(sample, applySwitches(sample))
  const names = (refs: readonly FilingRef[]) => reader.order(refs).map((r) => r.id)
  it('come in financial year order', () => {
    const s = story(sample)
    expect(names(s.headline.sources)).toEqual(['S1014', 'S1129', 'S1166', 'S1171', 'S1239', 'S1266'])
    expect(reader.label(finding(s, UNIT).sources)).toBe('Sources: S1204, S1239, S1266')
    // Events go by their filed date.
    expect(names(finding(s, 'loan-order:15-9').sources)).toEqual(['S1190', 'S1102', 'S1171', 'S1204'])
  })
  it('names a repeated ID once', () => {
    expect(reader.label(sample.findings.find((f) => f.type === 'duplicate')!.filings)).toBe('Source: S1081 (2 records)')
  })
  it('puts records with no year last', () => {
    const file = load(event('U', 'Director left', null), accounts(2010, 10))
    expect(createSourceReader(file, applySwitches(file)).order([{ position: 1, id: 'U' }, { position: 2, id: 'AC2010' }]).map((r) => r.id)).toEqual(['AC2010', 'U'])
  })
})

describe('the tab, the shared link and no JavaScript', () => {
  it('names the company in the tab', () => {
    expect(tabTitle(sample.company)).toBe('Tarangini Packaging Private Limited | Company filings story')
    expect(tabTitle(null)).toBe('Company filings story')
    expect(tabTitle('x'.repeat(5000)).length).toBeLessThan(120)
  })
  it('has a description, link preview tags and a message without JavaScript', () => {
    expect(page).toMatch(/<meta name="description" content="[^"]{50,160}"/)
    for (const tag of ['og:type', 'og:title', 'og:description', 'og:url']) expect(page).toContain(`property="${tag}"`)
    expect(page).toMatch(/<noscript>[^<]*JavaScript[^<]*<\/noscript>/)
  })
  it('says what the page is', () => expect(pageText.about).toContain('MCA filings'))
})

describe('shareholders and directors', () => {
  it('shows shareholders in the years that have them', () => {
    const { years } = story(sample)
    expect(years.flatMap((y) => (y.shareholders ? [[y.year, y.shareholders]] : []))).toEqual([
      ['2016-17', '2 shareholders'], ['2017-18', '2 shareholders'], ['2022-23', '5 shareholders'],
    ])
    expect(sentences(story(sample), '2022-23')).toContain('The annual return for this year lists 5 shareholders.')
  })
  it('uses every filing somewhere in the story', () => {
    const used = new Set(JSON.stringify(story(sample)).match(/S1\d{3}/g))
    expect(sample.filings.filter((f) => !used.has(f.id))).toEqual([])
  })
  it('shows them for a year with no accounts', () => {
    const file = load(accounts(2010, 10), event('R', 'Annual return', '2012-11-20', { financial_year: '2011-12', shareholders: 1 }), accounts(2012, 12))
    expect(story(file).years[1]).toMatchObject({ title: 'No accounts found', shareholders: '1 shareholder' })
  })
  it('names the directors on record', () => {
    const { directors } = story(sample)
    expect(directors?.text).toBe('Meera Joshi and Farah Khan, going by filings up to the one dated 2 Dec 2020.')
    expect(directors?.sources.map((s) => s.id).sort()).toEqual(['S1001', 'S1130', 'S1131'])
  })
  it('says when the list may be incomplete, or when nobody is left', () => {
    const text = (...filings: Rec[]) => story(load(accounts(2010, 10), ...filings)).directors?.text
    expect(text()).toBeUndefined()
    expect(text(event('J', 'Director joined', '2011-01-01', { name: 'Asha' }), event('U', 'Director left', null, { name: 'Ravi' }))).toBe(
      'Asha, going by filings up to the one dated 1 Jan 2011. There may be others, as no dated incorporation filing names the first directors. This leaves out one director filing with no readable date.',
    )
    expect(text(event('L', 'Director left', '2011-01-01', { name: 'Asha' }))).toMatch(/^No directors we can name, going by/)
  })
})

describe('claims the filings support', () => {
  it('says the two loan filings may be the same loan, and asks if there were two', () => {
    const s = story(sample)
    expect(finding(s, 'loan-order:15-9').found.text).toContain('They may be the same loan.')
    expect(s.unplacedEvents[0]?.text).toContain('They may be the same loan.')
    expect(s.questions.find((q) => q.findingId === 'loan-order:15-9')?.text).toBe(
      'Were there two loans of ₹1.2 crore from Sample Bank, or one? If one, is 30 Jun 2019 the right date for the repayment filing?',
    )
  })
  it('links the headline to the unit finding, in every position', () => {
    expect(story(sample).headlineLink).toEqual({ text: 'See why we corrected the 2023-24 unit', findingId: UNIT })
    expect(story(sample, { [UNIT]: false }).headlineLink).toEqual({ text: 'See why the 2023-24 figures look wrong', findingId: UNIT })
    expect(story(load(accounts(2010, 10))).headlineLink).toBeNull()
    expect(story(load(accounts(2010, 500), accounts(2011, 5))).headlineLink?.text).toBe("See why we can't check the 2010-11 and 2011-12 figures")
  })
  it('softens the late title only for the year with extra time', () => {
    expect(finding(story(sample), 'late:10').title).toBe('The 2019-20 accounts came after the usual date, in a year with extra time')
    const late = load(accounts(2010, 10), accounts(2011, 11, { filed: '2012-12-01' }))
    expect(story(late).findings.map((f) => f.title)).toContain('The 2011-12 accounts look late')
  })
  it('gives every event as a filing date', () => {
    for (const choices of combinations) {
      for (const text of story(sample, choices).years.flatMap((y) => y.sentences).map((t) => t.text)) {
        expect(text).not.toMatch(/\(\d{1,2} [A-Z][a-z]{2} \d{4}\)/)
      }
    }
  })
  it('says who could confirm the unit, and explains AGM', () => {
    const s = story(sample)
    expect(s.cantTell.map((t) => t.text)).toContain('Which unit was meant in the 2023-24 accounts. The original filing or the company could confirm it.')
    expect(s.questions.at(-1)?.text).toBe("When was the yearly shareholders' meeting (AGM) for 2019-20 held, and was the accounts filing in time?")
  })
  it('marks a change that rests on this year being corrected or doubtful', () => {
    expect(sentences(story(sample), '2023-24')).toContain('Revenue rose 39.7% from the year before, using our corrected figure.')
    expect(sentences(story(sample, { [UNIT]: false }), '2023-24')).toContain("Revenue fell 98.6% from the year before, but this year's figure looks wrong.")
    const both = story(load(accounts(2010, 500), accounts(2011, 5), accounts(2012, 600, { unit: 'crores' }), accounts(2013, 600)))
    expect(sentences(both, '2012-13')).toContain('Revenue rose 20% from the year before, using our corrected figures for both years.')
  })
})
