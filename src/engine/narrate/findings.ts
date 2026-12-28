// Writes the title, "what we found" and "what we did" for each finding.
import { formatCount, formatDate, formatMoney } from '../../format'
import { financialYearOf, label, versionOrder } from '../filings'
import { quote, readUnit } from '../normalise'
import { readFormKind } from '../parse'
import { MAX_LISTED, UNIT_NAMES, capitalise, counted, countedWord, dateOf, findingsOf, inWords, isDateOnly, join, listIds, listOf, listYears, moneyWithMark, profitPhrase, say, sourcesForGaps } from './shared'
import type { Context } from './shared'
import type { DatedRef, Filing, FilingRef, Finding, FindingOf, FindingStory, Mark, StoryText, YearRevenue } from '../types'

interface FindingText {
  title: string
  found: StoryText
  did: StoryText
  /** What we did with the switch off, for findings that can have one. */
  off?: StoryText
}

export function writeFinding(finding: Finding, context: Context): FindingStory {
  const { title, found, did, off } = findingText(finding, context)
  const offered = context.data.switches.find((s) => s.id === finding.id)
  const shownDid = offered && !offered.on && off ? off : did
  return {
    findingId: finding.id,
    group: finding.group,
    title,
    found,
    did: shownDid,
    sources: join([found, shownDid]).sources,
  }
}

