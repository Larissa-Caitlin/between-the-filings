import { describe, expect, it } from 'vitest'
import sampleText from '../public/samples/filings.json?raw'
import { applySwitches, buildCharts, createSourceReader, describeChange, labelSwitch, loadFile, skippedNotice, tellStory } from '../src/engine'
import type { LoadedFile, Mark, SwitchChoices } from '../src/engine'

type Rec = Record<string, unknown>
const read = (filings: unknown[], company = 'Acme Limited') => loadFile(JSON.stringify({ company, filings }))
function load(filings: unknown[], company?: string): LoadedFile {
  const file = read(filings, company)
  if (!file.ok) throw new Error(file.message)
  return file
}
const story = (file: LoadedFile, choices: SwitchChoices = {}) => tellStory(file, applySwitches(file, choices))
const fy = (start: number) => `${start}-${String((start + 1) % 100).padStart(2, '0')}`
const accounts = (start: number, revenue: unknown, more: Rec = {}): Rec => ({
  id: `AC${start}`, form: 'Accounts', filed: `${start + 1}-10-30`, financial_year: fy(start), unit: 'lakhs', revenue, profit: 1, ...more,
})
const idsOf = (file: LoadedFile, type: string) => file.findings.filter((f) => f.type === type).map((f) => f.id)
const find = (file: LoadedFile, id: string, choices: SwitchChoices = {}) => story(file, choices).findings.find((f) => f.findingId === id)!

describe('a file with only bad records', () => {
  const nextStep = (...filings: unknown[]) => {
    const file = read(filings)
    return file.ok ? 'ok' : file.nextStep
  }
  it('gives the real reason', () => {
    expect(nextStep(accounts(2010, 'ten'))).toBe("The revenue isn't a usable number. Correct this, then choose the file again.")
    expect(nextStep(accounts(2010, 'a'), accounts(2011, 'b')))
      .toBe("The revenue isn't a usable number. The same problem is in every record. Correct this, then choose the file again.")
  })
  it('lists different reasons once, up to three', () => {
    expect(nextStep({ form: 'Accounts' }, { form: 'X' }, 7)).toBe(
      "Record 1: The filing ID is missing. Record 3: This record isn't a set of named fields. Correct these, then choose the file again.",
    )
    expect(nextStep({ form: 'A' }, 7, { id: 'A' }, accounts(2010, 'x'))).toMatch(/Record 3: The form type is missing\. There are other problems too\. Correct these/)
  })
})

describe('a broken date with good figures', () => {
  const file = load([accounts(2010, 10), accounts(2011, 12, { filed: '31/02/2012' })])
  const id = 'unreadable:2'
  it("says only the date can't be read, everywhere", () => {
    const s = story(file)
    const { title, found, did } = find(file, id)
    expect(title).toBe("A date we can't read: AC2011")
    expect(found.text).toBe('AC2011 is record 2 in the file. The filed date "31/02/2012" isn\'t a real date we can read.')
    expect(did.text).toBe("Only the date can't be read. We kept the rest of the record, including its figures.")
    expect(s.cantTell.map((t) => t.text)).toContain("When AC2011 was filed. Only its date can't be read.")
    expect(s.questions.map((q) => q.text)).toContain('On what date was AC2011 filed?')
    expect(s.headline.text).toBe('Acme grew from ₹10 lakh in revenue in 2010-11 to ₹12 lakh in 2011-12, with no losses in the accounts we found.')
    expect(skippedNotice(file)).toBeNull()
  })
  it('keeps the wider wording when something else is wrong too', () => {
    const both = load([accounts(2010, 10), accounts(2011, 12, { filed: 'soon', unit: 'millions' })])
    expect(find(both, id).title).toMatch(/^A record with a gap: /)
  })
  it('says when there is no date, and mentions figures only for accounts', () => {
    const none = load([accounts(2010, 10), { id: 'D', form: 'Director joined', name: 'N' }])
    expect(find(none, id).title).toBe('A filing with no date: D')
    expect(find(none, id).did.text).toBe('Only the date is missing. We kept the rest of the record.')
  })
})

