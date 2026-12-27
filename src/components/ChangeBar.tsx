import { useLayoutEffect, useRef } from 'react'
import { pageText } from '../engine'
import { Words } from './Words'

interface Props {
  text: string
  /** Names the button that goes to the change. Null when there is nothing to go to. */
  goTo: string | null
  /** True once the reader has gone to the change. */
  atChange: boolean
  /** True after an undo, when the same button puts the change back. */
  undone: boolean
  onGo: () => void
  onBack: () => void
  onUndo: () => void
  onClose: () => void
}

/** Stays at the bottom of the screen after a switch is flipped. */
export function ChangeBar({ text, goTo, atChange, undone, onGo, onBack, onUndo, onClose }: Props) {
  const bar = useRef<HTMLElement>(null)

  // The page gets this much extra room at the end, so the bar never covers the last content.
  useLayoutEffect(() => {
    const element = bar.current
    if (!element) return
    const root = document.documentElement
    const update = () => root.style.setProperty('--bar-height', `${element.offsetHeight}px`)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--bar-height')
    }
  }, [])

  return (
    <section ref={bar} className="change-bar" aria-label={pageText.changeBar}>
      <div className="change-bar-content">
        <p>
          <Words text={text} />
        </p>
        <div className="actions">
          {atChange ? (
            <button type="button" onClick={onBack}>
              {pageText.backToSwitch}
            </button>
          ) : (
            goTo !== null && (
              <button type="button" onClick={onGo}>
                {goTo}
              </button>
            )
          )}
          <button type="button" id="undo" onClick={onUndo}>
            {undone ? pageText.redo : pageText.undo}
          </button>
          <button type="button" onClick={onClose}>
            {pageText.close}
          </button>
        </div>
      </div>
    </section>
  )
}