function findingText(finding: Finding, context: Context): FindingText {
  const { filings, financialYears } = finding
  const year = financialYears[0] ?? ''
  const tell = (text: string) => say(text, filings)

  switch (finding.type) {
    case 'mixed-units': {
      const used = finding.facts.units.map(
        ({ unit, filings: records }) => `${countedWord(records.length, 'record')} in ${UNIT_NAMES[unit]}`,
      )
      return {
        title: 'Amounts filed in different units',
        found: tell(`The accounts don't all use the same unit. The file has ${listOf(used)}.`),
        did: tell('We converted every amount to rupees, so the years can be compared.'),
      }
    }
    case 'date-format': {
      const { dates } = finding.facts
      const example = dates[0]
      const text = example?.filedText.trim() ?? ''
      const one = dates.length === 1
      return {
        title: one ? 'A date written differently' : 'Dates written differently',
        found: tell(
          one
            ? `${example?.id} gives its filed date as ${text}, with the day first. We write every date year first before sorting.`
            : `${capitalise(inWords(dates.length))} records give the filed date with the day first, such as ${text}. We write every date year first before sorting.`,
        ),
        did: tell(`We read ${one ? 'it' : text} as ${dateOf(example?.iso ?? null)}.`),
      }
    }
    case 'duplicate': {
      const filing = context.filings.get(filings[0]?.position ?? NaN)
      return {
        title: 'The same filing listed more than once',
        found: tell(
          `${filings[0]?.id}${filing ? `, ${nameFiling(filing)},` : ''} is listed ${times(finding.facts.copies)} with the same content.`,
        ),
        did: tell('We count it once.'),
      }
    }
    case 'revised-accounts':
      return revisedText(finding, context)
    case 'suspicious-unit':
      return unitText(finding, context)
    case 'unchecked-unit':
      return uncheckedText(finding)
    case 'loan-order':
      return loanText(finding)
    case 'missing-accounts': {
      const { firstYear, lastYear, yearUnknown } = finding.facts
      const gap = sourcesForGaps(financialYears, context)
      return {
        title: `No accounts for ${yearsShort(financialYears)}`,
        found: say(
          `The file has accounts from ${firstYear} to ${lastYear}, but none for ${listYears(financialYears)}.${unknownYearNote(yearUnknown)}`,
          [...gap, ...yearUnknown],
        ),
        did: say(`We left ${financialYears.length === 1 ? 'that year' : 'those years'} blank. We don't estimate figures.`, gap),
      }
    }
    case 'missing-returns': {
      const { yearUnknown } = finding.facts
      const sources = sourcesForGaps(financialYears, context)
      return {
        title: `No annual return for ${yearsShort(financialYears)}`,
        found: say(
          `An annual return is a yearly form that includes the number of shareholders. The file has none for ${listYears(financialYears)}.${unknownYearNote(yearUnknown)}`,
          [...sources, ...yearUnknown],
        ),
        did: say(`We show no number of shareholders for ${financialYears.length === 1 ? 'that year' : 'those years'}.`, sources),
      }
    }
    case 'return-not-due': {
      const { years, latestFiled } = finding.facts
      const due = years.map((y) => `${y.year} is ${dateOf(y.dueDate)}`)
      return {
        title: `The file ends before the ${listYears(financialYears)} annual ${years.length === 1 ? 'return was' : 'returns were'} due`,
        found: tell(
          `The file has no annual return for ${listYears(financialYears)}. The usual date for ${listOf(due.slice(0, MAX_LISTED))}. The latest filing here is dated ${dateOf(latestFiled)}.`,
        ),
        did: tell(`We don't count ${years.length === 1 ? 'it' : 'them'} as missing. A newer copy of the records may include ${years.length === 1 ? 'it' : 'them'}.`),
      }
    }
    case 'unreadable':
      return unreadableText(finding)
    case 'conflicting-id': {
      const { versions } = finding.facts
      const listed = versions.slice(0, MAX_LISTED).map((v) => `${quote(v.form.trim())} ${filingDated(v)}`)
      return {
        title: 'One ID used for different filings',
        found: tell(
          `${filings[0]?.id} is used for ${inWords(versions.length)} filings with different content: ${listOf(listed)}${versions.length > MAX_LISTED ? ', among others' : ''}.`,
        ),
        did: tell('We kept them as separate filings.'),
      }
    }
    case 'out-of-order': {
      const count = filings.length
      return {
        title: count === 1 ? 'A filing listed out of date order' : 'Filings listed out of date order',
        found: tell(
          `${capitalise(countedWord(count, 'record'))} ${count === 1 ? 'is' : 'are'} out of date order: ${listIds(filings)}. Without ${count === 1 ? 'it' : 'them'}, the rest are in order.`,
        ),
        did: tell('We sort by filed date, and keep each place in the original file.'),
      }
    }
    case 'late': {
      const { form, filed, usualDate, days, agmExtendedByMonths: months } = finding.facts
      const name = form === 'accounts' ? `${year} accounts` : `${year} annual return`
      const verb = form === 'accounts' ? 'look' : 'looks'
      const they = form === 'accounts' ? 'they' : 'it'
      return {
        title:
          months !== null
            ? `The ${name} came after the usual date, in a year with extra time`
            : `The ${name} ${verb} late`,
        found: tell(
          `The ${name} ${form === 'accounts' ? 'were' : 'was'} filed on ${dateOf(filed)}. That is ${counted(days, 'day')} after the usual date, ${dateOf(usualDate)}.`,
        ),
        did: tell(
          months !== null
            ? `We point this out, but ${they} may not be late. Companies got ${inWords(months)} more months to hold their ${year} AGM, the yearly shareholders' meeting, and the filing date counts from that meeting.`
            : `We point this out, but ${they} may not be late. The date depends on when the yearly shareholders' meeting was held, which the file doesn't say.`,
        ),
      }
    }
    case 'short-first-year': {
      const { incorporated, days, yearEnd } = finding.facts
      return {
        title: 'The first year looks short',
        found: tell(
          `The incorporation filing is dated ${dateOf(incorporated)}. From then to ${dateOf(yearEnd)} is ${counted(days, 'day')}, not a full year.`,
        ),
        did: tell("We don't compare the next year's revenue with it."),
      }
    }
    case 'unknown-form': {
      const { forms } = finding.facts
      const listed = forms.slice(0, MAX_LISTED).map((f) => `${quote(f.form)} (${listIds(f.filings)})`)
      if (forms.length > MAX_LISTED) listed.push(`${formatCount(forms.length - MAX_LISTED)} more`)
      return {
        title: forms.length === 1 ? "A form we don't recognise" : "Forms we don't recognise",
        found: tell(`We don't know ${forms.length === 1 ? 'this form name' : 'these form names'}: ${listOf(listed)}.`),
        did: tell('We kept these filings and list them by name only.'),
      }
    }
  }
}

