import { useMemo } from 'react'
import { applySwitches, buildCharts, labelSwitch } from '../engine'
import type { Finding, FindingType, LoadedFile, SwitchChoices } from '../engine'

/** The full note on a chart: one choice, with the figure each side of it gives. */
export interface ChartChoice {
  findingId: string
  year: string
  /** The choice in words, for screen readers. */
  title: string
  isOn: boolean
  reading: { label: string; value: string }
  filed: { label: string; value: string }
}

const DOUBTS: readonly FindingType[] = ['suspicious-unit', 'unchecked-unit', 'revised-accounts']

/**
 * Picks the one choice that gets a full note on the charts, and the findings behind every other marked year.
 * The engine ranks the switches by how much they change, so the first about a unit comes first.
 */
export function useChartNote(file: LoadedFile, choices: SwitchChoices) {
  return useMemo(() => {
    const data = applySwitches(file, choices)
    const ranked = data.switches.flatMap(({ id, on }) => {
      const finding = file.findings.find((f) => f.id === id)
      return finding ? [{ finding, on }] : []
    })
    const top = ranked.find(({ finding }) => finding.type === 'suspicious-unit') ?? ranked.find(({ finding }) => finding.type === 'revised-accounts')
    const choice = top ? describeChoice(file, choices, top.finding, top.on) : null

    const links = new Map<string, string>()
    for (const finding of file.findings) {
      const year = finding.financialYears[0]
      if (year !== undefined && year !== choice?.year && !links.has(year) && DOUBTS.includes(finding.type)) links.set(year, finding.id)
    }
    return { choice, links }
  }, [file, choices])
}

function describeChoice(file: LoadedFile, choices: SwitchChoices, finding: Finding, isOn: boolean): ChartChoice | null {
  const label = labelSwitch(finding)
  const year = finding.financialYears[0]
  if (!label || year === undefined) return null
  const valueWhen = (on: boolean) => {
    const { revenue, profit } = buildCharts(applySwitches(file, { ...choices, [finding.id]: on }))
    return (revenue.hasFigures ? revenue : profit).bars.find((bar) => bar.year === year)?.valueText ?? ''
  }
  return {
    findingId: finding.id,
    year,
    title: label.title,
    isOn,
    reading: { label: label.on, value: valueWhen(true) },
    filed: { label: label.off, value: valueWhen(false) },
  }
}
