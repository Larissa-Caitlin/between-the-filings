import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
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
  applySwitches,
  buildCharts,
  checkFileSize,
  createSourceReader,
  describeChange,
  describeFile,
  foldYears,
  groupFindings,
  labelSwitch,
  loadFile,
  pageText,
  samples,
  shownAsFiled,
  skippedNotice,
  tabTitle,
  tellStory,
} from './engine'
import type { ChangeMessage, LoadedFile, LoadError, SwitchChoices } from './engine'

type State =
  | { status: 'loading' }
  | { status: 'failed'; title: string; next: string; original: boolean }
  /** The id is new for every file, so the choices and open rows start fresh. */
  | { status: 'ready'; file: LoadedFile; id: number }

const [ORIGINAL] = samples

export function App() {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [announcement, setAnnouncement] = useState('')
  const [pickerStatus, setPickerStatus] = useState('')
  const latest = useRef(0)

  /** Reads a file and shows it, or says what is wrong. If several are opened quickly, the last one wins. */
  const open = async (read: () => Promise<string | LoadError>, { original = false, moveFocus = true } = {}) => {
    const id = ++latest.current
    setPickerStatus(pageText.loading)
    setAnnouncement('')
    let next: State
    try {
      const text = await read()
      const file = typeof text === 'string' ? loadFile(text) : text
      next = file.ok
        ? { status: 'ready', file, id }
        : { status: 'failed', title: file.message, next: file.nextStep, original }
    } catch {
      next = original
        ? { status: 'failed', title: pageText.loadFailed, next: pageText.loadFailedNext, original }
        : { status: 'failed', title: pageText.openFailed, next: pageText.openFailedNext, original }
    }
    if (id !== latest.current) return
    flushSync(() => {
      setState(next)
      setPickerStatus('')
      setAnnouncement(next.status === 'ready' && moveFocus ? describeFile(next.file) : '')
    })
    if (!moveFocus) return
    window.scrollTo({ top: 0, behavior: 'instant' })
    document.querySelector('h1')?.focus({ preventScroll: true })
  }

  const openSample = (name: string, moveFocus = true) => open(() => fetchSample(name), { original: name === ORIGINAL.file, moveFocus })
  const openFile = (file: File) => open(async () => checkFileSize(file.size) ?? file.text())
  const openOriginal = () => openSample(ORIGINAL.file)

  useEffect(() => {
    void openSample(ORIGINAL.file, false)
    // Only once, when the page opens.
  }, [])

  useOpenEverythingToPrint()

  const company = state.status === 'ready' ? state.file.company : null
  useEffect(() => {
    document.title = tabTitle(company)
  }, [company])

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
        onManyFiles={() => setPickerStatus(pageText.manyFiles)}
      />
    </main>
  )
}

/** Samples come from this site. A reader's own file is never sent anywhere. */
async function fetchSample(name: string): Promise<string> {
  const response = await fetch(`${import.meta.env.BASE_URL}samples/${name}`)
  if (!response.ok) throw new Error(String(response.status))
  return response.text()
}

/** The last change, and what the bar at the bottom needs to show, undo and find it. */
interface Change extends ChangeMessage {
  /** Null when every switch was reset at once. */
  switchId: string | null
  before: SwitchChoices
  /** True once the reader has gone to the change. */
  atChange: boolean
  /** True when this change came from the undo button. */
  undone: boolean
}

