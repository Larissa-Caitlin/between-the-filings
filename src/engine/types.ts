// Shared types for the engine. Types only, no code.

export type FormKind =
  | 'incorporation'
  | 'accounts'
  | 'annual-return'
  | 'share-allotment'
  | 'loan-registered'
  | 'loan-repaid'
  | 'director-joined'
  | 'director-left'
  | 'unknown'

/** One record as read from the file. Values are exactly as filed. */
export interface RawFiling {
  /** Place in the original file, counting from 1. */
  position: number
  id: string
  /** The form name as filed. */
  form: string
  /** 'unknown' when we don't recognise the form name. */
  kind: FormKind
  /** Null when the file gives no date. A value that isn't text is kept as its JSON. */
  filed: string | null
  financialYear: string | null
  unit: string | null
  revenue: number | null
  profit: number | null
  capitalInr: number | null
  raisedInr: number | null
  amountInr: number | null
  shares: number | null
  shareholders: number | null
  lender: string | null
  name: string | null
  directors: string[] | null
  note: string | null
}

/** A record that was left out, and why. */
export interface SkippedRecord {
  position: number
  id: string | null
  /** The form name as filed, if it can be read. */
  form: string | null
  /** The financial year as filed, if it can be read. */
  financialYear: string | null
  reason: string
}

export type ParseErrorCode =
  | 'too-large'
  | 'empty-file'
  | 'invalid-json'
  | 'no-filings-list'
  | 'empty-list'
  | 'no-usable-records'

export type ParseResult =
  | {
      ok: true
      company: string | null
      note: string | null
      filings: RawFiling[]
      skipped: SkippedRecord[]
    }
  | {
      ok: false
      code: ParseErrorCode
      message: string
      skipped: SkippedRecord[]
    }

export type MoneyField = 'revenue' | 'profit' | 'capital_inr' | 'raised_inr' | 'amount_inr'

/** An amount, with the filed value kept next to the converted one. */
export interface Money {
  /** The field name in the file. Names ending in _inr are already in rupees. */
  field: MoneyField
  filedValue: number
  /** The unit text as filed. Null when none was given, or for _inr fields. */
  filedUnit: string | null
  /** Whole rupees. Null when the amount can't be converted. */
  rupees: number | null
}

export interface FiledDate {
  /** The date text as filed. Null when the file gives no date. */
  filedText: string | null
  /** The same date as YYYY-MM-DD. Null when the date is unknown. */
  iso: string | null
}

export interface FinancialYear {
  /** The year text as filed. */
  filedText: string
  /** 2018 for 2018-19. Null when the filed text isn't a real financial year. */
  startYear: number | null
}

/** One record with its date, year and amounts converted. Nothing is corrected. */
export interface Filing {
  position: number
  id: string
  form: string
  kind: FormKind
  filed: FiledDate
  financialYear: FinancialYear | null
  revenue: Money | null
  profit: Money | null
  capital: Money | null
  raised: Money | null
  amount: Money | null
  shares: number | null
  shareholders: number | null
  lender: string | null
  name: string | null
  directors: string[] | null
  note: string | null
}

export type IssueCode =
  | 'missing-date'
  | 'invalid-date'
  | 'missing-unit'
  | 'unknown-unit'
  | 'amount-too-large'
  | 'invalid-financial-year'

/** Something we couldn't convert in a record that we kept. */
export interface NormaliseIssue {
  position: number
  id: string
  code: IssueCode
  message: string
}

export interface NormaliseResult {
  /** Sorted by filed date, then by place in the file. Undated records come last. */
  filings: Filing[]
  issues: NormaliseIssue[]
}
