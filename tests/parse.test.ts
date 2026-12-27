import { describe, expect, it } from 'vitest'
import { MAX_FILE_BYTES, parseFilings } from '../src/engine/parse'

const good = { id: 'A1', form: 'Accounts', filed: '2020-01-01', unit: 'lakhs', revenue: 1, profit: 1 }
const file = (...filings: unknown[]) => JSON.stringify({ company: 'Test Ltd', filings })

function parsed(text: string) {
  const result = parseFilings(text)
  if (!result.ok) throw new Error(result.message)
  return result
}
function failed(text: string) {
  const result = parseFilings(text)
  if (result.ok) throw new Error('Expected an error')
  return result
}

describe('files that cannot be used', () => {
  const nested = '['.repeat(200_000)
  const cases: [string, string, string][] = [
    ['an empty file', '', 'empty-file'],
    ['a file of only spaces', ' \n\t ', 'empty-file'],
    ['invalid JSON', '{"filings": [', 'invalid-json'],
    ['very deep nesting', nested, 'invalid-json'],
    ['missing filings', '{"company":"X"}', 'no-filings-list'],
    ['filings that is not a list', '{"filings":{"a":1}}', 'no-filings-list'],
    ['a bare list', '[]', 'no-filings-list'],
    ['a bare null', 'null', 'no-filings-list'],
    ['an empty list', '{"filings":[]}', 'empty-list'],
    ['a file over 2 MB', ' '.repeat(MAX_FILE_BYTES + 1), 'too-large'],
  ]
  it.each(cases)('reports %s', (_name, text, code) => {
    expect(failed(text).code).toBe(code)
  })

  it('has a different message for each of the five problems', () => {
    const texts = ['', '{', '{}', '{"filings":[]}', ' '.repeat(MAX_FILE_BYTES + 1)]
    const messages = texts.map((text) => failed(text).message)
    expect(new Set(messages).size).toBe(5)
    expect(messages.every((message) => message.length > 0)).toBe(true)
  })

  it('counts bytes, not characters, and allows exactly 2 MB', () => {
    const text = file(good)
    expect(parseFilings(text.padEnd(MAX_FILE_BYTES)).ok).toBe(true)
    expect(failed(text.padEnd(MAX_FILE_BYTES + 1)).code).toBe('too-large')
    // Three bytes each, so well under the limit in characters but over it in bytes.
    expect(failed('₹'.repeat(MAX_FILE_BYTES / 2)).code).toBe('too-large')
  })

  it('does not throw when given something that is not text', () => {
    expect(failed(undefined as unknown as string).code).toBe('invalid-json')
  })

  it('reports an error when every record is bad', () => {
    const result = failed(file(null, {}))
    expect(result.code).toBe('no-usable-records')
    expect(result.skipped).toHaveLength(2)
  })
})

describe('records', () => {
  it('reads a file that starts with a byte order mark', () => {
    expect(parsed('\uFEFF' + file(good)).filings).toHaveLength(1)
  })

  it('skips a bad record, keeps the rest and says where it was', () => {
    const { filings, skipped } = parsed(file(good, { ...good, id: 'A2', form: undefined }, { ...good, id: 'A3' }))
    expect(filings.map((f) => [f.id, f.position])).toEqual([['A1', 1], ['A3', 3]])
    expect(skipped).toEqual([{ position: 2, id: 'A2', form: null, financialYear: null, reason: 'The form type is missing.' }])
  })

  it.each([
    ['null', null, null, /named fields/],
    ['a list', [], null, /named fields/],
    ['no ID', { ...good, id: undefined }, null, /ID is missing/],
    ['a blank ID', { ...good, id: ' ' }, null, /ID is missing/],
    ['a number as ID', { ...good, id: 7 }, '7', /ID isn't text/],
    ['no form', { ...good, form: null }, 'A1', /form type is missing/],
    ['text as revenue', { ...good, revenue: '12' }, 'A1', /revenue isn't a usable number/],
    ['a number as unit', { ...good, unit: 5 }, 'A1', /unit isn't text/],
    ['directors that are not names', { ...good, directors: [1] }, 'A1', /list of names/],
  ])('skips %s', (_name, record, id, reason) => {
    const { filings, skipped } = parsed(file(good, record))
    expect(filings).toHaveLength(1)
    expect(skipped).toHaveLength(1)
    expect(skipped[0]).toMatchObject({ position: 2, id })
    expect(skipped[0]?.reason).toMatch(reason)
  })

  it.each([
    ['left out', undefined, null],
    ['null', null, null],
    ['blank', ' ', ' '],
    ['impossible', '31/02/2020', '31/02/2020'],
    ['a number', 2020, '2020'],
    ['true', true, 'true'],
    ['a list holding a real date', ['2020-01-01'], '["2020-01-01"]'],
  ])('keeps a record whose filed date is %s', (_name, filed, kept) => {
    const { filings, skipped } = parsed(file({ ...good, filed }))
    expect(skipped).toEqual([])
    expect(filings[0]).toMatchObject({ id: 'A1', filed: kept, revenue: 1, profit: 1 })
  })

  it('does not throw on a deeply nested date', () => {
    const deep = '['.repeat(100_000) + ']'.repeat(100_000)
    const { filings } = parsed(file({ ...good, filed: 'X' }).replace('"X"', deep))
    expect(filings[0]).toMatchObject({ id: 'A1', revenue: 1 })
  })

  it('saves the form and year of a skipped record when they can be read', () => {
    const { skipped } = parsed(file(
      good,
      { ...good, financial_year: '2018-19', revenue: 'x' },
      { ...good, form: 5, financial_year: 2018, revenue: 'x' },
      null,
    ))
    expect(skipped.map((s) => [s.position, s.form, s.financialYear])).toEqual([
      [2, 'Accounts', '2018-19'],
      [3, null, null],
      [4, null, null],
    ])
  })

  it('skips a number too big to read', () => {
    const text = file(good, good).replace(/"revenue":1/, '"revenue":1e999')
    expect(parsed(text).skipped).toHaveLength(1)
  })

  it('keeps an unknown form type and marks it', () => {
    const { filings, skipped } = parsed(file({ ...good, form: 'Mystery form' }, { ...good, form: '__proto__' }))
    expect(filings.map((f) => [f.form, f.kind])).toEqual([['Mystery form', 'unknown'], ['__proto__', 'unknown']])
    expect(skipped).toEqual([])
  })
})