function Story({ file }: { file: LoadedFile }) {
  const [choices, setChoices] = useState<SwitchChoices>({})
  const [change, setChange] = useState<Change | null>(null)
  const [outlined, setOutlined] = useState<ChangeMessage | null>(null)
  const [showsAllYears, setShowsAllYears] = useState(false)
  const holdStill = useHoldStill(choices)

  const { data, story, charts, sources, overview, switches } = useMemo(() => {
    const data = applySwitches(file, choices)
    const story = tellStory(file, data)
    const switches = new Map<string, Choice>()
    for (const { id, on } of data.switches) {
      const finding = file.findings.find((f) => f.id === id)
      const label = finding && labelSwitch(finding)
      if (label) switches.set(id, { ...label, isOn: on })
    }
    return { data, story, switches, charts: buildCharts(data), sources: createSourceReader(file, data), overview: groupFindings(story, data) }
  }, [file, choices])

  useEffect(() => {
    if (!outlined) return
    const timer = setTimeout(() => setOutlined(null), 2000)
    return () => clearTimeout(timer)
  }, [outlined])

  const apply = (next: SwitchChoices, switchId: string | null, resetText: string, isUndo: boolean) => {
    holdStill()
    const message: ChangeMessage | null =
      switchId === null
        ? { text: resetText, year: null, places: [], goTo: null }
        : describeChange(file, data, applySwitches(file, next), switchId)
    // Stay at the change only if the new one can be seen in the same place.
    const atChange = isUndo && change?.atChange === true && message !== null && message.places[0] === change.places[0]
    const nextChange = message && { ...message, switchId, before: choices, atChange, undone: isUndo && change?.undone !== true }
    flushSync(() => {
      setChoices(next)
      setChange(nextChange)
      setOutlined(atChange ? message : null)
    })
  }

  const choose = (id: string, on: boolean) => {
    apply({ ...choices, [id]: on }, id, '', false)
    uncoverSwitch(id)
  }
  const undo = () => {
    if (!change) return
    apply(change.before, change.switchId, isChanged(change.before) ? pageText.resetUndone : pageText.resetDone, true)
    // The bar may have moved to another part of the page.
    document.getElementById('undo')?.focus({ preventScroll: true })
    if (!change.atChange) uncoverSwitch(change.switchId)
  }
  const reset = () => {
    apply({}, null, pageText.resetDone, false)
    // The reset button is gone now, so keep the keyboard where it was.
    document.getElementById('switches')?.focus({ preventScroll: true })
    uncoverSwitch(null)
  }

  const go = () => {
    if (!change) return
    flushSync(() => {
      setChange({ ...change, atChange: true })
      setOutlined(change)
    })
    const target = findChange(change)
    if (target?.closest('[hidden]')) flushSync(() => setShowsAllYears(true))
    show(target)
  }
  const showAllYears = () => {
    flushSync(() => setShowsAllYears(true))
    // The button is gone now, so focus moves to the first year it added.
    document.querySelector<HTMLElement>('.earlier-years summary')?.focus()
  }
  const back = () => {
    if (!change) return
    flushSync(() => setChange({ ...change, atChange: false }))
    show(findSwitch(change.switchId))
  }
  const close = () => {
    if (!change) return
    flushSync(() => setChange(null))
    const target = change.atChange ? findChange(change) : findSwitch(change.switchId)
    target?.focus({ preventScroll: true })
  }

  /** The bar looks the same everywhere, but sits next to what the reader is using, so Tab reaches it next. */
  const bar = change && (
    <ChangeBar text={change.text} goTo={change.goTo} atChange={change.atChange} undone={change.undone} onGo={go} onBack={back} onUndo={undo} onClose={close} />
  )
  const place = change?.atChange ? change.places[0] : undefined
  const outlinedIn = (where: ChangeMessage['places'][number]) => (outlined?.places.includes(where) ? outlined.year : null)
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
        outlined={outlined?.places.includes('unplaced') ? 'unplaced' : outlinedIn('year')}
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

function isChanged(choices: SwitchChoices): boolean {
  return Object.values(choices).includes(false)
}

/** The thing that changed, ready for focus. A closed year is opened first. */
function findChange({ places, year }: ChangeMessage): HTMLElement | null {
  switch (places[0]) {
    case 'revenue-chart':
    case 'profit-chart': {
      const item = document.getElementById(`${places[0] === 'revenue-chart' ? 'revenue' : 'profit'}-bar-${year}`)
      return item?.querySelector('button') ?? item
    }
    case 'year': {
      const details = document.getElementById(`year-${year}`)
      if (details instanceof HTMLDetailsElement) details.open = true
      return details?.querySelector('summary') ?? null
    }
    case 'unplaced':
      return document.getElementById('unplaced')
    default:
      return null
  }
}

function findSwitch(switchId: string | null): HTMLElement | null {
  if (switchId === null) return document.getElementById('switches')
  return document.querySelector<HTMLElement>(`input[name="${CSS.escape(`switch-${switchId}`)}"]:checked`)
}

/** The room above the change bar. */
function fitsAboveBar(element: Element): boolean {
  const bar = document.querySelector('.change-bar')?.getBoundingClientRect().top ?? window.innerHeight
  return element.getBoundingClientRect().height <= bar - 32
}

/** Moves focus and the page to an element. In a year row too tall for the screen, shows the events, as they changed. */
function show(element: HTMLElement | null) {
  if (!element) return
  element.focus({ preventScroll: true })
  const view = fitsAboveBar(element) ? element : (element.querySelector('.year-events') ?? element)
  view.scrollIntoView({ block: fitsAboveBar(view) ? 'center' : 'start' })
}

/** If the bar covers the switch in use, moves the page just enough to show it. */
function uncoverSwitch(switchId: string | null) {
  const input = findSwitch(switchId)
  const both = input?.closest('fieldset')
  const element = both && fitsAboveBar(both) ? both : (input?.closest('label') ?? input)
  element?.scrollIntoView({ block: 'nearest' })
}

/**
 * Flipping a switch changes text above it, which would push the page up or down.
 * Call the returned function first. It notes what the reader is looking at, and puts it back in the same place.
 */
function useHoldStill(choices: SwitchChoices): () => void {
  const held = useRef<{ element: Element; top: number } | null>(null)
  useLayoutEffect(() => {
    const { current } = held
    held.current = null
    if (!current?.element.isConnected) return
    window.scrollBy({ top: current.element.getBoundingClientRect().top - current.top, behavior: 'instant' })
  }, [choices])
  return () => {
    const isVisible = (element: Element) => {
      const { top, height } = element.getBoundingClientRect()
      return height > 0 && top >= 0 && top < window.innerHeight
    }
    const inUse = document.activeElement?.closest('fieldset')
    const element =
      inUse && isVisible(inUse) ? inUse : [...document.querySelectorAll('main h1, main h2, main h3, main h4, main li, main summary')].find(isVisible)
    held.current = element ? { element, top: element.getBoundingClientRect().top } : null
  }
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