describe('the notice at the top', () => {
  const text = (...filings: unknown[]) => skippedNotice(load(filings))?.text
  it.each([
    ['an unknown unit', { unit: 'millions' }], ['no unit', { unit: null }], ['no figures', { revenue: null, profit: null }],
    ['a year that is not real', { financial_year: '2011-13' }],
  ])('shows for accounts with %s', (_name, change) => {
    const file = load([accounts(2010, 10), accounts(2011, 12, change)])
    expect(skippedNotice(file)).toEqual({
      text: "We couldn't use the figures in 1 accounts filing, so its revenue and profit aren't in the story.", link: 'See which one', findingId: 'unreadable:2',
    })
  })
  it('counts skipped records and unreadable accounts apart', () => {
    expect(text(accounts(2010, 10), 7, accounts(2011, 1, { unit: 'x' }), accounts(2012, 1, { unit: 'y' })))
      .toBe("We couldn't read 1 record in this file, so it isn't in the story. We couldn't use the figures in 2 accounts filings, so their revenue and profit aren't in the story.")
  })
  it('stays away when one figure can still be used', () => {
    expect(text(accounts(2010, 10), accounts(2011, 12, { profit: null }))).toBeUndefined()
  })
})

describe('versions with the same date', () => {
  const id = 'revised-accounts:2010-11'
  const file = load([accounts(2010, 10), accounts(2010, 12, { id: 'B' }), accounts(2011, 15)])
  const off = { [id]: false }
  const texts = (f: LoadedFile, choices: SwitchChoices = {}) => {
    const s = story(f, choices)
    return [s.headline, ...s.years.flatMap((y) => y.sentences), ...s.findings.flatMap((x) => [x.found, x.did]), ...s.questions, ...(s.chartNote ? [s.chartNote] : [])].map((t) => t.text).join('\n')
  }
  it("doesn't call either one the latest", () => {
    for (const choices of [{}, off]) {
      expect(texts(file, choices)).not.toMatch(/latest version|first version|replaced later/i)
      const marks = applySwitches(file, choices).years.flatMap((y) => [...(y.revenue?.marks ?? []), ...y.unusedVersions.flatMap((v) => v.revenue?.marks ?? [])])
      expect(marks.filter((m: Mark) => m === 'revised' || m === 'replaced-later')).toEqual([])
    }
  })
  it("says we can't tell, and shows the one listed last", () => {
    const { found, did } = find(file, id)
    expect(found.text).toBe(
      "Accounts for 2010-11 were filed twice, both dated 30 Oct 2011. The one listed first shows revenue of ₹10 lakh and a profit of ₹1 lakh. The one listed last shows revenue of ₹12 lakh and a profit of ₹1 lakh. We can't tell which is newer.",
    )
    expect(did.text).toBe("We can't tell which is newer, so we show the one listed last in the file.")
    expect(find(file, id, off).did.text).toBe('We show the one listed first in the file.')
    const bar = (choices: SwitchChoices) => buildCharts(applySwitches(file, choices)).revenue.bars[0]
    expect(bar({})).toMatchObject({ valueText: '₹12 lakh', notes: ['Listed last'] })
    expect(bar(off)).toMatchObject({ valueText: '₹10 lakh', notes: ['Listed first'] })
    expect(story(file).chartNote).toMatchObject({ text: 'The 2010-11 accounts have more than one version with the same date.', findingId: id, canChange: true })
  })
  it('labels the choices by place', () => {
    expect(labelSwitch(file.findings.find((f) => f.id === id)!)).toMatchObject({ on: 'Listed last', off: 'Listed first' })
    expect(describeChange(file, applySwitches(file), applySwitches(file, off), id)?.text).toBe('2010-11 revenue is now ₹10 lakh.')
  })
  it('says so when the ID is the same too, or when neither has a date', () => {
    const sameId = load([accounts(2010, 10), accounts(2010, 12)])
    expect(find(sameId, id).found.text).toContain('were filed twice, both dated 30 Oct 2011 and both with the ID AC2010.')
    const undated = load([accounts(2010, 10, { filed: null }), accounts(2010, 12, { filed: null, id: 'B' })])
    expect(find(undated, id).found.text).toContain('were filed twice, both with no readable date.')
  })
  it('keeps "first version" when an earlier one has its own date', () => {
    const three = load([accounts(2010, 9, { id: 'A', filed: '2011-09-01' }), accounts(2010, 10), accounts(2010, 12, { id: 'B' })])
    expect(labelSwitch(three.findings.find((f) => f.id === id)!)).toMatchObject({ on: 'Listed last', off: 'First version' })
    expect(find(three, id).found.text).toContain("The first, dated 1 Sep 2011, shows revenue of ₹9 lakh and a profit of ₹1 lakh. Two are dated 30 Oct 2011. The one listed last shows revenue of ₹12 lakh")
  })
  it('goes by the note when exactly one is marked "Revised", wherever it is listed', () => {
    const revised = accounts(2010, 12, { id: 'B', note: 'Revised' })
    for (const filings of [[accounts(2010, 10), revised], [revised, accounts(2010, 10)]]) {
      const settled = load([...filings, accounts(2011, 15)])
      const year = applySwitches(settled).years[0]
      expect(year?.revenue).toMatchObject({ id: 'B', marks: ['revised'] })
      expect(year?.unusedVersions[0]?.revenue).toMatchObject({ id: 'AC2010', marks: ['replaced-later'] })
      expect(labelSwitch(settled.findings.find((f) => f.id === id)!)).toMatchObject({ on: 'Latest version', off: 'First version' })
      const { found, did } = find(settled, id)
      expect(found.text).toContain('The latest, dated 30 Oct 2011, shows revenue of ₹12 lakh')
      expect(found.text).toContain('only that one is marked "Revised" in its note.')
      expect(did.text).toBe('We use the one marked "Revised" as the latest, going by the note in that filing.')
      expect(texts(settled)).not.toContain("can't tell")
    }
  })
  it("still can't tell when both are marked, or neither is", () => {
    const both = load([accounts(2010, 10, { note: 'Revised' }), accounts(2010, 12, { id: 'B', note: 'Revised' })])
    expect(find(both, id).did.text).toContain("We can't tell which is newer")
    const other = load([accounts(2010, 10, { note: 'Draft' }), accounts(2010, 12, { id: 'B' })])
    expect(find(other, id).did.text).toContain("We can't tell which is newer")
  })
  it('still says latest when the dates differ', () => {
    const clear = load([accounts(2010, 10), accounts(2010, 12, { id: 'B', filed: '2011-12-01' })])
    expect(labelSwitch(clear.findings.find((f) => f.id === id)!)).toMatchObject({ on: 'Latest version', off: 'First version' })
  })
})

