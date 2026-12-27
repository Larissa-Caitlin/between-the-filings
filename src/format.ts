// Display formatting for money and dates. Nothing here changes stored values.

const LAKH = 1_00_000
const CRORE = 1_00_00_000
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** ₹77,000, ₹18.4 lakh, ₹11.25 crore, -₹3.1 lakh. */
export function formatMoney(rupees: number): string {
  const size = Math.round(Math.abs(rupees))
  const sign = rupees < 0 && size > 0 ? '-' : ''
  if (size < LAKH) return `${sign}₹${indianCommas(size)}`

  // Work in hundredths, so rounding happens once on a whole number.
  const lakhHundredths = Math.round(size / (LAKH / 100))
  // Just under a crore can round up to 100 lakh. That shows as 1 crore.
  if (lakhHundredths < 100 * 100) return `${sign}₹${twoDecimals(lakhHundredths)} lakh`
  return `${sign}₹${twoDecimals(Math.round(size / (CRORE / 100)))} crore`
}

/** Takes a percentage such as 54.5. Shows +54.5%, -7.6%, +12,521.8% or 0%. */
export function formatPercent(percent: number): string {
  const tenths = Math.round(Math.abs(percent) * 10)
  if (tenths === 0) return '0%'
  const decimal = tenths % 10 === 0 ? '' : `.${tenths % 10}`
  return `${percent < 0 ? '-' : '+'}${indianCommas(Math.floor(tenths / 10))}${decimal}%`
}

/** The value and unit as filed: 8.91 lakhs. Only adds commas to whole numbers. */
export function formatFiled(value: number, unit: string): string {
  return `${formatCount(value)} ${unit.trim()}`
}

/** 15000 becomes 15,000. */
export function formatCount(count: number): string {
  if (!Number.isSafeInteger(count)) return String(count)
  return `${count < 0 ? '-' : ''}${indianCommas(Math.abs(count))}`
}

/** 2019-10-29 becomes 29 Oct 2019. Expects a date the engine has already checked. */
export function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-')
  const monthName = MONTHS[Number(month) - 1]
  return year && monthName && day ? `${Number(day)} ${monthName} ${year}` : iso
}

function twoDecimals(hundredths: number): string {
  const whole = indianCommas(Math.floor(hundredths / 100))
  const decimals = String(hundredths % 100).padStart(2, '0').replace(/0+$/, '')
  return decimals === '' ? whole : `${whole}.${decimals}`
}

/** 1234567 becomes 12,34,567. */
function indianCommas(whole: number): string {
  const digits = String(whole)
  const head = digits.slice(0, -3)
  if (head === '') return digits
  return `${head.replace(/\B(?=(\d{2})+$)/g, ',')},${digits.slice(-3)}`
}
