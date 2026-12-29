import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { applySwitches, describeChange, pageText } from '../engine'
import type { ChangeMessage, ChangePlace, LoadedFile, SwitchChoices } from '../engine'

/** The last change, and what the bar at the bottom needs to show, undo and find it. */
interface Change extends ChangeMessage {
  /** Where the reader made the choice. The same choice can be on a chart and in its finding. */
  madeOn: Place
  /** False when the change can already be seen, so the bar isn't needed. */
  showsBar: boolean
  /** Null when every switch was reset at once. */
  switchId: string | null
  before: SwitchChoices
  /** True once the reader has gone to the change. */
  atChange: boolean
  /** True when this change came from the undo button. */
  undone: boolean
}

type Place = 'chart' | 'finding'

/**
 * Keeps the reader's choices, and everything that happens around a change:
 * undo, reset, going to it and back, its outline, and where focus goes.
 */
export function useChoices(file: LoadedFile, revealAllYears: () => void) {
  const [choices, setChoices] = useState<SwitchChoices>({})
  const [change, setChange] = useState<Change | null>(null)
  const [outlined, setOutlined] = useState<ChangeMessage | null>(null)
  const [before, setBefore] = useState<SwitchChoices | null>(null)
  const holdStill = useHoldStill(choices)
  const data = useMemo(() => applySwitches(file, choices), [file, choices])

  useEffect(() => {
    if (!outlined) return
    const timer = setTimeout(() => setOutlined(null), 2000)
    return () => clearTimeout(timer)
  }, [outlined])

  useEffect(() => {
    if (!before) return
    const timer = setTimeout(() => setBefore(null), 2000)
    return () => clearTimeout(timer)
  }, [before])

  const apply = (next: SwitchChoices, switchId: string | null, resetText: string, isUndo: boolean, madeOn: Place = 'finding') => {
    holdStill()
    const message: ChangeMessage | null =
      switchId === null
        ? { text: resetText, year: null, places: [], goTo: null }
        : describeChange(file, data, applySwitches(file, next), switchId)
    // Stay at the change only if the new one can be seen in the same place.
    const atChange = isUndo && change?.atChange === true && message !== null && message.places[0] === change.places[0]
    const nextChange = message && {
      ...message,
      // On the chart, the reader is already looking at the change.
      goTo: madeOn === 'chart' ? null : message.goTo,
      switchId,
      madeOn,
      showsBar: madeOn === 'finding' || isUndo || !isHeadlineInView(),
      before: choices,
      atChange,
      undone: isUndo && change?.undone !== true,
    }
    flushSync(() => {
      setChoices(next)
      setBefore(choices)
      setChange(nextChange)
      setOutlined(atChange ? message : null)
    })
  }

  const choose = (id: string, on: boolean, madeOn: Place = 'finding') => {
    apply({ ...choices, [id]: on }, id, '', false, madeOn)
    uncoverSwitch(id, madeOn)
  }
  const undo = () => {
    if (!change) return
    apply(change.before, change.switchId, isChanged(change.before) ? pageText.resetUndone : pageText.resetDone, true, change.madeOn)
    // The bar may have moved to another part of the page.
    document.getElementById('undo')?.focus({ preventScroll: true })
    if (!change.atChange) uncoverSwitch(change.switchId, change.madeOn)
  }
  const reset = () => {
    apply({}, null, pageText.resetDone, false)
    // The reset button is gone now, so keep the keyboard where it was.
    document.getElementById('switches')?.focus({ preventScroll: true })
    uncoverSwitch(null, 'finding')
  }

  const go = () => {
    if (!change) return
    flushSync(() => {
      setChange({ ...change, atChange: true })
      setOutlined(change)
    })
    const target = findChange(change)
    if (target?.closest('[hidden]')) flushSync(revealAllYears)
    show(target)
  }
  const back = () => {
    if (!change) return
    flushSync(() => setChange({ ...change, atChange: false }))
    show(findSwitch(change.switchId, change.madeOn))
  }
  const close = () => {
    if (!change) return
    flushSync(() => setChange(null))
    const target = change.atChange ? findChange(change) : findSwitch(change.switchId, change.madeOn)
    target?.focus({ preventScroll: true })
  }

  /** The year to outline in one part of the page, if any. */
  const outlinedIn = (where: ChangePlace) => (outlined?.places.includes(where) ? outlined.year : null)
  const isUnplacedOutlined = outlined?.places.includes('unplaced') === true
  return { data, choices, before, change, outlinedIn, isUnplacedOutlined, choose, undo, reset, go, back, close }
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

/** The changed sentence comes last, so the end of the headline is what counts. */
function isHeadlineInView(): boolean {
  const end = document.querySelector('h1')?.getBoundingClientRect().bottom ?? 0
  return end > 24 && end <= window.innerHeight
}

function findSwitch(switchId: string | null, madeOn: Place): HTMLElement | null {
  if (switchId === null) return document.getElementById('switches')
  return document.querySelector<HTMLElement>(`input[name="${CSS.escape(`${madeOn === 'chart' ? 'chart-switch' : 'switch'}-${switchId}`)}"]:checked`)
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
function uncoverSwitch(switchId: string | null, madeOn: Place) {
  const input = findSwitch(switchId, madeOn)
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
