import { useEffect, useMemo, useState } from 'react'
import { Chart } from './components/Chart'
import { Headline } from './components/Headline'
import { Message } from './components/Message'
import { SourceDetails } from './components/Sources'
import { Timeline } from './components/Timeline'
import { Words } from './components/Words'
import { applySwitches, buildCharts, createSourceReader, loadFile, pageText, tellStory } from './engine'
import type { LoadedFile } from './engine'

type State = { status: 'loading' } | { status: 'failed'; message: string } | { status: 'ready'; file: LoadedFile }

export function App() {
  const [state, setState] = useState<State>({ status: 'loading' })

  useEffect(() => {
    const request = new AbortController()
    fetch(`${import.meta.env.BASE_URL}samples/filings.json`, { signal: request.signal })
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status))
        return response.text()
      })
      .then((text) => {
        const file = loadFile(text)
        setState(file.ok ? { status: 'ready', file } : { status: 'failed', message: file.message })
      })
      .catch(() => {
        if (!request.signal.aborted) setState({ status: 'failed', message: pageText.loadFailed })
      })
    return () => request.abort()
  }, [])

  useOpenEverythingToPrint()

  return (
    <main className="page">
      {state.status === 'loading' && <Message text={pageText.loading} />}
      {state.status === 'failed' && <Message text={state.message} failed />}
      {state.status === 'ready' && <Story file={state.file} />}
    </main>
  )
}

function Story({ file }: { file: LoadedFile }) {
  const { story, charts, sources } = useMemo(() => {
    const data = applySwitches(file)
    return { story: tellStory(file, data), charts: buildCharts(data), sources: createSourceReader(file, data) }
  }, [file])

  return (
    <>
      <Headline file={file} story={story} sources={sources} />
      {story.years.length > 0 && (
        <>
          <Chart name="revenue" title={pageText.revenueChart} hint={pageText.chartHint} chart={charts.revenue} sources={sources} />
          <Chart name="profit" title={pageText.profitChart} hint={pageText.profitScale} chart={charts.profit} sources={sources} />
        </>
      )}
      {story.chartNote && (
        <div className="chart-note">
          <p>
            <Words text={story.chartNote.text} />
          </p>
          <SourceDetails refs={story.chartNote.sources} sources={sources} />
        </div>
      )}
      <Timeline story={story} charts={charts} sources={sources} />
    </>
  )
}

/** Opens every details element for printing, then puts the page back as it was. */
function useOpenEverythingToPrint() {
  useEffect(() => {
    let opened: HTMLDetailsElement[] = []
    const open = () => {
      opened = [...document.querySelectorAll<HTMLDetailsElement>('details:not([open])')]
      for (const element of opened) element.open = true
    }
    const restore = () => {
      for (const element of opened) element.open = false
      opened = []
    }
    window.addEventListener('beforeprint', open)
    window.addEventListener('afterprint', restore)
    return () => {
      window.removeEventListener('beforeprint', open)
      window.removeEventListener('afterprint', restore)
    }
  }, [])
}
