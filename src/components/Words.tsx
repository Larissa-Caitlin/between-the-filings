/** Amounts and financial years, such as ₹18.4 lakh and 2024-25, with any punctuation straight after them. */
const KEEP_TOGETHER = /(-?₹[\d,.]*\d(?: (?:lakh|crore)\b)?[.,;:?)"]*|\b\d{4}-\d{2}\b[.,;:?)"]*)/

/** Shows text unchanged, but never splits an amount or a year across two lines. */
export function Words({ text }: { text: string }) {
  return text.split(KEEP_TOGETHER).map((part, index) =>
    index % 2 === 1 ? (
      <span key={index} className="together">
        {part}
      </span>
    ) : (
      part
    ),
  )
}
