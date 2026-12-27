import { describe, expect, it } from 'vitest'
import { formatDate, formatMoney } from '../src/format'

describe('money', () => {
  it.each([
    [0, '₹0'], [-0, '₹0'], [999, '₹999'], [1000, '₹1,000'], [77000, '₹77,000'], [99999, '₹99,999'],
    [-77000, '-₹77,000'],
    [100000, '₹1 lakh'], [1840000, '₹18.4 lakh'], [-310000, '-₹3.1 lakh'], [1005000, '₹10.05 lakh'],
    [9999499, '₹99.99 lakh'], [9999500, '₹1 crore'], [9999999, '₹1 crore'], [-9999999, '-₹1 crore'],
    [10000000, '₹1 crore'], [112460000, '₹11.25 crore'], [63800000, '₹6.38 crore'],
    [1234567 * 10000000, '₹12,34,567 crore'],
  ])('shows %d as %s', (rupees, text) => expect(formatMoney(rupees)).toBe(text))
})

describe('dates', () => {
  it.each([['2019-10-29', '29 Oct 2019'], ['2020-01-05', '5 Jan 2020'], ['2020-12-31', '31 Dec 2020']])(
    'shows %s as %s',
    (iso, text) => expect(formatDate(iso)).toBe(text),
  )
})