function revisedText(finding: FindingOf<'revised-accounts'>, { shown }: Context): FindingText {
  const { versions } = finding.facts
  const year = finding.financialYears[0] ?? ''
  const dated = versions.filter((v) => v.date !== null)
  const first = versions[0]
  const latest = dated.at(-1) ?? versions.at(-1)
  const show = (version: DatedRef | undefined): StoryText => {
    const figures = version && shown.get(version.position)
    const revenue = figures?.revenue ? `revenue of ${moneyWithMark(figures.revenue)}` : 'no usable revenue figure'
    const profit = figures?.profit ? profitPhrase(figures.profit, true) : 'no usable profit figure'
    return say(`${revenue} and ${profit}`, [version, figures?.revenue, figures?.profit])
  }
  const [a, b] = [show(first), show(latest)]
  const order = versionOrder(versions)
  if (order === 'latest-unclear' || order === 'all-unclear') {
    const tied = versions.filter((v) => v.date === latest?.date)
    const all = tied.length === 2 ? 'both' : 'all'
    const sameId = tied.every((v) => v.id === latest?.id) ? ` and ${all} with the ID ${latest?.id}` : ''
    const newer = tied.length === 2 ? 'newer' : 'newest'
    const allTied = order === 'all-unclear'
    const earlier = allTied ? '' : ` The first, ${filingDated(first)}, shows ${a.text}.`
    const count = `Accounts for ${year} were filed ${times(versions.length)}`
    const dates = allTied && tied.length === versions.length
      ? `${count}, ${all} ${filingDated(latest)}${sameId}.`
      : `${count}.${earlier} ${capitalise(inWords(tied.length))} are ${filingDated(latest)}${sameId}.`
    return {
      title: `${capitalise(inWords(versions.length))} versions of the ${year} accounts`,
      found: say(
          `${dates}${allTied ? ` The one listed first shows ${a.text}.` : ''} The one listed last shows ${b.text}. We can't tell which is ${newer}.`,
          finding.filings,
        ),
      did: say(`We can't tell which is ${newer}, so we show the one listed last in the file.`, [latest]),
      off: allTied
        ? say('We show the one listed first in the file.', [first])
        : say(`We show the first version, ${filingDated(first)}, which was replaced later.`, [first]),
    }
  }
  const byNote = order === 'by-note'
  return {
    title: `${capitalise(inWords(versions.length))} versions of the ${year} accounts`,
    found: say(
        first === latest
          ? `Accounts for ${year} were filed more than once. The only version with a readable date, ${filingDated(first)}, shows ${a.text}.`
          : `Accounts for ${year} were filed ${times(versions.length)}. The first, ${filingDated(first)}, shows ${a.text}. The latest, ${filingDated(latest)}, shows ${b.text}.${byNote ? ' The dates don\'t settle which is newer, but only that one is marked "Revised" in its note.' : ''}`,
        finding.filings,
      ),
    did: say(byNote ? 'We use the one marked "Revised" as the latest, going by the note in that filing.' : `We use the latest version, ${filingDated(latest)}.`, [latest]),
    off: say(`We show the first version, ${filingDated(first)}, which was replaced later.`, [first]),
  }
}

function unitText(finding: FindingOf<'suspicious-unit'>, context: Context): FindingText {
  const { facts, filings } = finding
  const year = finding.financialYears[0] ?? ''
  const filedUnit = facts.filedUnit === null ? null : readUnit(facts.filedUnit)
  const filedName = filedUnit === null ? 'the filed unit' : UNIT_NAMES[filedUnit]
  // The check used our reading of an earlier year, and the later year as filed. The text says so.
  const flagged = new Set(findingsOf(context, 'suspicious-unit').map((f) => f.filings[0]?.position))
  const [beforeMarks, afterMarks]: Mark[][] = [
    flagged.has(facts.before.position) ? ['our-reading'] : [],
    flagged.has(facts.after.position) ? ['looks-wrong'] : [],
  ]
  const before = `${formatMoney(facts.before.rupees)} in ${facts.before.year}${beforeMarks?.length ? ' (our reading)' : ''}`
  const after = `${formatMoney(facts.after.rupees)} in ${facts.after.year}${afterMarks?.length ? ' (as filed, but it looks wrong)' : ''}`
  const around = [facts.before, facts.after]
  const found: StoryText = say(
      `The ${year} accounts give revenue of ${formatMoney(facts.rupees)} as filed. The nearest years with revenue show ${before} and ${after}.`,
      [...filings, ...around],
    )
  const title = `The ${year} figures look wrong`
  const { suggestedUnit, suggestedRupees } = facts
  if (suggestedUnit === null || suggestedRupees === null) {
    return {
      title,
      found,
      did: say("We couldn't find one other unit that clearly fits, so we show the figures as filed and mark them as doubtful.", filings),
    }
  }
  return {
    title,
    found,
    did: say(
        `We read the figures in ${UNIT_NAMES[suggestedUnit]}, not ${filedName}. That makes revenue ${formatMoney(suggestedRupees)}, which fits the years on either side. This is our reading, not what was filed.`,
        [...filings, ...around],
      ),
    off: say(
        `We show the figures as filed, in ${filedName}. Read in ${UNIT_NAMES[suggestedUnit]}, revenue would be ${formatMoney(suggestedRupees)}, which fits the years on either side.`,
        [...filings, ...around],
      ),
  }
}

