import { useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import { ChangeBar } from './components/ChangeBar'
import { Chart } from './components/Chart'
import { FindingLink, Findings } from './components/Findings'
import type { Choice } from './components/Findings'
import { FilePicker } from './components/FilePicker'
import { Headline } from './components/Headline'
import { Message, SafetyNet } from './components/Message'
import { Questions } from './components/Questions'
import { SourceDetails } from './components/Sources'
import { Timeline } from './components/Timeline'
import { Words } from './components/Words'
import {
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
import type { LoadedFile } from './engine'
import { useChoices } from './hooks/useChoices'
import { useFile } from './hooks/useFile'
import { useOpenToPrint } from './hooks/useOpenToPrint'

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
  const { data, change, outlinedIn, isUnplacedOutlined, choose, undo, reset, go, back, close } = useChoices(file, () => setShowsAllYears(true))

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

  const showAllYears = () => {
    flushSync(() => setShowsAllYears(true))
    // The button is gone now, so focus moves to the first year it added.
    document.querySelector<HTMLElement>('.earlier-years summary')?.focus()
  }

  /** The bar looks the same everywhere, but sits next to what the reader is using, so Tab reaches it next. */
  const bar = change && (
    <ChangeBar text={change.text} goTo={change.goTo} atChange={change.atChange} undone={change.undone} onGo={go} onBack={back} onUndo={undo} onClose={close} />
  )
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

  return (
    <>
      {/* Always in the page, so screen readers announce what appears in it. */}
      <p className="announcement" role="status">
        {change?.text}
      </p>
      <Headline file={file} story={story} sources={sources} findingsLink={overview.link} skipped={skippedNotice(file)} />
      {charts.revenue.hasFigures && (
        <Chart
          name="revenue"
          title={pageText.revenueChart}
          hint={pageText.chartHint}
          chart={charts.revenue}
          sources={sources}
          outlined={outlinedIn('revenue-chart')}
          notice={asFiledNotice}
        >
          {place === 'revenue-chart' && bar}
        </Chart>
      )}
      {charts.profit.hasFigures && (
        <Chart
          name="profit"
          title={pageText.profitChart}
          hint={pageText.profitScale}
          chart={charts.profit}
          sources={sources}
          outlined={outlinedIn('profit-chart')}
          notice={!charts.revenue.hasFigures && asFiledNotice}
        >
          {place === 'profit-chart' && bar}
        </Chart>
      )}
      {story.chartNote && (
        <div className="chart-note">
          <p>
            <Words text={story.chartNote.text} />
          </p>
          {story.chartNote.findingId !== null && (
            <FindingLink findingId={story.chartNote.findingId}>
              {story.chartNote.canChange ? pageText.seeWhyOrChange : pageText.seeWhy}
            </FindingLink>
          )}
          <SourceDetails refs={story.chartNote.sources} sources={sources} />
        </div>
      )}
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
        barFor={(id) => change?.atChange === false && change.switchId === id && bar}
      />
      <Questions story={story} sources={sources} />
    </>
  )
}
