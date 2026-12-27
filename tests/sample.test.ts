import { describe, expect, it } from 'vitest'
import sampleText from '../public/samples/filings.json?raw'
import { normaliseFilings } from '../src/engine/normalise'
import { parseFilings } from '../src/engine/parse'

const parsed = parseFilings(sampleText)
if (!parsed.ok) throw new Error(parsed.message)
const { filings, issues } = normaliseFilings(parsed.filings)
const revenueOf = (id: string) => filings.find((f) => f.id === id)?.revenue

describe('the sample file', () => {
  it('has 19 records and none are skipped', () => {
    expect(parsed.filings).toHaveLength(19)
    expect(filings).toHaveLength(19)
    expect(parsed.skipped).toEqual([])
    expect(issues).toEqual([])
    expect(filings.filter((f) => f.kind === 'unknown')).toEqual([])
  })
  it('converts S1014 and S1204 revenue', () => {
    expect(revenueOf('S1014')?.rupees).toBe(1840000)
    expect(revenueOf('S1204')?.rupees).toBe(63800000)
  })
  it('keeps S1239 revenue exactly as filed', () => {
    expect(revenueOf('S1239')).toEqual({ field: 'revenue', filedValue: 8.91, filedUnit: 'lakhs', rupees: 891000 })
  })
  it('dates both S1081 records 2019-10-29', () => {
    const both = filings.filter((f) => f.id === 'S1081')
    expect(both.map((f) => f.filed.iso)).toEqual(['2019-10-29', '2019-10-29'])
    expect(both.map((f) => f.filed.filedText)).toEqual(['29/10/2019', '2019-10-29'])
  })
})
