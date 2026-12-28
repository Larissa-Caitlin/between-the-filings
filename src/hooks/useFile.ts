import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { checkFileSize, describeFile, loadFile, pageText, samples, tabTitle } from '../engine'
import type { LoadedFile, LoadError } from '../engine'

type State =
  | { status: 'loading' }
  | { status: 'failed'; title: string; next: string; original: boolean }
  /** The id is new for every file, so the choices and open rows start fresh. */
  | { status: 'ready'; file: LoadedFile; id: number }

const [ORIGINAL] = samples

/** Opens the original when the page opens, then any sample or file the reader picks. */
export function useFile() {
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

  const company = state.status === 'ready' ? state.file.company : null
  useEffect(() => {
    document.title = tabTitle(company)
  }, [company])

  const refuseManyFiles = () => setPickerStatus(pageText.manyFiles)

  return { state, announcement, pickerStatus, openFile, openSample, openOriginal, refuseManyFiles }
}

/** Samples come from this site. A reader's own file is never sent anywhere. */
async function fetchSample(name: string): Promise<string> {
  const response = await fetch(`${import.meta.env.BASE_URL}samples/${name}`)
  if (!response.ok) throw new Error(String(response.status))
  return response.text()
}
