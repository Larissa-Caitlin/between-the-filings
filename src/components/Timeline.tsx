import { Fragment, useRef } from 'react'
import type { ReactNode } from 'react'
import { pageText } from '../engine'
import type { Chart, ChartBar, SourceReader, Story, YearsOverview, YearStory } from '../engine'
import { Sentences } from './Sentences'
import { Words } from './Words'

interface Props {
  story: Story
  years: YearsOverview
  showsAll: boolean
  onShowAll: () => void
  charts: { revenue: Chart; profit: Chart }
  sources: SourceReader
  /** A year, or 'unplaced', to outline for a moment, because it just changed. */
  outlined: string | null
  /** The change bar, when it belongs next to this year, or to the unplaced list. */
  barFor: (place: string) => ReactNode
}

export function Timeline({ story, years, showsAll, onShowAll, charts, sources, outlined, barFor }: Props) {
  const list = useRef<HTMLDivElement>(null)
  const setAll = (open: boolean) => {
    for (const year of list.current?.querySelectorAll<HTMLDetailsElement>('details.year') ?? []) year.open = open
  }
  const row = (year: YearStory) => (
    <Fragment key={year.year}>
      <details id={`year-${year.year}`} className={outlined === year.year ? 'year outlined' : 'year'}>
        <summary>
          <span className="year-name">{year.year}</span>
          <h3>
            <Words text={year.title} />
          </h3>
          <YearFigures revenue={barOf(charts.revenue, year)} profit={barOf(charts.profit, year)} shareholders={year.shareholders} />
          {year.events.length > 0 && (
            <span className="year-events">
              {year.events.map((event, place) => (
                <span key={place}>
                  <Words text={event.text} />
                </span>
              ))}
            </span>
          )}
        </summary>
        <Sentences texts={year.sentences} sources={sources} />
      </details>
      {barFor(year.year)}
    </Fragment>
  )
  return (
    <>
      {story.years.length > 0 && (
        <section aria-labelledby="years-title">
          <div className="section-head">
            <h2 id="years-title">{pageText.years}</h2>
            <div className="actions">
              <button type="button" onClick={() => setAll(true)}>
                {pageText.openAll}
              </button>
              <button type="button" onClick={() => setAll(false)}>
                {pageText.closeAll}
              </button>
            </div>
          </div>
          {years.showAll !== null && !showsAll && (
            <div className="actions">
              <button type="button" onClick={onShowAll}>
                {years.showAll}
              </button>
            </div>
          )}
          <div className="years" ref={list}>
            {years.earlier.length > 0 && (
              // Always in the page, so it can be found and printed.
              <div className="earlier-years" hidden={!showsAll}>
                {years.earlier.map(row)}
              </div>
            )}
            {years.latest.map(row)}
          </div>
        </section>
      )}
      {story.directors && (
        <section aria-labelledby="directors">
          <h2 id="directors">{pageText.directors}</h2>
          <Sentences texts={[story.directors]} sources={sources} />
        </section>
      )}
      {story.unplacedEvents.length > 0 && (
        <section className={outlined === 'unplaced' ? 'unplaced outlined' : 'unplaced'} aria-labelledby="unplaced">
          <h2 id="unplaced" tabIndex={-1}>
            {pageText.unplaced}
          </h2>
          <Sentences texts={story.unplacedEvents} sources={sources} />
          {barFor('unplaced')}
        </section>
      )}
    </>
  )
}

function barOf(chart: Chart, { year }: YearStory): ChartBar | undefined {
  return chart.bars.find((bar) => bar.year === year)
}

interface FiguresProps {
  revenue: ChartBar | undefined
  profit: ChartBar | undefined
  shareholders: string | null
}

/** The year's figures, with any mark. A year with no accounts says so in its title. */
function YearFigures({ revenue, profit, shareholders }: FiguresProps) {
  const hasRevenue = revenue && revenue.sources.length > 0
  const hasProfit = profit && profit.sources.length > 0
  if (!hasRevenue && !hasProfit && shareholders === null) return null
  const main = hasRevenue ? revenue : profit
  return (
    <span className="year-figures">
      {hasRevenue && (
        <span>
          {pageText.revenue} {revenue.valueText}
        </span>
      )}
      {hasProfit && <span className={profit.below ? 'loss-text' : undefined}>{profit.valueText}</span>}
      {main?.notes[0] && <span className={`mark ${main.tone}`}>{main.notes[0]}</span>}
      {shareholders !== null && <span>{shareholders}</span>}
    </span>
  )
}
