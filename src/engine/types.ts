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

export type Unit = 'rupees' | 'lakhs' | 'crores'

export type FindingGroup = 'fixed' | 'our-reading' | 'cant-fix' | 'worth-knowing'

/** Points to one record. The position tells apart records that share an ID. */
export interface FilingRef {
  position: number
  id: string | null
}

export interface DatedRef extends FilingRef {
  /** YYYY-MM-DD, or null when the date is unknown. */
  date: string | null
}

export interface YearRevenue extends FilingRef {
  year: string
  rupees: number
}

/** Which figures an Accounts record doesn't give. */
export type MissingFigures = 'no-figures' | 'missing-revenue' | 'missing-profit'

export interface MissingFacts {
  firstYear: string
  lastYear: string
  /** Filings of this type whose financial year can't be read. One may belong to a missing year. */
  yearUnknown: FilingRef[]
}

/** The facts each type of finding carries. Dates are YYYY-MM-DD and money is whole rupees. */
export interface FindingFacts {
  'mixed-units': { units: { unit: Unit; filings: FilingRef[] }[] }
  'date-format': { dates: { position: number; id: string; filedText: string; iso: string }[] }
  duplicate: { copies: number; dates: { position: number; filedText: string | null; iso: string | null }[] }
  'revised-accounts': {
    versions: (DatedRef & { revenue: Money | null; profit: Money | null; note: string | null })[]
  }
  'suspicious-unit': {
    filedValue: number
    filedUnit: string | null
    rupees: number
    before: YearRevenue
    after: YearRevenue
    /** Null when no other unit fits, or more than one does. */
    suggestedUnit: Unit | null
    suggestedRupees: number | null
  }
  'loan-order': {
    lender: string
    rupees: number
    repaid: DatedRef
    registered: DatedRef
    /** The records next to the repayment in the original file. */
    listedBefore: DatedRef | null
    listedAfter: DatedRef | null
  }
  'missing-accounts': MissingFacts
  'missing-returns': MissingFacts
  'return-not-due': { years: { year: string; dueDate: string }[]; latestFiled: string }
  unreadable: {
    skipped: boolean
    form: string | null
    filedText: string | null
    /** Messages come from parse.ts or normalise.ts. Figures missing from accounts have none. */
    problems: { code: IssueCode | 'skipped' | MissingFigures; message: string | null }[]
  }
  'unknown-form': { forms: { form: string; filings: FilingRef[] }[] }
  'conflicting-id': { versions: (DatedRef & { form: string })[] }
  'out-of-order': { records: (DatedRef & { listedAfter: DatedRef })[] }
  late: {
    form: 'accounts' | 'annual-return'
    filed: string
    usualDate: string
    days: number
    /** Set when the law gave every company more time for that year's AGM. */
    agmExtendedByMonths: number | null
  }
  'short-first-year': { incorporated: string; yearStart: string; yearEnd: string; days: number }
}

export type FindingType = keyof FindingFacts

interface FindingOf<T extends FindingType> {
  /** The same file always gives the same IDs. */
  id: string
  type: T
  group: FindingGroup
  filings: FilingRef[]
  financialYears: string[]
  facts: FindingFacts[T]
}

/** Checking `type` also tells TypeScript which facts are there. */
export type Finding = { [T in FindingType]: FindingOf<T> }[FindingType]
