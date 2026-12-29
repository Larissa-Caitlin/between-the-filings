import { pageText } from '../engine'
import type { FilingRef, SourceReader, YearStory } from '../engine'
import { SourcePanel } from './Sources'
import { Words } from './Words'

interface Props {
  year: YearStory
  /** The filings made for this year, or dated in it. */
  filings: readonly FilingRef[]
  sources: SourceReader
  /** Null at the first year. */
  onPrevious: ((button: HTMLElement) => void) | null
  /** Null at the last year. */
  onNext: ((button: HTMLElement) => void) | null
}

/** The selected year: its story and events, then the filings as they were filed. */
export function YearPanel({ year, filings, sources, onPrevious, onNext }: Props) {
  return (
    <aside id="year-panel" className="year-panel" aria-labelledby="year-panel-title">
      <div className="year-panel-head">
        <p className="year-panel-year">{year.year}</p>
        <div className="actions">
          <button type="button" id="previous-year" disabled={!onPrevious} onClick={(event) => onPrevious?.(event.currentTarget)}>
            {pageText.previousYear}
          </button>
          <button type="button" id="next-year" disabled={!onNext} onClick={(event) => onNext?.(event.currentTarget)}>
            {pageText.nextYear}
          </button>
        </div>
      </div>
      {/* Read out when another year is selected. */}
      <div aria-live="polite">
        <h3 id="year-panel-title">
          <span className="unseen">{year.year} </span>
          <span>
            <Words text={year.title} />
          </span>
        </h3>
      </div>
      {year.sentences.map((sentence, index) => (
        <p key={index}>
          <Words text={sentence.text} />
        </p>
      ))}
      {filings.length > 0 && (
        <>
          <h4>{pageText.asItWasFiled}</h4>
          <SourcePanel refs={filings} sources={sources} />
        </>
      )}
    </aside>
  )
}