describe('a profit of zero', () => {
  const file = load([accounts(2010, 10, { profit: 0 })])
  it('is break-even everywhere', () => {
    const s = story(file)
    expect(buildCharts(applySwitches(file)).profit.bars[0]?.valueText).toBe('Break-even')
    expect(s.keyNumbers[1]).toMatchObject({ label: 'Profit in 2010-11', text: 'Break-even' })
    expect(s.years[0]?.sentences[0]?.text).toBe('Revenue was ₹10 lakh and the company broke even.')
    const rows = createSourceReader(file, applySwitches(file)).read(file.filings)[0]?.rows
    expect(rows?.find((r) => r.label === 'Profit')?.value).toContain('shown as break-even')
  })
  it('and when a choice leads to it', () => {
    const two = load([accounts(2010, 10, { profit: 0 }), accounts(2010, 10, { id: 'B', filed: '2011-12-01' })])
    const change = describeChange(two, applySwitches(two), applySwitches(two, { 'revised-accounts:2010-11': false }), 'revised-accounts:2010-11')
    expect(change?.text).toBe('2010-11 profit is now break-even.')
  })
})

describe('short company names', () => {
  it.each([
    ['AB Limited', 'AB Limited'], ['3M Pvt Ltd', '3M Pvt Ltd'], ['A.B. Private Limited', 'A.B. Private Limited'],
    ['ABC Limited', 'ABC'], ['अ ब Limited', 'अ ब Limited'],
  ])('%s becomes %s', (name, shown) => {
    expect(story(load([accounts(2010, 10), accounts(2011, 20)], name)).headline.text.startsWith(`${shown} grew`)).toBe(true)
  })
})

