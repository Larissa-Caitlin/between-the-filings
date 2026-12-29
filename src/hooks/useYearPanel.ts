import { useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

export type ChartName = 'revenue' | 'profit'

interface Selection {
  year: string
  /** The chart it was selected in, as the panel opens under that row when there is no room beside it. */
  chart: ChartName
}

/** The room, in rem, that a margin beside the charts needs. Large text needs more, so it gets the phone layout. */
const ROOM_FOR_MARGIN = 60

interface Options {
  years: readonly string[]
  /** Open at the start when the panel has its own place beside the charts. */
  startYear: string | null
  /** True when the years can only be shown as rows. */
  rowsOnly: boolean
}

/** Keeps the selected year, and works out whether its panel goes beside the charts or under the year. */
export function useYearPanel({ years, startYear, rowsOnly }: Options) {
  const area = useRef<HTMLDivElement>(null)
  const [hasMargin, setHasMargin] = useState(false)
  const [selected, setSelected] = useState<Selection | null>(null)

  useLayoutEffect(() => {
    const element = area.current
    if (!element) return
    const update = () => setHasMargin(element.clientWidth >= ROOM_FOR_MARGIN * parseFloat(getComputedStyle(document.documentElement).fontSize))
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const isBeside = hasMargin && !rowsOnly
  const shown: Selection | null = selected ?? (isBeside && startYear !== null ? { year: startYear, chart: 'revenue' } : null)

  /** Selecting the open year again closes it, unless the panel has its own place. */
  const select = (year: string, chart: ChartName, button: HTMLElement) => {
    const isOpen = shown?.year === year && shown.chart === chart
    holdStill(button, () => setSelected(isOpen && !isBeside ? null : { year, chart }))
  }

  const place = shown ? years.indexOf(shown.year) : -1
  const move = (offset: -1 | 1, button: HTMLElement) => {
    const year = years[place + offset]
    if (!shown || year === undefined) return
    holdStill(button, () => setSelected({ ...shown, year }))
  }

  return {
    area,
    hasMargin,
    isBeside,
    shown,
    select,
    previous: place > 0 ? (button: HTMLElement) => move(-1, button) : null,
    next: place >= 0 && place < years.length - 1 ? (button: HTMLElement) => move(1, button) : null,
  }
}

/** The panel moves when another year opens. This keeps the button in use, and focus, where they were on the screen. */
function holdStill(button: HTMLElement, update: () => void) {
  const { id } = button
  const { top } = button.getBoundingClientRect()
  flushSync(update)
  const same = document.getElementById(id)
  if (!same) return
  window.scrollBy({ top: same.getBoundingClientRect().top - top, behavior: 'instant' })
  // At the first or last year the button is off, so focus goes to the other one.
  const target = same.matches(':disabled') ? same.parentElement?.querySelector<HTMLElement>('button:enabled') : same
  target?.focus({ preventScroll: true })
}
