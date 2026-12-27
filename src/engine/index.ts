// The engine's public entry point. The UI imports only from here.
import { decide } from './decide'
import { detectFindings } from './detect'
import { normaliseFilings } from './normalise'
import { parseFilings } from './parse'
import type { DecidedData, LoadError, LoadedFile, SwitchChoices } from './types'

export type * from './types'

/** Reads a file's text. Run this once for each file. */
export function loadFile(text: string): LoadedFile | LoadError {
  const parsed = parseFilings(text)
  if (!parsed.ok) return parsed
  const { filings, issues } = normaliseFilings(parsed.filings)
  const findings = detectFindings({ filings, skipped: parsed.skipped, issues })
  return { ok: true, company: parsed.company, note: parsed.note, filings, findings }
}

/** Applies the reader's switches. Run this each time a switch is flipped. */
export function applySwitches(file: LoadedFile, choices: SwitchChoices = {}): DecidedData {
  return decide(file.filings, file.findings, choices)
}