describe("a first or last year we can't check", () => {
  const sample = JSON.parse(sampleText) as { filings: Rec[] }
  it('last year: adds a finding, corrects nothing, and leaves it out of the headline', () => {
    const file = load(sample.filings.slice(0, -1))
    expect(idsOf(file, 'unchecked-unit')).toEqual(['unchecked-unit:2023-24'])
    expect(applySwitches(file).years.at(-1)?.revenue).toMatchObject({ rupees: 891000, marks: ['unchecked'] })
    const s = story(file)
    expect(s.headline.text).toMatch(/^Acme grew from ₹18\.4 lakh in revenue in 2016-17 to ₹6\.38 crore in 2022-23, .* we can't check the 2023-24 figures\.$/)
    expect(s.keyNumbers[0]?.label).toBe('Revenue in 2023-24, unit not checked')
    expect(s.years.at(-1)?.title).toBe("Figures we can't check")
    expect(s.years.at(-1)?.sentences.map((t) => t.text)).toEqual([
      "Revenue was ₹8.91 lakh and profit was ₹77,000 as filed, but we can't check the unit.",
      "Revenue fell 98.6% from the year before, but we can't check the 2023-24 figure.",
    ])
    expect(find(file, 'unchecked-unit:2023-24')).toMatchObject({ group: 'cant-fix', title: "We can't check the 2023-24 figures" })
    expect(s.chartNote).toMatchObject({ text: "We can't check the unit of the 2023-24 figures.", findingId: 'unchecked-unit:2023-24', canChange: false })
  })
  it('first year', () => {
    const file = load([accounts(2010, 1000), accounts(2011, 10), accounts(2012, 12)])
    expect(idsOf(file, 'unchecked-unit')).toEqual(['unchecked-unit:2010-11'])
    expect(story(file).headline.text).toBe("Acme grew from ₹10 lakh in revenue in 2011-12 to ₹12 lakh in 2012-13, with no losses in the accounts we found. We can't check the 2010-11 figures.")
    expect(story(file).years[1]?.title).toBe("Revenue fell 99%, but we can't check the year before")
  })
  it('only two years: neither can be checked, so no growth or fall is claimed', () => {
    const file = load([accounts(2010, 500), accounts(2011, 5)])
    expect(file.findings.filter((f) => f.type === 'unchecked-unit').map((f) => f.financialYears)).toEqual([['2010-11', '2011-12']])
    expect(story(file).headline.text).toBe("This file has revenue for Acme in two years, but we can't say whether it grew or fell. We can't check the 2010-11 and 2011-12 figures.")
  })
  it('needs more than 20 times, and compares with a neighbour we corrected', () => {
    expect(idsOf(load([accounts(2010, 10), accounts(2011, 200)]), 'unchecked-unit')).toEqual([])
    expect(idsOf(load([accounts(2010, 500), accounts(2011, 5), accounts(2012, 510)]), 'unchecked-unit')).toEqual([])
    expect(idsOf(load(sample.filings), 'unchecked-unit')).toEqual([])
  })
})

describe('the fewest records out of order', () => {
  const dated = (...dates: string[]) => load(dates.map((filed, i) => ({ id: `R${i + 1}`, form: 'Loan registered', filed })))
  const named = (file: LoadedFile) => file.findings.filter((f) => f.type === 'out-of-order').flatMap((f) => f.filings.map((r) => r.id))
  it('names S1129 and S1190 in the sample file', () => {
    const file = load((JSON.parse(sampleText) as { filings: Rec[] }).filings)
    expect(named(file)).toEqual(['S1129', 'S1190'])
    expect(find(file, 'out-of-order').found.text).toBe('Two records are out of date order: S1129 and S1190. Without them, the rest are in order.')
  })
  it('blames one odd record, not the ones after it', () => {
    expect(named(dated('2010-01-01', '2015-01-01', '2011-01-01', '2012-01-01', '2013-01-01'))).toEqual(['R2'])
    expect(named(dated('2010-01-01', '2010-01-01', '2011-01-01'))).toEqual([])
  })
})
