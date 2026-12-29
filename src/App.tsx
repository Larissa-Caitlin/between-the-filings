import { useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import { ChangeBar } from './components/ChangeBar'
import { Chart } from './components/Chart'
import { ChartNote } from './components/ChartNote'
import { FindingLink, Findings } from './components/Findings'
import type { Choice } from './components/Findings'
import { FilePicker } from './components/FilePicker'
import { Headline, KeyNumbers, PageTop } from './components/Headline'
import { Message, SafetyNet } from './components/Message'
import { Questions } from './components/Questions'
import { SourceDetails } from './components/Sources'
import { Timeline } from './components/Timeline'
import { Words } from './components/Words'
import { YearPanel } from './components/YearPanel'
import {
  applySwitches,
  buildCharts,
  createSourceReader,
  foldYears,
  groupFindings,
  labelSwitch,
  pageText,
  shownAsFiled,
  skippedNotice,
  tellStory,
} from './engine'
import type { FilingRef, LoadedFile, YearStory } from './engine'
import { useChartNote } from './hooks/useChartNote'
import { useChoices } from './hooks/useChoices'
import { useFile } from './hooks/useFile'
import { useOpenToPrint } from './hooks/useOpenToPrint'
import { useYearPanel } from './hooks/useYearPanel'
import type { ChartName } from './hooks/useYearPanel'

export function App() {
  const { state, announcement, pickerStatus, openFile, openSample, openOriginal, refuseManyFiles } = useFile()
  useOpenToPrint()

  return (
    <main className="page">
      <p className="announcement" role="status">
        {announcement}
      </p>
      {state.status === 'loading' && (
        <p className="loading" role="status">
          {pageText.loading}
        </p>
      )}
      {state.status === 'failed' && (
        <Message
          title={state.title}
          next={state.next}
          actionLabel={state.original ? pageText.tryAgain : pageText.backToOriginal}
          onAction={openOriginal}
        />
      )}
      {state.status === 'ready' && (
        <SafetyNet
          key={state.id}
          fallback={
            <Message
              title={pageText.showFailed}
              next={pageText.showFailedNext}
              actionLabel={pageText.backToOriginal}
              onAction={openOriginal}
            />
          }
        >
          <Story file={state.file} />
        </SafetyNet>
      )}
      <FilePicker
        status={pickerStatus}
        onFile={openFile}
        onSample={(name) => openSample(name)}
        onManyFiles={refuseManyFiles}
      />
    </main>
  )
}

/** The page for one file, from top to bottom. */
function Story({ file }: { file: LoadedFile }) {
  const [showsAllYears, setShowsAllYears] = useState(false)
  const { data, choices, before, change, outlinedIn, isUnplacedOutlined, choose, undo, reset, go, back, close } = useChoices(file, () => setShowsAllYears(true))
  const { choice, links } = useChartNote(file, choices)

  const { story, charts, sources, overview, switches } = useMemo(() => {
    const story = tellStory(file, data)
    const switches = new Map<string, Choice>()
    for (const { id, on } of data.switches) {
      const finding = file.findings.find((f) => f.id === id)
      const label = finding && labelSwitch(finding)
      if (label) switches.set(id, { ...label, isOn: on })
    }
    return { story, switches, charts: buildCharts(data), sources: createSourceReader(file, data), overview: groupFindings(story, data) }
  }, [file, data])

  const headlineBefore = useMemo(() => (before ? tellStory(file, applySwitches(file, before)).headline.text : null), [file, before])

  const { revenue, profit } = charts
  const hasCharts = revenue.hasFigures || profit.hasFigures
  const years = useYearPanel({
    years: hasCharts ? story.years.map((year) => year.year) : [],
    startYear: hasCharts ? (choice?.year ?? data.totals.latest?.year ?? null) : null,
    rowsOnly: revenue.manyYears || !hasCharts,
  })
  const { shown } = years
  const shownYear = story.years.find((year) => year.year === shown?.year)

  const showAllYears = () => {
    flushSync(() => setShowsAllYears(true))
    // The button is gone now, so focus moves to the first year it added.
    document.querySelector<HTMLElement>('.earlier-years summary')?.focus()
  }

  /** The bar looks the same everywhere, but sits next to what the reader is using, so Tab reaches it next. */
  const bar = change?.showsBar && (
    <ChangeBar text={change.text} goTo={change.goTo} atChange={change.atChange} undone={change.undone} onGo={go} onBack={back} onUndo={undo} onClose={close} />
  )
  const barOnChart = change?.madeOn === 'chart' && bar
  const place = change?.atChange ? change.places[0] : undefined
  const asFiled = shownAsFiled(data)
  const asFiledNotice = asFiled !== null && (
    <p className="as-filed">
      {asFiled}{' '}
      <a className="link" href="#switches">
        {pageText.toSwitches}
      </a>
    </p>
  )

  const chartNoteText = story.chartNote && (
    <>
      <p>
        <Words text={story.chartNote.text} />
      </p>
      {story.chartNote.findingId !== null && (
        <FindingLink findingId={choice?.findingId ?? story.chartNote.findingId}>
          {/* On the chart, the choice is already beside this link. */}
          {story.chartNote.canChange && !choice ? pageText.seeWhyOrChange : pageText.seeWhy}
        </FindingLink>
      )}
    </>
  )
  const panel = shownYear && (
    <YearPanel year={shownYear} filings={filingsOf(shownYear, file)} sources={sources} onPrevious={years.previous} onNext={years.next} />
  )
  const chartWithNote: ChartName = revenue.hasFigures ? 'revenue' : 'profit'
  const chartProps = (name: ChartName) => ({
    selectedYear: shown?.year ?? null,
    panel: !years.isBeside && shown?.chart === name ? (panel ?? null) : null,
    isBeside: years.isBeside,
    onSelect: years.select,
    links,
    outlined: outlinedIn(`${name}-chart`),
    note:
      choice && name === chartWithNote
        ? {
            year: choice.year,
            content: (isLate: boolean) => (
              <>
                <ChartNote choice={choice} isLate={isLate} onChoose={(on) => choose(choice.findingId, on, 'chart')}>
                  {chartNoteText}
                </ChartNote>
                {barOnChart}
              </>
            ),
          }
        : null,
  })

  return (
    <>
      {/* Always in the page, so screen readers announce what appears in it. */}
      <p className="announcement" role="status">
        {change?.text}
      </p>
      <PageTop file={file} skipped={skippedNotice(file)} />
      <div ref={years.area} className={`record${years.hasMargin ? ' with-margin' : ''}${years.isBeside ? ' panel-beside' : ''}`}>
        <Headline story={story} sources={sources} before={headlineBefore} />
        <KeyNumbers story={story} sources={sources} findingsLink={overview.link} />
        {revenue.hasFigures && (
          <Chart name="revenue" title={pageText.revenueChart} hint={pageText.chartHint} chart={revenue} notice={asFiledNotice} {...chartProps('revenue')}>
            {place === 'revenue-chart' && bar}
          </Chart>
        )}
        {years.isBeside && panel}
        {profit.hasFigures && (
          <Chart
            name="profit"
            title={pageText.profitChart}
            hint={pageText.profitScale}
            chart={profit}
            notice={!revenue.hasFigures && asFiledNotice}
            {...chartProps('profit')}
          >
            {place === 'profit-chart' && bar}
          </Chart>
        )}
        {/* With a full note on the chart, this is said there. */}
        {story.chartNote && !choice && (
          <div className="chart-note">
            {chartNoteText}
            <SourceDetails refs={story.chartNote.sources} sources={sources} />
          </div>
        )}
      </div>
      <Timeline
        story={story}
        years={foldYears(story)}
        showsAll={showsAllYears}
        onShowAll={showAllYears}
        charts={charts}
        sources={sources}
        outlined={isUnplacedOutlined ? 'unplaced' : outlinedIn('year')}
        barFor={(where) => (place === 'unplaced' ? where === 'unplaced' : place === 'year' && where === change?.year) && bar}
      />
      <Findings
        overview={overview}
        choices={switches}
        sources={sources}
        onChoose={choose}
        onReset={data.switches.some((s) => !s.on) ? reset : null}
        barFor={(id) => change?.madeOn === 'finding' && !change.atChange && change.switchId === id && bar}
      />
      <Questions story={story} sources={sources} />
    </>
  )
}

/**
 * The filings made for a year, or dated in it: its accounts first, then the rest by filed date.
 * Its sentences also name filings from the year they compare with, which are left out.
 */
function filingsOf(year: YearStory, file: LoadedFile): FilingRef[] {
  const named = new Map(year.sentences.flatMap((sentence) => sentence.sources).map((ref) => [ref.position, ref]))
  const accounts: FilingRef[] = []
  const others: FilingRef[] = []
  // The engine keeps filings in filed date order.
  for (const { position, kind, financialYear } of file.filings) {
    const ref = named.get(position)
    named.delete(position)
    if (ref && (!financialYear || financialYear.filedText.trim() === year.year)) (kind === 'accounts' ? accounts : others).push(ref)
  }
  // Any left are records we couldn't use.
  return [...accounts, ...others, ...named.values()]
}
