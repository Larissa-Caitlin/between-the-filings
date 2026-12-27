import { useEffect, useRef, useState } from 'react'
import { pageText, samples } from '../engine'

interface Props {
  /** Says that a file is being read, or what was wrong with a drop. */
  status: string
  onFile: (file: File) => void
  onSample: (file: string) => void
  onManyFiles: () => void
}

/** Lets readers open their own file or a sample. */
export function FilePicker({ status, onFile, onSample, onManyFiles }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [isOver, setIsOver] = useState(false)

  // A file dropped beside the box would otherwise replace the page.
  useEffect(() => {
    const ignore = (event: DragEvent) => {
      if (!event.defaultPrevented && event.dataTransfer?.types.includes('Files')) {
        event.preventDefault()
        event.dataTransfer.dropEffect = 'none'
      }
    }
    window.addEventListener('dragover', ignore)
    window.addEventListener('drop', ignore)
    return () => {
      window.removeEventListener('dragover', ignore)
      window.removeEventListener('drop', ignore)
    }
  }, [])

  return (
    <section className="picker" aria-labelledby="another-file">
      <h2 id="another-file" tabIndex={-1}>
        {pageText.anotherFile}
      </h2>
      <div
        className={isOver ? 'drop-box over' : 'drop-box'}
        onDragOver={(event) => {
          event.preventDefault()
          setIsOver(true)
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsOver(false)
        }}
        onDrop={(event) => {
          event.preventDefault()
          setIsOver(false)
          const { files } = event.dataTransfer
          if (files.length > 1) onManyFiles()
          else if (files[0]) onFile(files[0])
        }}
      >
        <div className="actions">
          <button type="button" className="main" onClick={() => input.current?.click()}>
            {pageText.chooseFile}
          </button>
          <span>{pageText.orDrop}</span>
        </div>
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]
            // Cleared, so that choosing the same file again still counts as a change.
            event.target.value = ''
            if (file) onFile(file)
          }}
        />
        <p>{pageText.staysHere}</p>
        <p role="status">{status}</p>
      </div>
      <h3 id="samples">{pageText.samples}</h3>
      <div className="actions" role="group" aria-labelledby="samples">
        {samples.map(({ name, file }) => (
          <button key={file} type="button" onClick={() => onSample(file)}>
            {name}
          </button>
        ))}
      </div>
    </section>
  )
}
