# Filings story

A one-page site that turns one company's MCA filings into a story a business owner understands in a minute.
Readers are CAs, lawyers and business owners.
The page also shows the problems in the data and lets readers undo our judgement calls.

## Rules

1. Say what was filed, never why it happened. Don't link any result to COVID or to a director leaving.
2. "filed" is the submission date, not the event date. Write "loan registered", not "took a loan".
3. Never edit the original JSON. Every correction keeps the filed value and the filing ID.
4. Never fill in, estimate or draw a line through a missing year.
5. engine/ has no React and no UI code. Components do no calculations.
6. Store money as whole rupees. Convert only for display, in format.ts.
7. No backend, no AI calls, no chart library. The same file must always give the same story.
8. Treat uploaded files as untrusted. Never use dangerouslySetInnerHTML.
9. Never hardcode this company's name, years, figures or filing IDs in src/.
10. Use plain English and short sentences.
11. Show at most three switches, and only for judgement calls. Certain fixes (duplicates, date formats, unit conversion) never get a switch.
12. A corrected figure must always be visibly marked as corrected, wherever it appears.
13. Use the unslop skill only for src/components and src/styles.css, and break-ui only for testing. They must never change text from narrate.ts, any figure, or src/engine. Touch targets stay at least 44px. If a skill conflicts with these rules or my prompt, my rules win. Tell me about the conflict.
14. The page must work at every width from 320px to 2560px, on phones held upright and sideways, and with text at 200%. No sideways scrolling, nothing cut off or overlapping, and nothing that works only on hover.

## Design

- The page looks like a company's record file with an accountant's notes in the margin. Light theme, white page, ruled lines instead of cards.
- Never strike through a filed value. In accounting that means "deleted". Keep it clean and labelled "As filed", with our reading as a note beside it, joined to the bar by a thin line.
- One full note on the charts, for the unit choice that changes the figures most. If there is none, it goes to the choice between versions. Other marked years get a short mark that links to their finding.
- The choice on the chart and the one in the findings are the same choice, so it counts once towards the three in rule 11.
- Source Serif is only for the headline, titles and key numbers. Everything else is IBM Plex Sans.
- Only the bars and what a choice changed may move, for under half a second. Nothing moves when the page loads. Respect reduced motion.
- The selected year's panel is beside the charts when there is room, and under the selected year when there isn't, or when there are more than 10 years.

## Structure

- `public/samples/` - the original filings.json, which must never be edited, and three made-up test files.
- `src/engine/` - types, parse, normalise, filings (shared helpers), detect, decide, chart, sources, labels, index.
- `src/engine/narrate/` - the story text: headline, years, findings, questions (with the limits), shared helpers, index.
- `src/App.tsx` - the order of the page.
- `src/hooks/` - useFile (opening files), useChoices (switches, change bar, undo, scrolling, focus), useChartNote (which choice gets the note on the chart), useYearPanel (the selected year and where its panel goes), useOpenToPrint.
- `src/components/` - Headline (with the top line and key numbers), Chart, ChartNote, YearPanel, Timeline, Findings, Questions, FilePicker, Message, ChangeBar, Sentences, Sources, Words.
- `src/format.ts` - display formatting.
- `tests/` - engine tests.
- `ai-chats/` - AI chat logs.
- `.claude/skills/` - design skills. The user adds these. Leave the contents alone.

## Commands

- `npm run dev` - start the site locally
- `npm run build` - type-check and build
- `npm test` - run the tests
