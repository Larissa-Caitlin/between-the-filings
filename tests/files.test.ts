import { describe, expect, it } from 'vitest'
import brokenText from '../public/samples/broken.json?raw'
import emptyText from '../public/samples/empty.json?raw'
import sampleText from '../public/samples/filings.json?raw'
import longText from '../public/samples/very-long.json?raw'
import { applySwitches, buildCharts, checkFileSize, describeFile, foldYears, limitList, loadFile, skippedNotice, tellStory } from '../src/engine'
import type { LoadedFile } from '../src/engine'

function load(text: string): LoadedFile {
  const file = loadFile(text)
  if (!file.ok) throw new Error(file.message)
  return file
}
const story = (file: LoadedFile) => tellStory(file, applySwitches(file))
const MB = 1024 * 1024

describe('the sample files', () => {
  it('empty and broken say what is wrong and what to do next', () => {
    expect(loadFile(emptyText)).toMatchObject({ ok: false, code: 'empty-list', nextStep: 'Choose a file with at least one filing in it.' })
    expect(loadFile(brokenText)).toMatchObject({ ok: false, code: 'invalid-json' })
  })
  it('very long has 40 years, over 500 filings, and says it is made up', () => {
    const file = load(longText)
    expect(new TextEncoder().encode(longText).length).toBeLessThan(2 * MB)
    expect(file.filings.length).toBeGreaterThan(500)
    expect(file.note).toContain('made up')
    expect(story(file).years).toHaveLength(40)
    expect(skippedNotice(file)).toBeNull()
  })
})

describe('files that need extra words', () => {
  it('checks the size before reading, and allows exactly 2 MB', () => {
    expect(checkFileSize(2 * MB)).toBeNull()
    expect(checkFileSize(2 * MB + 1)).toMatchObject({ ok: false, code: 'too-large', message: 'This file is over 2 MB.', nextStep: 'Choose a smaller file.' })
  })
  it('gives every error a next step', () => {
    for (const text of ['', '{', '{}', '{"filings":[]}', '{"filings":[1]}', ' '.repeat(2 * MB + 1)]) {
      const result = loadFile(text)
      expect(!result.ok && result.message.length > 5 && result.nextStep.length > 5).toBe(true)
    }
  })
  it('counts skipped records and points to the first', () => {
    const event = { id: 'A', form: 'Director joined', filed: '2010-05-01', name: 'Asha' }
    const one = load(JSON.stringify({ filings: [event, null] }))
    expect(skippedNotice(one)?.text).toBe("We couldn't read 1 record in this file, so it isn't in the story.")
    const two = load(JSON.stringify({ filings: [event, null, { id: 'B' }] }))
    expect(skippedNotice(two)).toMatchObject({ text: "We couldn't read 2 records in this file, so they aren't in the story.", link: 'See which ones' })
    expect(two.findings.map((f) => f.id)).toContain(skippedNotice(two)?.findingId)
  })
  it('names a skipped record by its place when it has no ID', () => {
    const file = load('{"filings":[{"id":"A","form":"X","filed":"2010-05-01"},7,{"form":"X","filed":"2010-05-01"},{"id":"C"}]}')
    const found = story(file).findings.filter((f) => f.title.startsWith("A record we can't use")).map((f) => f.found.text)
    expect(found.map((text) => text.split('.')[0])).toEqual(['This is record 2 in the file', 'This is record 3 in the file', 'C is record 4 in the file'])
  })
  it('has nothing to draw without accounts, or when no figure can be read', () => {
    const charts = (...filings: unknown[]) => buildCharts(applySwitches(load(JSON.stringify({ filings }))))
    expect(charts({ id: 'D', form: 'Director joined', filed: '2010-05-01' }).revenue.hasFigures).toBe(false)
    const profitOnly = charts({ id: 'P', form: 'Accounts', filed: '2011-10-30', financial_year: '2010-11', unit: 'lakhs', profit: 0 })
    expect([profitOnly.revenue.hasFigures, profitOnly.profit.hasFigures]).toEqual([false, true])
  })
  it('folds a long history to the latest 10 years', () => {
    const { earlier, latest, showAll } = foldYears(story(load(longText)))
    expect([earlier.length, latest.length, showAll]).toEqual([30, 10, 'Show all 40 years'])
    expect([earlier[0]?.year, latest[0]?.year, latest[9]?.year]).toEqual(['1985-86', '2015-16', '2024-25'])
    expect(foldYears(story(load(sampleText)))).toMatchObject({ earlier: [], showAll: null })
  })
  it('limits huge lists and says how many are left out', () => {
    expect(limitList(Array(200).fill(0))).toMatchObject({ more: null })
    const { shown, more } = limitList(Array(1500).fill(0))
    expect([shown.length, more]).toEqual([200, 'and 1,300 more, not listed here'])
  })
  it('announces the company, or that there is no name', () => {
    expect(describeFile(load(sampleText))).toBe('Now showing Tarangini Packaging Private Limited.')
    expect(describeFile(load('{"filings":[{"id":"A","form":"X"}]}'))).toBe('Now showing a file with no company name.')
  })
})
