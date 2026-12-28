// Turns the decided data into plain-English text, using templates only and never giving a cause.
import { buildContext } from './shared'
import { linkHeadline, writeChartNote, writeHeadline, writeKeyNumbers } from './headline'
import { writeDirectors, writeOutside, writeUnplaced, writeYear } from './years'
import { writeFinding } from './findings'
import { writeCantTell, writeQuestions } from './questions'
import type { DecidedData, LoadedFile, Story } from '../types'

export { BREAK_EVEN, UNIT_NAMES, figuresByFiling, unitName } from './shared'

/** One line for each part of the page, in the files named above. */
export function narrate(file: LoadedFile, data: DecidedData): Story {
  const context = buildContext(file, data)
  return {
    headline: writeHeadline(context),
    headlineLink: linkHeadline(context),
    keyNumbers: writeKeyNumbers(context),
    years: data.years.map((year, index) => writeYear(year, index, context)),
    directors: writeDirectors(context, file.filings),
    unplacedEvents: [
      ...data.events.filter((event) => event.outsideAccountsYears).map(writeOutside),
      ...data.unplacedEvents.map((event) => writeUnplaced(event, context)),
    ],
    findings: file.findings.map((finding) => writeFinding(finding, context)),
    chartNote: writeChartNote(context),
    cantTell: writeCantTell(context),
    questions: writeQuestions(context),
  }
}
