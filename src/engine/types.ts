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
      /** What the reader can do about it. */
      nextStep: string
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
  /** The first or last year is far from its only neighbour, so nothing can confirm its unit. */
  'unchecked-unit': {
    /** One end year. Both, when the file has only two years to compare. */
    years: YearRevenue[]
    neighbour: YearRevenue | null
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
  /** The fewest records to take out so that the rest are in date order. */
  'out-of-order': { records: DatedRef[] }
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

/** What the reader chose, by finding ID. True means our reading. Anything left out is on. */
export type SwitchChoices = Readonly<Record<string, boolean>>

export type SwitchType = 'suspicious-unit' | 'revised-accounts' | 'loan-order'

export interface Switch {
  /** The ID of the finding it belongs to. */
  id: string
  type: SwitchType
  on: boolean
  /** The largest change in revenue or profit between on and off, in rupees. */
  largestChange: number
}

/**
 * our-reading: we read the figure in another unit.
 * looks-wrong: shown as filed, but the unit looks wrong.
 * revised: from the latest version, and an earlier one exists.
 * unchecked: shown as filed, but nothing can confirm the unit.
 * replaced-later: from an earlier version, and a later one exists.
 * listed-last, listed-earlier: versions with the same date, so we can't tell which is newer.
 */
export type Mark = 'our-reading' | 'looks-wrong' | 'unchecked' | 'revised' | 'replaced-later' | 'listed-last' | 'listed-earlier'

/** A figure to show, with what was filed next to it. */
export interface Figure extends FilingRef {
  rupees: number
  /** The unit used to get the rupees. */
  unit: Unit
  filedValue: number
  filedUnit: string | null
  filed: FiledDate
  marks: Mark[]
}

export interface AccountsVersion extends FilingRef {
  filed: FiledDate
  note: string | null
  /** Null when the figure is missing or can't be converted. */
  revenue: Figure | null
  profit: Figure | null
}

export type NoChangeReason =
  | 'no-figures'
  | 'first-year'
  | 'previous-year-missing'
  | 'previous-year-unreadable'
  | 'previous-year-short'
  | 'previous-revenue-not-positive'

/** Marks come from both years' revenue, so a change based on a corrected figure is marked too. */
export type RevenueChange =
  | { percent: number; reason: null; marks: Mark[] }
  | { percent: null; reason: NoChangeReason; marks: [] }

export interface YearEntry {
  year: string
  status: 'filed' | 'not-filed' | 'unreadable'
  revenue: Figure | null
  profit: Figure | null
  revenueChange: RevenueChange
  /** Null when there is no profit figure. */
  isLoss: boolean | null
  unusedVersions: AccountsVersion[]
  shareholders: (FilingRef & { count: number; filed: FiledDate }) | null
}

export interface StoryEvent {
  filing: Filing
  /** The financial year its filed date falls in. */
  year: string
  /** True when that year is before the first or after the last accounts year. */
  outsideAccountsYears: boolean
}

export interface UnplacedEvent {
  filing: Filing
  reason: 'undated' | 'date-unclear'
}

export interface Directors {
  names: string[]
  /** The filing that last changed the list. */
  lastFiling: DatedRef | null
  /** True when no dated incorporation names the first directors, so some may be missing. */
  mayBeIncomplete: boolean
  /** Director filings left out because their date is unknown. */
  undated: FilingRef[]
}

export interface DecidedData {
  switches: Switch[]
  /** Findings where we applied our reading without offering a switch. */
  noSwitch: string[]
  years: YearEntry[]
  events: StoryEvent[]
  unplacedEvents: UnplacedEvent[]
  totals: {
    latest: { year: string; revenue: Figure | null; profit: Figure | null } | null
    lossYears: string[]
    directors: Directors
  }
}

export type LoadError = Extract<ParseResult, { ok: false }>

export interface LoadedFile {
  ok: true
  company: string | null
  note: string | null
  filings: Filing[]
  findings: Finding[]
}

/** Text to show, with the records that support it. */
export interface StoryText {
  text: string
  /** Empty only when no record in the file supports the text, such as "no accounts". */
  sources: FilingRef[]
  /** Set when the text gives a corrected, doubtful or revised figure. */
  marks: Mark[]
}

export interface KeyNumber extends StoryText {
  label: string
}

export interface YearStory {
  year: string
  title: string
  /** The year's events in a few words, for the closed row. At most two, then "and 3 more". */
  events: StoryText[]
  /** "5 shareholders", for the closed row. Null when the year has no annual return that says. */
  shareholders: string | null
  /** One to four sentences. */
  sentences: StoryText[]
}

export interface FindingStory {
  findingId: string
  group: FindingGroup
  title: string
  found: StoryText
  /** What we did, with the switches as they are now. */
  did: StoryText
  /** The text for both positions. Null when there is no switch. */
  switchText: { on: StoryText; off: StoryText } | null
  /** Every record behind what we found and what we did. */
  sources: FilingRef[]
}

export interface ChartNote extends StoryText {
  /** The finding that explains the first figure it mentions. */
  findingId: string | null
  /** True when that finding has a switch. */
  canChange: boolean
}

export interface Question extends StoryText {
  findingId: string
}

export interface Story {
  headline: StoryText
  /** Goes to the finding about the first year with a corrected or doubtful unit. Null when there is none. */
  headlineLink: { text: string; findingId: string } | null
  keyNumbers: KeyNumber[]
  years: YearStory[]
  /** The directors on record. Null when no dated filing names one. */
  directors: StoryText | null
  unplacedEvents: StoryText[]
  findings: FindingStory[]
  /** Null when no figure is corrected or doubtful. */
  chartNote: ChartNote | null
  cantTell: StoryText[]
  questions: Question[]
}

export type BarTone = 'normal' | 'loss' | 'our-reading' | 'looks-wrong' | 'none'

/** One year in a chart. Positions are percentages of the chart's full range, from its lowest point. */
export interface ChartBar {
  year: string
  tone: BarTone
  /** The lower and upper ends of the bar. Equal when there is no bar. */
  from: number
  to: number
  below: boolean
  /** "₹18.4 lakh", "Loss ₹3.1 lakh" or "No accounts". */
  valueText: string
  /** "Our reading", "Filed as 8.91 lakh" and so on. */
  notes: string[]
  sources: FilingRef[]
}

export interface Chart {
  bars: ChartBar[]
  /** Where zero sits, as a percentage from the lowest point. */
  zero: number
  /** True when there are too many years to stand side by side. */
  manyYears: boolean
  /** False when there is nothing to draw. */
  hasFigures: boolean
}

/** What one filing says, for the panel that shows where a figure came from. */
export interface FilingSource {
  position: number
  title: string
  rows: { label: string; value: string }[]
}

/** The latest years, and the earlier ones to show on request. */
export interface YearsOverview {
  earlier: YearStory[]
  latest: YearStory[]
  /** "Show all 40 years". Null when every year is shown. */
  showAll: string | null
}

/** Says that some records or accounts can't be read. */
export interface SkippedNotice {
  text: string
  link: string
  /** The first finding about one of them. */
  findingId: string
}

export interface SwitchLabel {
  id: string
  title: string
  /** The choice that uses our reading. */
  on: string
  /** The choice that shows what was filed. */
  off: string
}

export type ChangePlace = 'revenue-chart' | 'profit-chart' | 'year' | 'unplaced'

/** What a flipped switch changed on the page. */
export interface ChangeMessage {
  text: string
  /** The year to look at. Null when no year changed. */
  year: string | null
  /** Where the change can be seen, best place first. Empty when nothing moved. */
  places: ChangePlace[]
  /** Names the button that goes to the first place. */
  goTo: string | null
}

/** The findings, counted and put in the order the page shows them. */
export interface FindingsOverview {
  /** "We found 12 things in these records". */
  title: string
  /** For the link at the top of the page. Null when nothing was found. */
  link: string | null
  /** Only groups that have findings. */
  groups: { group: FindingGroup; title: string; count: number; findings: FindingStory[] }[]
}