/** The first or last year, far from the only year next to it. */
function uncheckedText({ facts, filings }: FindingOf<'unchecked-unit'>): FindingText {
  const { years, neighbour } = facts
  const [first, second] = years
  const amount = (year: YearRevenue | null | undefined) => `${formatMoney(year?.rupees ?? 0)} in ${year?.year}`
  const refs = [...filings, neighbour]
  return {
    title: `We can't check the ${listOf(years.map(({ year }) => year))} figures`,
    found: say(
        `Revenue is ${amount(first)} and ${amount(neighbour ?? second)}. One is more than 20 times the other, so a unit may be wrong. There is no year on the other side to compare with.`,
        refs,
      ),
    did: say(`We show the figures as filed, and don't use ${years.length === 1 ? 'that year' : 'those years'} to say whether revenue grew or fell.`, filings),
  }
}

function loanText(finding: FindingOf<'loan-order'>): FindingText {
  const { lender, rupees, repaid, registered, listedBefore, listedAfter } = finding.facts
  const next = [listedBefore, listedAfter].filter((r) => r !== null).filter((r) => r.date !== null)
  const allLater = next.length > 0 && next.every((r) => repaid.date !== null && r.date !== null && r.date > repaid.date)
  const place =
    next.length === 2
      ? `between filings dated ${dateOf(next[0]?.date ?? null)} and ${dateOf(next[1]?.date ?? null)}`
      : `next to a filing dated ${dateOf(next[0]?.date ?? null)}`
  const hint =
    next.length === 0
      ? ''
      : ` In the file, the repayment is listed ${place}. ${allLater ? 'That hints that its date may be wrong, but it is not proof.' : "That doesn't tell us which date is right."}`
  const sources = [repaid, registered, ...next]
  return {
    title: 'A loan repayment dated before the loan',
    found: say(
      `The repayment of ${formatMoney(rupees)} to ${lender} was filed on ${dateOf(repaid.date)}. A loan of the same amount from the same lender was registered later, in a filing dated ${dateOf(registered.date)}. They may be the same loan.${hint}`,
      sources,
    ),
    did: say('We treat the repayment date as unclear and leave it out of every year.', [repaid]),
    off: say(
      `We use the filed date, which puts the repayment in ${repaid.date === null ? 'no year' : label(financialYearOf(repaid.date))}.`,
      [repaid],
    ),
  }
}

function unreadableText({ facts, filings }: FindingOf<'unreadable'>): FindingText {
  const record = filings[0]
  const place = record?.id
    ? `${record.id} is record ${record.position} in the file.`
    : `This is record ${record?.position} in the file.`
  // Names the record, so several of these can be told apart before they are opened.
  const named = (title: string) => `${title}: ${record?.id ?? `record ${record?.position}`}`
  const reasons = facts.problems.map(({ code, message }) =>
    code === 'missing-revenue'
      ? 'The accounts give no revenue figure.'
      : code === 'missing-profit'
        ? 'The accounts give no profit figure.'
        : code === 'no-figures'
          ? 'The accounts give no revenue or profit figure.'
          : (message ?? ''),
  )
  if (isDateOnly(facts)) {
    const isMissing = facts.problems.some(({ code }) => code === 'missing-date')
    const state = isMissing ? 'is missing' : "can't be read"
    const figures = facts.form !== null && readFormKind(facts.form) === 'accounts' ? ', including its figures' : ''
    return {
      title: named(isMissing ? 'A filing with no date' : "A date we can't read"),
      found: say(`${place} ${reasons.filter(Boolean).join(' ')}`, filings),
      did: say(`Only the date ${state}. We kept the rest of the record${figures}.`, filings),
    }
  }
  return {
    title: named(facts.skipped ? "A record we can't use" : 'A record with a gap'),
    found: say(`${place} ${reasons.filter(Boolean).join(' ')}`, filings),
    did: say(
      facts.skipped ? 'We left this record out.' : 'We kept the record, and left out only the part that is missing or unclear.',
      filings,
    ),
  }
}

function unknownYearNote(refs: readonly FilingRef[]): string {
  if (refs.length === 0) return ''
  return ` The year on ${listIds(refs)} can't be read, so ${refs.length === 1 ? 'it' : 'one of them'} may belong here.`
}

function nameFiling(filing: Filing): string {
  const year = filing.financialYear ? ` for ${filing.financialYear.filedText.trim()}` : ''
  if (filing.kind === 'accounts') return `the accounts${year}`
  if (filing.kind === 'annual-return') return `the annual return${year}`
  return `a filing for ${quote(filing.form.trim())}`
}

function filingDated(record: DatedRef | undefined): string {
  return record?.date ? `dated ${formatDate(record.date)}` : 'with no readable date'
}

function times(count: number): string {
  return count === 2 ? 'twice' : `${inWords(count)} times`
}

/** For titles: 2020-21, or "two years". */
function yearsShort(years: readonly string[]): string {
  return years.length === 1 ? (years[0] ?? '') : `${inWords(years.length)} years`
}
